CREATE TABLE public.income_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  name text NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  kind text NOT NULL DEFAULT 'fixed',
  receive_day integer,
  receive_date date,
  active boolean NOT NULL DEFAULT true,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT income_sources_kind_chk CHECK (kind IN ('fixed','variable')),
  CONSTRAINT income_sources_day_chk CHECK (receive_day IS NULL OR receive_day BETWEEN 1 AND 31)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.income_sources TO authenticated;
GRANT ALL ON public.income_sources TO service_role;
ALTER TABLE public.income_sources ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_income_sources_account ON public.income_sources(account_id);
CREATE POLICY "Members view income_sources" ON public.income_sources FOR SELECT TO authenticated USING (public.user_belongs_to_account((select auth.uid()), account_id));
CREATE POLICY "Members insert income_sources" ON public.income_sources FOR INSERT TO authenticated WITH CHECK (public.user_belongs_to_account((select auth.uid()), account_id));
CREATE POLICY "Members update income_sources" ON public.income_sources FOR UPDATE TO authenticated USING (public.user_belongs_to_account((select auth.uid()), account_id)) WITH CHECK (public.user_belongs_to_account((select auth.uid()), account_id));
CREATE POLICY "Members delete income_sources" ON public.income_sources FOR DELETE TO authenticated USING (public.user_belongs_to_account((select auth.uid()), account_id));

ALTER TABLE public.incomes
  ADD COLUMN status text NOT NULL DEFAULT 'received',
  ADD COLUMN date date,
  ADD COLUMN received_at timestamptz,
  ADD COLUMN notes text,
  ADD COLUMN source_id uuid REFERENCES public.income_sources(id) ON DELETE SET NULL;
ALTER TABLE public.incomes ADD CONSTRAINT incomes_status_chk CHECK (status IN ('expected','received'));
CREATE UNIQUE INDEX incomes_source_month_uniq ON public.incomes(source_id, year, month) WHERE source_id IS NOT NULL;
UPDATE public.incomes SET date = make_date(year, month, LEAST(COALESCE(day_of_month,1),28)) WHERE date IS NULL AND year IS NOT NULL AND month IS NOT NULL;

ALTER TABLE public.bill_payments ADD COLUMN amount_paid numeric;
CREATE POLICY "Account members can update bill_payments" ON public.bill_payments FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.recurring_bills rb WHERE rb.id = bill_payments.bill_id AND public.user_belongs_to_account((select auth.uid()), rb.account_id)))
  WITH CHECK (EXISTS (SELECT 1 FROM public.recurring_bills rb WHERE rb.id = bill_payments.bill_id AND public.user_belongs_to_account((select auth.uid()), rb.account_id)));
GRANT UPDATE ON public.bill_payments TO authenticated;

INSERT INTO public.income_sources (account_id, name, amount, kind, receive_day)
SELECT id, 'Renda mensal', monthly_income, 'fixed', 1 FROM public.accounts WHERE COALESCE(monthly_income,0) > 0;
COMMENT ON COLUMN public.accounts.monthly_income IS 'DEPRECATED: replaced by income_sources';