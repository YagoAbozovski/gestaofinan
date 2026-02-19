
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- PROFILES
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'Usuário',
  email TEXT,
  account_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- SHARED ACCOUNTS
CREATE TABLE public.shared_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL DEFAULT 'Conta Compartilhada',
  monthly_balance NUMERIC NOT NULL DEFAULT 0,
  invite_code TEXT UNIQUE DEFAULT substr(md5(random()::text), 1, 8),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.shared_accounts ENABLE ROW LEVEL SECURITY;

-- Helper: check if user belongs to account
CREATE OR REPLACE FUNCTION public.user_belongs_to_account(_user_id UUID, _account_id UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = _user_id AND account_id = _account_id
  )
$$;

CREATE POLICY "Account members can view" ON public.shared_accounts
  FOR SELECT USING (public.user_belongs_to_account(auth.uid(), id));
CREATE POLICY "Account members can update" ON public.shared_accounts
  FOR UPDATE USING (public.user_belongs_to_account(auth.uid(), id));
CREATE POLICY "Users can create accounts" ON public.shared_accounts
  FOR INSERT WITH CHECK (true);

-- CREDIT CARDS
CREATE TABLE public.cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.shared_accounts(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  card_limit NUMERIC NOT NULL DEFAULT 0,
  due_day INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Account members can view cards" ON public.cards
  FOR SELECT USING (public.user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can insert cards" ON public.cards
  FOR INSERT WITH CHECK (public.user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can update cards" ON public.cards
  FOR UPDATE USING (public.user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can delete cards" ON public.cards
  FOR DELETE USING (public.user_belongs_to_account(auth.uid(), account_id));

-- CATEGORIES
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.shared_accounts(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'Tag',
  color TEXT NOT NULL DEFAULT 'primary',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Account members can view categories" ON public.categories
  FOR SELECT USING (public.user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can insert categories" ON public.categories
  FOR INSERT WITH CHECK (public.user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can update categories" ON public.categories
  FOR UPDATE USING (public.user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can delete categories" ON public.categories
  FOR DELETE USING (public.user_belongs_to_account(auth.uid(), account_id));

-- RECURRING BILLS
CREATE TABLE public.recurring_bills (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.shared_accounts(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  due_day INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.recurring_bills ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Account members can view recurring_bills" ON public.recurring_bills
  FOR SELECT USING (public.user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can insert recurring_bills" ON public.recurring_bills
  FOR INSERT WITH CHECK (public.user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can update recurring_bills" ON public.recurring_bills
  FOR UPDATE USING (public.user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can delete recurring_bills" ON public.recurring_bills
  FOR DELETE USING (public.user_belongs_to_account(auth.uid(), account_id));

-- BILL PAID STATUS per month
CREATE TABLE public.bill_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id UUID NOT NULL REFERENCES public.recurring_bills(id) ON DELETE CASCADE,
  paid_month TEXT NOT NULL, -- YYYY-MM
  paid_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(bill_id, paid_month)
);

ALTER TABLE public.bill_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Account members can view bill_payments" ON public.bill_payments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.recurring_bills rb
      WHERE rb.id = bill_payments.bill_id
      AND public.user_belongs_to_account(auth.uid(), rb.account_id)
    )
  );
CREATE POLICY "Account members can insert bill_payments" ON public.bill_payments
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.recurring_bills rb
      WHERE rb.id = bill_payments.bill_id
      AND public.user_belongs_to_account(auth.uid(), rb.account_id)
    )
  );
CREATE POLICY "Account members can delete bill_payments" ON public.bill_payments
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.recurring_bills rb
      WHERE rb.id = bill_payments.bill_id
      AND public.user_belongs_to_account(auth.uid(), rb.account_id)
    )
  );

-- EXPENSES
CREATE TABLE public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.shared_accounts(id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  date DATE NOT NULL,
  description TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'pix', -- pix | cash | debit | credit
  card_id UUID REFERENCES public.cards(id),
  category_id UUID NOT NULL REFERENCES public.categories(id),
  installment_group_id UUID, -- groups installment parcels
  installment_number INTEGER, -- which parcel (1, 2, 3...)
  installment_total INTEGER,  -- total parcels
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Account members can view expenses" ON public.expenses
  FOR SELECT USING (public.user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can insert expenses" ON public.expenses
  FOR INSERT WITH CHECK (public.user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can delete expenses" ON public.expenses
  FOR DELETE USING (public.user_belongs_to_account(auth.uid(), account_id));

-- CAIXINHA DEPOSITS
CREATE TABLE public.caixinha_deposits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES public.shared_accounts(id) ON DELETE CASCADE,
  date TIMESTAMPTZ NOT NULL DEFAULT now(),
  amount NUMERIC NOT NULL,
  type TEXT NOT NULL DEFAULT 'deposit', -- deposit | yield
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.caixinha_deposits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Account members can view caixinha" ON public.caixinha_deposits
  FOR SELECT USING (public.user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can insert caixinha" ON public.caixinha_deposits
  FOR INSERT WITH CHECK (public.user_belongs_to_account(auth.uid(), account_id));

-- Trigger: auto-update profiles.updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Trigger: auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email
  );
  RETURN NEW;
END; $$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
