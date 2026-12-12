ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS source_type text,
  ADD COLUMN IF NOT EXISTS source_id uuid;

CREATE UNIQUE INDEX IF NOT EXISTS notifications_user_type_source_unique
  ON public.notifications(user_id, type, source_id)
  WHERE source_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.notification_role_route(_role text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE
    WHEN _role IN ('student', 'teacher', 'principal', 'school') THEN '/school'
    WHEN _role = 'district_admin' THEN '/district'
    WHEN _role = 'province_admin' THEN '/province'
    WHEN _role IN ('ministry_admin', 'admin') THEN '/ministry'
    ELSE '/'
  END;
$$;

CREATE OR REPLACE FUNCTION public.notify_profile_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  role_label text;
BEGIN
  IF TG_OP = 'INSERT' OR (
    OLD.status IS DISTINCT FROM NEW.status
    OR OLD.role IS DISTINCT FROM NEW.role
    OR OLD.school_id IS DISTINCT FROM NEW.school_id
    OR OLD.district IS DISTINCT FROM NEW.district
    OR OLD.province IS DISTINCT FROM NEW.province
  ) THEN
    IF NEW.status = 'pending_verification' AND NEW.role IS NOT NULL THEN
      role_label := CASE NEW.role
        WHEN 'student' THEN 'شاگرد'
        WHEN 'teacher' THEN 'معلم'
        WHEN 'principal' THEN 'مدیر مکتب'
        WHEN 'district_admin' THEN 'رئیس معارف ولسوالی'
        WHEN 'province_admin' THEN 'رئیس معارف ولایت'
        WHEN 'ministry_admin' THEN 'مسئول وزارت'
        ELSE NEW.role
      END;

      INSERT INTO public.notifications (
        user_id, title, body, type, link, source_type, source_id
      )
      SELECT
        approver.user_id,
        'درخواست تأیید کاربر جدید',
        format('%s (%s) منتظر تأیید شماست.', coalesce(NEW.full_name, 'کاربر'), role_label),
        'profile_review',
        public.notification_role_route(approver.role) || '/profile-reviews?user=' || NEW.user_id,
        'profile',
        NEW.id
      FROM public.profiles AS approver
      WHERE approver.status = 'verified'
        AND (
          approver.role = CASE NEW.role
            WHEN 'student' THEN 'teacher'
            WHEN 'teacher' THEN 'principal'
            WHEN 'principal' THEN 'district_admin'
            WHEN 'district_admin' THEN 'province_admin'
            WHEN 'province_admin' THEN 'ministry_admin'
            ELSE NULL
          END
          OR NEW.role = 'province_admin' AND approver.role = 'admin'
        )
        AND (
          NEW.role IN ('student', 'teacher')
          AND approver.school_id = NEW.school_id
          OR NEW.role = 'principal'
          AND approver.district = NEW.district
          OR NEW.role = 'district_admin'
          AND approver.province = NEW.province
          OR NEW.role = 'province_admin'
        )
      ON CONFLICT (user_id, type, source_id) WHERE source_id IS NOT NULL DO NOTHING;
    ELSIF NEW.status IN ('verified', 'rejected') AND TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
      INSERT INTO public.notifications (
        user_id, title, body, type, link, source_type, source_id
      )
      VALUES (
        NEW.user_id,
        CASE WHEN NEW.status = 'verified' THEN 'حساب شما تأیید شد' ELSE 'درخواست حساب شما رد شد' END,
        CASE
          WHEN NEW.status = 'verified'
            THEN 'حساب شما تأیید شد. برای ورود به صفحه کاربری خود ادامه دهید.'
          ELSE coalesce(NEW.rejection_reason, 'لطفاً معلومات را اصلاح کرده و دوباره ارسال کنید.')
        END,
        CASE WHEN NEW.status = 'verified' THEN 'profile_approved' ELSE 'profile_rejected' END,
        CASE WHEN NEW.status = 'verified' THEN public.notification_role_route(NEW.role) ELSE '/setup-profile' END,
        'profile',
        NEW.id
      )
      ON CONFLICT (user_id, type, source_id) WHERE source_id IS NOT NULL DO NOTHING;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_profile_event ON public.profiles;
CREATE TRIGGER trg_notify_profile_event
AFTER INSERT OR UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.notify_profile_event();

CREATE OR REPLACE FUNCTION public.notify_chat_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sender_name text;
  preview text;
BEGIN
  SELECT coalesce(full_name, 'کاربر') INTO sender_name
  FROM public.profiles
  WHERE user_id = NEW.sender_id;

  preview := CASE
    WHEN nullif(btrim(coalesce(NEW.body, '')), '') IS NOT NULL
      THEN left(btrim(NEW.body), 140)
    WHEN NEW.attachment_name IS NOT NULL
      THEN 'یک فایل ارسال کرد.'
    ELSE 'پیام جدیدی ارسال کرد.'
  END;

  INSERT INTO public.notifications (
    user_id, title, body, type, link, source_type, source_id
  )
  SELECT
    member.user_id,
    format('پیام جدید از %s', coalesce(sender_name, 'کاربر')),
    preview,
    'chat_message',
    '/chat?c=' || NEW.conversation_id,
    'message',
    NEW.id
  FROM public.conversation_members AS member
  WHERE member.conversation_id = NEW.conversation_id
    AND member.user_id <> NEW.sender_id
    AND (member.muted_until IS NULL OR member.muted_until <= now())
  ON CONFLICT (user_id, type, source_id) WHERE source_id IS NOT NULL DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_chat_message ON public.messages;
CREATE TRIGGER trg_notify_chat_message
AFTER INSERT ON public.messages
FOR EACH ROW
EXECUTE FUNCTION public.notify_chat_message();

CREATE OR REPLACE FUNCTION public.notify_published_announcement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_published = true
    AND (TG_OP = 'INSERT' OR OLD.is_published IS DISTINCT FROM NEW.is_published) THEN
    INSERT INTO public.notifications (
      user_id, title, body, type, link, source_type, source_id
    )
    SELECT
      profile.user_id,
      'اطلاعیه جدید',
      NEW.title,
      'announcement',
      public.notification_role_route(profile.role) || '/announcements',
      'announcement',
      NEW.id
    FROM public.profiles AS profile
    WHERE profile.status = 'verified'
      AND profile.user_id <> NEW.created_by
    ON CONFLICT (user_id, type, source_id) WHERE source_id IS NOT NULL DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_published_announcement ON public.announcements;
CREATE TRIGGER trg_notify_published_announcement
AFTER INSERT OR UPDATE OF is_published ON public.announcements
FOR EACH ROW
EXECUTE FUNCTION public.notify_published_announcement();

CREATE OR REPLACE FUNCTION public.notify_active_deadline()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_active = true
    AND (TG_OP = 'INSERT' OR OLD.is_active IS DISTINCT FROM NEW.is_active) THEN
    INSERT INTO public.notifications (
      user_id, title, body, type, link, source_type, source_id
    )
    SELECT
      profile.user_id,
      'مهلت جدید اضافه شد',
      format('%s — موعد: %s', NEW.title, to_char(NEW.due_date, 'YYYY/MM/DD')),
      'deadline',
      public.notification_role_route(profile.role) || '/deadlines',
      'deadline',
      NEW.id
    FROM public.profiles AS profile
    WHERE profile.status = 'verified'
      AND profile.user_id <> NEW.created_by
    ON CONFLICT (user_id, type, source_id) WHERE source_id IS NOT NULL DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_active_deadline ON public.deadlines;
CREATE TRIGGER trg_notify_active_deadline
AFTER INSERT OR UPDATE OF is_active ON public.deadlines
FOR EACH ROW
EXECUTE FUNCTION public.notify_active_deadline();

CREATE OR REPLACE FUNCTION public.notify_submission_event(
  _submission_id uuid,
  _submission_table text,
  _school_id uuid,
  _submitted_by uuid,
  _status text,
  _stage text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  submission_label text;
  recipient_role text;
  notification_type text;
  notification_link text;
BEGIN
  submission_label := CASE _submission_table
    WHEN 'statistics_submissions' THEN 'اطلاعات آماری'
    WHEN 'report_submissions' THEN 'گزارش'
    WHEN 'form_submissions' THEN 'فورم'
    ELSE 'ارسال'
  END;

  IF _status = 'approved' THEN
    notification_type := 'submission_approved';
    INSERT INTO public.notifications (
      user_id, title, body, type, link, source_type, source_id
    )
    SELECT
      _submitted_by,
      'ارسال شما تأیید شد',
      format('%s شما پس از بررسی نهایی تأیید شد.', submission_label),
      notification_type,
      '/school/submit?submission=' || _submission_id,
      'submission',
      _submission_id
    ON CONFLICT (user_id, type, source_id) WHERE source_id IS NOT NULL DO NOTHING;
    RETURN;
  END IF;

  IF _status = 'rejected' THEN
    notification_type := 'submission_rejected';
    INSERT INTO public.notifications (
      user_id, title, body, type, link, source_type, source_id
    )
    SELECT
      _submitted_by,
      'ارسال شما رد شد',
      format('%s شما برای اصلاح به شما برگردانده شد.', submission_label),
      notification_type,
      '/school/submit?submission=' || _submission_id,
      'submission',
      _submission_id
    ON CONFLICT (user_id, type, source_id) WHERE source_id IS NOT NULL DO NOTHING;
    RETURN;
  END IF;

  IF _status <> 'pending' THEN RETURN; END IF;

  IF _stage = 'district' THEN
    recipient_role := 'district_admin';
    notification_type := 'submission_review_district';
    notification_link := '/district/inbox?status=pending&submission=' || _submission_id;
  ELSIF _stage = 'province' THEN
    recipient_role := 'province_admin';
    notification_type := 'submission_review_province';
    notification_link := '/province/inbox?status=pending&submission=' || _submission_id;
  ELSIF _stage = 'ministry' THEN
    recipient_role := 'ministry_admin';
    notification_type := 'submission_review_ministry';
    notification_link := '/ministry/inbox?status=pending&submission=' || _submission_id;
  ELSE
    RETURN;
  END IF;

  INSERT INTO public.notifications (
    user_id, title, body, type, link, source_type, source_id
  )
  SELECT
    approver.user_id,
    'ارسال جدید برای بررسی',
    format('%s جدید از مکتب %s منتظر بررسی شماست.', submission_label, coalesce(school.name, 'نامشخص')),
    notification_type,
    notification_link,
    'submission',
    _submission_id
  FROM public.schools AS school
  JOIN public.profiles AS approver ON
    approver.status = 'verified'
    AND approver.role = recipient_role
    AND (
      recipient_role = 'district_admin' AND approver.district = school.district
      OR recipient_role = 'province_admin' AND approver.province = school.province
      OR (recipient_role = 'ministry_admin' AND approver.role IN ('ministry_admin', 'admin'))
    )
  WHERE school.id = _school_id
  ON CONFLICT (user_id, type, source_id) WHERE source_id IS NOT NULL DO NOTHING;
END;
$$;

CREATE OR REPLACE FUNCTION public.notify_statistics_submission()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT'
    OR NEW.status IS DISTINCT FROM OLD.status
    OR NEW.current_stage IS DISTINCT FROM OLD.current_stage THEN
    PERFORM public.notify_submission_event(
      NEW.id, 'statistics_submissions', NEW.school_id, NEW.submitted_by,
      NEW.status, NEW.current_stage::text
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_statistics_submission ON public.statistics_submissions;
CREATE TRIGGER trg_notify_statistics_submission
AFTER INSERT OR UPDATE OF status, current_stage ON public.statistics_submissions
FOR EACH ROW
EXECUTE FUNCTION public.notify_statistics_submission();

CREATE OR REPLACE FUNCTION public.notify_report_submission()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT'
    OR NEW.status IS DISTINCT FROM OLD.status
    OR NEW.current_stage IS DISTINCT FROM OLD.current_stage THEN
    PERFORM public.notify_submission_event(
      NEW.id, 'report_submissions', NEW.school_id, NEW.submitted_by,
      NEW.status, NEW.current_stage::text
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_report_submission ON public.report_submissions;
CREATE TRIGGER trg_notify_report_submission
AFTER INSERT OR UPDATE OF status, current_stage ON public.report_submissions
FOR EACH ROW
EXECUTE FUNCTION public.notify_report_submission();

CREATE OR REPLACE FUNCTION public.notify_form_submission()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT'
    OR NEW.status IS DISTINCT FROM OLD.status
    OR NEW.current_stage IS DISTINCT FROM OLD.current_stage THEN
    PERFORM public.notify_submission_event(
      NEW.id, 'form_submissions', NEW.school_id, NEW.submitted_by,
      NEW.status, NEW.current_stage::text
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_form_submission ON public.form_submissions;
CREATE TRIGGER trg_notify_form_submission
AFTER INSERT OR UPDATE OF status, current_stage ON public.form_submissions
FOR EACH ROW
EXECUTE FUNCTION public.notify_form_submission();
