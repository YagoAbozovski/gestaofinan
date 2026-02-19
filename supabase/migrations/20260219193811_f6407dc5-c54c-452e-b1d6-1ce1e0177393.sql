
-- Fix: add search_path to update_updated_at function
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- Fix: replace permissive "Users can create accounts" INSERT policy with proper check
DROP POLICY IF EXISTS "Users can create accounts" ON public.shared_accounts;
CREATE POLICY "Authenticated users can create accounts" ON public.shared_accounts
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
