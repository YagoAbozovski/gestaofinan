
-- Fix ALL RLS policies: drop RESTRICTIVE ones and recreate as PERMISSIVE

-- ===== ACCOUNTS =====
DROP POLICY IF EXISTS "Users can view their own accounts" ON public.accounts;
DROP POLICY IF EXISTS "Users can insert their own accounts" ON public.accounts;
DROP POLICY IF EXISTS "Users can update their own accounts" ON public.accounts;
DROP POLICY IF EXISTS "Users can delete their own accounts" ON public.accounts;

CREATE POLICY "Users can view their own accounts" ON public.accounts FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own accounts" ON public.accounts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own accounts" ON public.accounts FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own accounts" ON public.accounts FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ===== EXPENSES =====
DROP POLICY IF EXISTS "Account members can view expenses" ON public.expenses;
DROP POLICY IF EXISTS "Account members can insert expenses" ON public.expenses;
DROP POLICY IF EXISTS "Account members can delete expenses" ON public.expenses;

CREATE POLICY "Account members can view expenses" ON public.expenses FOR SELECT TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can insert expenses" ON public.expenses FOR INSERT TO authenticated WITH CHECK (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can delete expenses" ON public.expenses FOR DELETE TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can update expenses" ON public.expenses FOR UPDATE TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));

-- ===== INCOMES =====
DROP POLICY IF EXISTS "Account members can view incomes" ON public.incomes;
DROP POLICY IF EXISTS "Account members can insert incomes" ON public.incomes;
DROP POLICY IF EXISTS "Account members can update incomes" ON public.incomes;
DROP POLICY IF EXISTS "Account members can delete incomes" ON public.incomes;

CREATE POLICY "Account members can view incomes" ON public.incomes FOR SELECT TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can insert incomes" ON public.incomes FOR INSERT TO authenticated WITH CHECK (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can update incomes" ON public.incomes FOR UPDATE TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can delete incomes" ON public.incomes FOR DELETE TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));

-- ===== RECURRING_BILLS =====
DROP POLICY IF EXISTS "Account members can view recurring_bills" ON public.recurring_bills;
DROP POLICY IF EXISTS "Account members can insert recurring_bills" ON public.recurring_bills;
DROP POLICY IF EXISTS "Account members can update recurring_bills" ON public.recurring_bills;
DROP POLICY IF EXISTS "Account members can delete recurring_bills" ON public.recurring_bills;

CREATE POLICY "Account members can view recurring_bills" ON public.recurring_bills FOR SELECT TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can insert recurring_bills" ON public.recurring_bills FOR INSERT TO authenticated WITH CHECK (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can update recurring_bills" ON public.recurring_bills FOR UPDATE TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can delete recurring_bills" ON public.recurring_bills FOR DELETE TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));

-- ===== CARDS =====
DROP POLICY IF EXISTS "Account members can view cards" ON public.cards;
DROP POLICY IF EXISTS "Account members can insert cards" ON public.cards;
DROP POLICY IF EXISTS "Account members can update cards" ON public.cards;
DROP POLICY IF EXISTS "Account members can delete cards" ON public.cards;
DROP POLICY IF EXISTS "Users can view cards" ON public.cards;
DROP POLICY IF EXISTS "cards_select_policy" ON public.cards;

CREATE POLICY "Account members can view cards" ON public.cards FOR SELECT TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can insert cards" ON public.cards FOR INSERT TO authenticated WITH CHECK (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can update cards" ON public.cards FOR UPDATE TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can delete cards" ON public.cards FOR DELETE TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));

-- ===== CATEGORIES =====
DROP POLICY IF EXISTS "Account members can view categories" ON public.categories;
DROP POLICY IF EXISTS "Account members can insert categories" ON public.categories;
DROP POLICY IF EXISTS "Account members can update categories" ON public.categories;
DROP POLICY IF EXISTS "Account members can delete categories" ON public.categories;

CREATE POLICY "Account members can view categories" ON public.categories FOR SELECT TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can insert categories" ON public.categories FOR INSERT TO authenticated WITH CHECK (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can update categories" ON public.categories FOR UPDATE TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can delete categories" ON public.categories FOR DELETE TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));

-- ===== BILL_PAYMENTS =====
DROP POLICY IF EXISTS "Account members can view bill_payments" ON public.bill_payments;
DROP POLICY IF EXISTS "Account members can insert bill_payments" ON public.bill_payments;
DROP POLICY IF EXISTS "Account members can delete bill_payments" ON public.bill_payments;

CREATE POLICY "Account members can view bill_payments" ON public.bill_payments FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM recurring_bills rb WHERE rb.id = bill_payments.bill_id AND user_belongs_to_account(auth.uid(), rb.account_id)));
CREATE POLICY "Account members can insert bill_payments" ON public.bill_payments FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM recurring_bills rb WHERE rb.id = bill_payments.bill_id AND user_belongs_to_account(auth.uid(), rb.account_id)));
CREATE POLICY "Account members can delete bill_payments" ON public.bill_payments FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM recurring_bills rb WHERE rb.id = bill_payments.bill_id AND user_belongs_to_account(auth.uid(), rb.account_id)));

-- ===== INSTALLMENTS =====
DROP POLICY IF EXISTS "Account members can view installments" ON public.installments;
DROP POLICY IF EXISTS "Account members can insert installments" ON public.installments;
DROP POLICY IF EXISTS "Account members can update installments" ON public.installments;
DROP POLICY IF EXISTS "Account members can delete installments" ON public.installments;

CREATE POLICY "Account members can view installments" ON public.installments FOR SELECT TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can insert installments" ON public.installments FOR INSERT TO authenticated WITH CHECK (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can update installments" ON public.installments FOR UPDATE TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can delete installments" ON public.installments FOR DELETE TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));

-- ===== INVOICES =====
DROP POLICY IF EXISTS "Account members can view invoices" ON public.invoices;
DROP POLICY IF EXISTS "Account members can insert invoices" ON public.invoices;
DROP POLICY IF EXISTS "Account members can update invoices" ON public.invoices;
DROP POLICY IF EXISTS "Account members can delete invoices" ON public.invoices;

CREATE POLICY "Account members can view invoices" ON public.invoices FOR SELECT TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can insert invoices" ON public.invoices FOR INSERT TO authenticated WITH CHECK (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can update invoices" ON public.invoices FOR UPDATE TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can delete invoices" ON public.invoices FOR DELETE TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));

-- ===== CAIXINHA_DEPOSITS =====
DROP POLICY IF EXISTS "Account members can view caixinha" ON public.caixinha_deposits;
DROP POLICY IF EXISTS "Account members can insert caixinha" ON public.caixinha_deposits;

CREATE POLICY "Account members can view caixinha" ON public.caixinha_deposits FOR SELECT TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can insert caixinha" ON public.caixinha_deposits FOR INSERT TO authenticated WITH CHECK (user_belongs_to_account(auth.uid(), account_id));
CREATE POLICY "Account members can delete caixinha" ON public.caixinha_deposits FOR DELETE TO authenticated USING (user_belongs_to_account(auth.uid(), account_id));

-- ===== PROFILES =====
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;

CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

-- ===== SHARED_ACCOUNTS =====
DROP POLICY IF EXISTS "Account members can view" ON public.shared_accounts;
DROP POLICY IF EXISTS "Account members can update" ON public.shared_accounts;
DROP POLICY IF EXISTS "Authenticated users can create accounts" ON public.shared_accounts;

CREATE POLICY "Account members can view" ON public.shared_accounts FOR SELECT TO authenticated USING (user_belongs_to_account(auth.uid(), id));
CREATE POLICY "Account members can update" ON public.shared_accounts FOR UPDATE TO authenticated USING (user_belongs_to_account(auth.uid(), id));
CREATE POLICY "Authenticated users can create accounts" ON public.shared_accounts FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
