ALTER TABLE public.statistics_submissions
  ADD COLUMN IF NOT EXISTS rejection_reason text;

ALTER TABLE public.report_submissions
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

ALTER TABLE public.form_submissions
  ADD COLUMN IF NOT EXISTS rejection_reason text;

CREATE INDEX IF NOT EXISTS statistics_school_review_status_idx
  ON public.statistics_submissions (school_id, status, updated_at DESC);

CREATE INDEX IF NOT EXISTS reports_school_review_status_idx
  ON public.report_submissions (school_id, status, updated_at DESC);

CREATE INDEX IF NOT EXISTS forms_school_review_status_idx
  ON public.form_submissions (school_id, status, updated_at DESC);