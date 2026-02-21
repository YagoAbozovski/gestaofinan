
-- Drop old foreign keys referencing shared_accounts
ALTER TABLE public.cards DROP CONSTRAINT IF EXISTS cards_account_id_fkey;
ALTER TABLE public.categories DROP CONSTRAINT IF EXISTS categories_account_id_fkey;
ALTER TABLE public.recurring_bills DROP CONSTRAINT IF EXISTS recurring_bills_account_id_fkey;
ALTER TABLE public.expenses DROP CONSTRAINT IF EXISTS expenses_account_id_fkey;
ALTER TABLE public.caixinha_deposits DROP CONSTRAINT IF EXISTS caixinha_deposits_account_id_fkey;

-- Add new foreign keys referencing accounts
ALTER TABLE public.cards ADD CONSTRAINT cards_account_id_fkey FOREIGN KEY (account_id) REFERENCES public.accounts(id) ON DELETE CASCADE;
ALTER TABLE public.categories ADD CONSTRAINT categories_account_id_fkey FOREIGN KEY (account_id) REFERENCES public.accounts(id) ON DELETE CASCADE;
ALTER TABLE public.recurring_bills ADD CONSTRAINT recurring_bills_account_id_fkey FOREIGN KEY (account_id) REFERENCES public.accounts(id) ON DELETE CASCADE;
ALTER TABLE public.expenses ADD CONSTRAINT expenses_account_id_fkey FOREIGN KEY (account_id) REFERENCES public.accounts(id) ON DELETE CASCADE;
ALTER TABLE public.caixinha_deposits ADD CONSTRAINT caixinha_deposits_account_id_fkey FOREIGN KEY (account_id) REFERENCES public.accounts(id) ON DELETE CASCADE;

-- Also fix the expenses card_id and category_id foreign keys to cascade
ALTER TABLE public.expenses DROP CONSTRAINT IF EXISTS expenses_card_id_fkey;
ALTER TABLE public.expenses ADD CONSTRAINT expenses_card_id_fkey FOREIGN KEY (card_id) REFERENCES public.cards(id) ON DELETE SET NULL;
ALTER TABLE public.expenses DROP CONSTRAINT IF EXISTS expenses_category_id_fkey;
ALTER TABLE public.expenses ADD CONSTRAINT expenses_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id) ON DELETE RESTRICT;

-- Fix bill_payments foreign key
ALTER TABLE public.bill_payments DROP CONSTRAINT IF EXISTS bill_payments_bill_id_fkey;
ALTER TABLE public.bill_payments ADD CONSTRAINT bill_payments_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES public.recurring_bills(id) ON DELETE CASCADE;
