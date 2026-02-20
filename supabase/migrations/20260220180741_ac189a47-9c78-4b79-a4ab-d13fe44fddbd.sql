
-- Drop the restrictive INSERT policy and recreate it as permissive
DROP POLICY IF EXISTS "Authenticated users can create accounts" ON public.shared_accounts;

CREATE POLICY "Authenticated users can create accounts"
  ON public.shared_accounts
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);
