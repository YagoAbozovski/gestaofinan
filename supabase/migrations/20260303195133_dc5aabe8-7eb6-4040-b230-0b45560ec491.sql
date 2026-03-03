
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  card_id uuid not null references public.cards(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  month integer not null,
  year integer not null,
  total_amount numeric not null default 0,
  amount_paid numeric not null default 0,
  status text not null default 'open',
  created_at timestamp with time zone default now()
);

alter table public.invoices enable row level security;

create policy "Account members can view invoices"
  on public.invoices for select
  using (user_belongs_to_account(auth.uid(), account_id));

create policy "Account members can insert invoices"
  on public.invoices for insert
  with check (user_belongs_to_account(auth.uid(), account_id));

create policy "Account members can update invoices"
  on public.invoices for update
  using (user_belongs_to_account(auth.uid(), account_id));

create policy "Account members can delete invoices"
  on public.invoices for delete
  using (user_belongs_to_account(auth.uid(), account_id));
