DROP POLICY IF EXISTS "Anyone can view deadlines" ON public.deadlines;
CREATE POLICY "Approved users can view deadlines" ON public.deadlines FOR SELECT TO authenticated
USING (
  public.is_admin()
  OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = (select auth.uid()) AND p.status = 'approved')
);