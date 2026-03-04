
-- Índices extras para invoices (tabela já existe)
CREATE INDEX IF NOT EXISTS idx_invoices_account ON public.invoices(account_id);
CREATE INDEX IF NOT EXISTS idx_invoices_card ON public.invoices(card_id);
CREATE INDEX IF NOT EXISTS idx_invoices_month_year ON public.invoices(month, year);

-- Tabela de parcelas
CREATE TABLE IF NOT EXISTS public.installments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  card_id uuid NOT NULL REFERENCES public.cards(id) ON DELETE CASCADE,
  expense_id uuid NOT NULL REFERENCES public.expenses(id) ON DELETE CASCADE,
  invoice_id uuid NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  installment_number integer NOT NULL,
  total_installments integer NOT NULL,
  amount numeric NOT NULL,
  month integer NOT NULL,
  year integer NOT NULL,
  created_at timestamp with time zone DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_installments_account ON public.installments(account_id);
CREATE INDEX IF NOT EXISTS idx_installments_card ON public.installments(card_id);
CREATE INDEX IF NOT EXISTS idx_installments_invoice ON public.installments(invoice_id);

-- RLS para installments
ALTER TABLE public.installments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Account members can view installments"
  ON public.installments FOR SELECT
  USING (user_belongs_to_account(auth.uid(), account_id));

CREATE POLICY "Account members can insert installments"
  ON public.installments FOR INSERT
  WITH CHECK (user_belongs_to_account(auth.uid(), account_id));

CREATE POLICY "Account members can update installments"
  ON public.installments FOR UPDATE
  USING (user_belongs_to_account(auth.uid(), account_id));

CREATE POLICY "Account members can delete installments"
  ON public.installments FOR DELETE
  USING (user_belongs_to_account(auth.uid(), account_id));

-- Função para criar fatura se não existir
CREATE OR REPLACE FUNCTION public.create_invoice_if_not_exists(
  p_card uuid,
  p_account uuid,
  p_month integer,
  p_year integer
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  invoice_id uuid;
BEGIN
  SELECT id INTO invoice_id
  FROM invoices
  WHERE card_id = p_card AND month = p_month AND year = p_year
  LIMIT 1;

  IF invoice_id IS NULL THEN
    INSERT INTO invoices(account_id, card_id, month, year)
    VALUES (p_account, p_card, p_month, p_year)
    RETURNING id INTO invoice_id;
  END IF;

  RETURN invoice_id;
END;
$$;

-- Função para distribuir parcelas
CREATE OR REPLACE FUNCTION public.create_installments(
  p_account uuid,
  p_card uuid,
  p_expense uuid,
  p_total numeric,
  p_installments integer,
  p_month integer,
  p_year integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  installment_value numeric;
  current_month integer;
  current_year integer;
  inv_id uuid;
  i integer;
BEGIN
  installment_value := p_total / p_installments;
  current_month := p_month;
  current_year := p_year;

  FOR i IN 1..p_installments LOOP
    inv_id := create_invoice_if_not_exists(p_card, p_account, current_month, current_year);

    INSERT INTO installments(account_id, card_id, expense_id, invoice_id, installment_number, total_installments, amount, month, year)
    VALUES (p_account, p_card, p_expense, inv_id, i, p_installments, installment_value, current_month, current_year);

    UPDATE invoices SET total_amount = total_amount + installment_value WHERE id = inv_id;

    current_month := current_month + 1;
    IF current_month > 12 THEN
      current_month := 1;
      current_year := current_year + 1;
    END IF;
  END LOOP;
END;
$$;

-- Função de limpeza automática
CREATE OR REPLACE FUNCTION public.delete_old_financial_data()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  DELETE FROM installments WHERE created_at < now() - interval '18 months';
  DELETE FROM invoices WHERE created_at < now() - interval '18 months';
$$;
