import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';


// ---- Types ----
export interface Card {
  id: string;
  name: string;
  card_limit: number;
  credit_limit: number | null;
  closing_day: number | null;
  due_day: number;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface RecurringBill {
  id: string;
  name: string;
  amount: number;
  due_day: number;
  paidMonths: string[]; // YYYY-MM
  payments: { paid_month: string; amount_paid: number | null }[];
}

export interface IncomeSource {
  id: string;
  account_id: string;
  name: string;
  amount: number;
  kind: 'fixed' | 'variable';
  receive_day: number | null;
  receive_date: string | null;
  active: boolean;
  description: string | null;
}
export type IncomeSourceInput = Omit<IncomeSource, 'id' | 'account_id'>;

export interface Expense {
  id: string;
  date: string;
  description: string;
  amount: number;
  payment_method: string;
  card_id: string | null;
  category_id: string;
  created_by: string;
  installment_group_id: string | null;
  installment_number: number | null;
  installment_total: number | null;
}

export interface Installment {
  id: string;
  account_id: string;
  card_id: string;
  expense_id: string;
  invoice_id: string;
  installment_number: number;
  total_installments: number;
  amount: number;
  month: number;
  year: number;
}

export interface Invoice {
  id: string;
  account_id: string;
  card_id: string;
  month: number;
  year: number;
  total_amount: number;
  amount_paid: number;
  status: string;
}

export interface Income {
  id: string;
  account_id: string;
  description: string;
  amount: number;
  type: string;
  date: string | null;
  month: number | null;
  year: number | null;
  day_of_month: number | null;
  is_recurring: boolean | null;
  created_at: string;
  status: string;
  notes: string | null;
  source_id: string | null;
}

export interface CaixinhaDeposit {
  id: string;
  date: string;
  amount: number;
  type: 'deposit' | 'yield';
}

export interface Account {
  id: string;
  name: string;
  monthly_income: number | null;
  user_id: string;
}

interface FinanceContextType {
  account: Account | null;
  cards: Card[];
  categories: Category[];
  recurringBills: RecurringBill[];
  expenses: Expense[];
  installments: Installment[];
  invoices: Invoice[];
  incomes: Income[];
  incomeSources: IncomeSource[];
  addIncomeSource: (s: IncomeSourceInput) => Promise<void>;
  updateIncomeSource: (id: string, s: Partial<IncomeSourceInput>) => Promise<void>;
  deleteIncomeSource: (id: string) => Promise<void>;
  confirmSourceReceived: (source: IncomeSource, date: string, amount: number) => Promise<void>;
  setIncomeStatus: (id: string, status: 'expected' | 'received') => Promise<void>;
  payBill: (id: string, month: string, amountPaid: number | null) => Promise<void>;
  caixinhaDeposits: CaixinhaDeposit[];
  loading: boolean;
  // Cards
  addCard: (c: Omit<Card, 'id'>) => Promise<void>;
  deleteCard: (id: string) => Promise<void>;
  // Categories
  addCategory: (c: Omit<Category, 'id'>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  // Bills
  addRecurringBill: (b: { name: string; amount: number; due_day: number }) => Promise<void>;
  deleteRecurringBill: (id: string) => Promise<void>;
  markBillPaid: (id: string, month: string) => Promise<void>;
  unmarkBillPaid: (id: string, month: string) => Promise<void>;
  // Expenses
  addExpense: (exp: {
    date: string;
    description: string;
    amount: number;
    payment_method: string;
    card_id?: string;
    category_id: string;
    installments?: number;
  }) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  // Incomes
  addIncome: (inc: { description: string; amount: number; type: string; date: string; status?: 'expected' | 'received'; notes?: string }) => Promise<void>;
  updateIncome: (id: string, inc: { description?: string; amount?: number; type?: string; date?: string }) => Promise<void>;
  deleteIncome: (id: string) => Promise<void>;
  getIncomesForMonth: (month: number, year: number) => Income[];
  getMonthlyIncomeTotal: (month: number, year: number) => number;
  // Caixinha
  addCaixinhaDeposit: (amount: number) => Promise<void>;
  // Account
  updateMonthlyIncome: (val: number) => Promise<void>;
  // Helpers
  getExpensesForMonth: (month: string) => Expense[];
  getInstallmentsForMonth: (month: string) => Installment[];
  getCardUsedLimit: (cardId: string) => number;
  getCardAvailableLimit: (cardId: string) => number;
  getCardInvoiceForMonth: (cardId: string, month: number, year: number) => Invoice | undefined;
  getCaixinhaSaldo: () => { total: number; deposited: number; yields: number };
  refresh: () => Promise<void>;
}

const FinanceContext = createContext<FinanceContextType | null>(null);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const { user, profile } = useAuth();
  const accountId = profile?.account_id;

  const [account, setAccount] = useState<Account | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [recurringBills, setRecurringBills] = useState<RecurringBill[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [incomeSources, setIncomeSources] = useState<IncomeSource[]>([]);
  const [caixinhaDeposits, setCaixinhaDeposits] = useState<CaixinhaDeposit[]>([]);
  const [loading, setLoading] = useState(true);

  const ensureAccountExists = useCallback(async () => {
    if (!accountId || !user) return null;

    const { data: existingAccount, error: existingError } = await supabase
      .from('accounts')
      .select('*')
      .eq('id', accountId)
      .maybeSingle();

    if (existingError) throw existingError;
    if (existingAccount) return existingAccount as Account;

    const { error: createError } = await supabase
      .from('accounts')
      .upsert({
        id: accountId,
        user_id: user.id,
        name: profile?.name?.trim() || 'Minha Conta',
        monthly_income: 0,
      }, { onConflict: 'id', ignoreDuplicates: true });

    if (createError) throw createError;

    const { data: createdAccount, error: createdError } = await supabase
      .from('accounts')
      .select('*')
      .eq('id', accountId)
      .maybeSingle();

    if (createdError) throw createdError;
    return (createdAccount as Account | null) ?? null;
  }, [accountId, user, profile?.name]);

  const loadAll = useCallback(async () => {
    if (!accountId) { setLoading(false); return; }
    setLoading(true);
    try {
      const ensuredAccount = await ensureAccountExists();
      if (ensuredAccount) setAccount(ensuredAccount);

      const [
        { data: cardsData },
        { data: catsData },
        { data: billsData },
        { data: paymentsData },
        { data: expData },
        { data: installmentsData },
        { data: invoicesData },
        { data: caixData },
        { data: incomesData },
        { data: sourcesData },
      ] = await Promise.all([
        supabase.from('cards').select('*').eq('account_id', accountId).order('created_at'),
        supabase.from('categories').select('*').eq('account_id', accountId).order('name'),
        supabase.from('recurring_bills').select('*').eq('account_id', accountId).order('due_day'),
        supabase.from('bill_payments').select('*'),
        supabase.from('expenses').select('*').eq('account_id', accountId).order('date', { ascending: false }),
        supabase.from('installments').select('*').eq('account_id', accountId),
        supabase.from('invoices').select('*').eq('account_id', accountId),
        supabase.from('caixinha_deposits').select('*').eq('account_id', accountId).order('date', { ascending: false }),
        supabase.from('incomes').select('*').eq('account_id', accountId).order('created_at', { ascending: false }),
        supabase.from('income_sources').select('*').eq('account_id', accountId).order('created_at'),
      ]);
      if (sourcesData) setIncomeSources(sourcesData as IncomeSource[]);

      if (cardsData) setCards(cardsData as Card[]);
      if (catsData) setCategories(catsData as Category[]);
      if (billsData && paymentsData) {
        const bills = (billsData as any[]).map(b => ({
          ...b,
          paidMonths: paymentsData.filter((p: any) => p.bill_id === b.id).map((p: any) => p.paid_month),
          payments: paymentsData.filter((p: any) => p.bill_id === b.id).map((p: any) => ({ paid_month: p.paid_month, amount_paid: p.amount_paid })),
        }));
        setRecurringBills(bills);
      }
      if (expData) setExpenses(expData as Expense[]);
      if (installmentsData) setInstallments(installmentsData as Installment[]);
      if (invoicesData) setInvoices(invoicesData as Invoice[]);
      if (caixData) setCaixinhaDeposits(caixData as CaixinhaDeposit[]);
      if (incomesData) setIncomes(incomesData as Income[]);
    } catch (e) {
      console.error('Finance data load error:', e);
    } finally {
      setLoading(false);
    }
  }, [accountId, ensureAccountExists]);

  useEffect(() => { loadAll(); }, [loadAll]);

  // Cards
  const addCard = async (c: Omit<Card, 'id'>) => {
    if (!accountId) throw new Error('Conta não encontrada.');
    const { error } = await supabase.from('cards').insert({ ...c, account_id: accountId });
    if (error) throw new Error('Não foi possível cadastrar o cartão.');
    await loadAll();
  };

  const deleteCard = async (id: string) => {
    const { error } = await supabase.from('cards').delete().eq('id', id);
    if (error) throw new Error('Não foi possível excluir o cartão.');
    await loadAll();
  };

  // Categories
  const addCategory = async (c: Omit<Category, 'id'>) => {
    if (!accountId) throw new Error('Conta não encontrada.');
    const { error } = await supabase.from('categories').insert({ ...c, account_id: accountId });
    if (error) throw new Error('Não foi possível cadastrar a categoria.');
    await loadAll();
  };

  const deleteCategory = async (id: string) => {
    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) throw new Error('Não foi possível excluir a categoria.');
    await loadAll();
  };

  // Recurring bills
  const addRecurringBill = async (b: { name: string; amount: number; due_day: number }) => {
    if (!accountId) throw new Error('Conta não encontrada.');
    const { error } = await supabase.from('recurring_bills').insert({ ...b, account_id: accountId });
    if (error) throw new Error('Não foi possível cadastrar a conta fixa.');
    await loadAll();
  };

  const deleteRecurringBill = async (id: string) => {
    const { error } = await supabase.from('recurring_bills').delete().eq('id', id);
    if (error) throw new Error('Não foi possível excluir a conta fixa.');
    await loadAll();
  };

  const markBillPaid = async (id: string, month: string) => {
    const { error } = await supabase.from('bill_payments').upsert({ bill_id: id, paid_month: month });
    if (error) throw new Error('Não foi possível marcar a conta como paga.');
    await loadAll();
  };

  const payBill = async (id: string, month: string, amountPaid: number | null) => {
    const { error } = await supabase.from('bill_payments').upsert({ bill_id: id, paid_month: month, amount_paid: amountPaid, paid_at: new Date().toISOString() }, { onConflict: 'bill_id,paid_month' });
    if (error) throw new Error('Não foi possível registrar o pagamento.');
    await loadAll();
  };

  // Income sources
  const addIncomeSource = async (src: IncomeSourceInput) => {
    if (!accountId) throw new Error('Conta não encontrada.');
    const { error } = await supabase.from('income_sources').insert({ ...src, account_id: accountId });
    if (error) throw new Error('Não foi possível salvar a fonte de renda.');
    await loadAll();
  };
  const updateIncomeSource = async (id: string, src: Partial<IncomeSourceInput>) => {
    const { error } = await supabase.from('income_sources').update(src).eq('id', id);
    if (error) throw new Error('Não foi possível atualizar a fonte de renda.');
    await loadAll();
  };
  const deleteIncomeSource = async (id: string) => {
    const { error } = await supabase.from('income_sources').delete().eq('id', id);
    if (error) throw new Error('Não foi possível excluir a fonte de renda.');
    await loadAll();
  };
  const confirmSourceReceived = async (source: IncomeSource, dateStr: string, amount: number) => {
    if (!accountId) throw new Error('Conta não encontrada.');
    const d = new Date(`${dateStr}T00:00:00`);
    const { error } = await supabase.from('incomes').insert({
      account_id: accountId, source_id: source.id, description: source.name, amount,
      type: source.kind === 'fixed' ? 'salary' : 'extra', status: 'received', date: dateStr,
      received_at: new Date().toISOString(), month: d.getMonth() + 1, year: d.getFullYear(), day_of_month: d.getDate(),
    });
    if (error) throw new Error(error.code === '23505' ? 'Esta renda já foi confirmada neste mês.' : 'Não foi possível confirmar o recebimento.');
    await loadAll();
  };
  const setIncomeStatus = async (id: string, status: 'expected' | 'received') => {
    const inc = incomes.find(i => i.id === id);
    // A confirmed fixed source goes back to forecast by removing its record.
    const { error } = inc?.source_id && status === 'expected'
      ? await supabase.from('incomes').delete().eq('id', id)
      : await supabase.from('incomes').update({ status, received_at: status === 'received' ? new Date().toISOString() : null }).eq('id', id);
    if (error) throw new Error('Não foi possível atualizar a entrada.');
    await loadAll();
  };

  const unmarkBillPaid = async (id: string, month: string) => {
    const { error } = await supabase.from('bill_payments').delete().eq('bill_id', id).eq('paid_month', month);
    if (error) throw new Error('Não foi possível reverter o pagamento.');
    await loadAll();
  };

  // Expenses
  const addExpense = async (exp: {
    date: string;
    description: string;
    amount: number;
    payment_method: string;
    card_id?: string;
    category_id: string;
    installments?: number;
  }) => {
    if (!accountId || !user) throw new Error('Usuário não autenticado.');

    const isCredit = exp.payment_method === 'credit' && exp.card_id;
    const n = exp.installments && exp.installments >= 1 ? exp.installments : 1;

    if (isCredit) {
      const { data: expenseData, error: expError } = await supabase
        .from('expenses')
        .insert({
          account_id: accountId,
          created_by: user.id,
          date: exp.date,
          description: exp.description,
          amount: exp.amount,
          payment_method: exp.payment_method,
          card_id: exp.card_id || null,
          category_id: exp.category_id,
          installment_number: null,
          installment_total: n > 1 ? n : null,
        })
        .select('id')
        .single();

      if (expError) throw new Error('Não foi possível registrar o gasto no cartão.');
      if (!expenseData) throw new Error('Não foi possível registrar o gasto.');

      const purchaseDate = new Date(`${exp.date}T00:00:00`);
      const card = cards.find(c => c.id === exp.card_id);
      const closingDay = card?.closing_day ?? 25;

      // If purchase_day <= closing_day → invoice of SAME month
      // If purchase_day > closing_day → invoice of NEXT month
      const firstInvoiceDate = purchaseDate.getDate() > closingDay
        ? new Date(purchaseDate.getFullYear(), purchaseDate.getMonth() + 1, 1)
        : new Date(purchaseDate.getFullYear(), purchaseDate.getMonth(), 1);

      const { error: installError } = await supabase.rpc('create_installments', {
        p_account: accountId,
        p_card: exp.card_id!,
        p_expense: expenseData.id,
        p_total: exp.amount,
        p_installments: n,
        p_month: firstInvoiceDate.getMonth() + 1,
        p_year: firstInvoiceDate.getFullYear(),
      });

      if (installError) throw new Error('Gasto salvo, mas houve erro ao gerar parcelas.');
    } else {
      const { error } = await supabase.from('expenses').insert({
        account_id: accountId,
        created_by: user.id,
        date: exp.date,
        description: exp.description,
        amount: exp.amount,
        payment_method: exp.payment_method,
        card_id: null,
        category_id: exp.category_id,
        installment_number: null,
        installment_total: null,
      });

      if (error) throw new Error('Não foi possível registrar o gasto.');
    }

    await loadAll();
  };

  const deleteExpense = async (id: string) => {
    const { error: installmentsError } = await supabase.from('installments').delete().eq('expense_id', id);
    if (installmentsError) throw new Error('Não foi possível excluir parcelas do gasto.');

    const { error: expenseError } = await supabase.from('expenses').delete().eq('id', id);
    if (expenseError) throw new Error('Não foi possível excluir o gasto.');

    await loadAll();
  };

  // Incomes
  const addIncome = async (inc: { description: string; amount: number; type: string; date: string; status?: 'expected' | 'received'; notes?: string }) => {
    if (!accountId) throw new Error('Conta não encontrada.');

    const date = new Date(`${inc.date}T00:00:00`);
    const { error } = await supabase.from('incomes').insert({
      account_id: accountId,
      description: inc.description,
      amount: inc.amount,
      type: inc.type,
      month: date.getMonth() + 1,
      year: date.getFullYear(),
      day_of_month: date.getDate(),
      date: inc.date,
      status: inc.status ?? 'received',
      notes: inc.notes || null,
      received_at: (inc.status ?? 'received') === 'received' ? new Date().toISOString() : null,
      created_at: new Date().toISOString(),
    });

    if (error) throw new Error('Não foi possível registrar a entrada.');
    await loadAll();
  };

  const updateIncome = async (id: string, inc: { description?: string; amount?: number; type?: string; date?: string }) => {
    const payload: Record<string, string | number> = {};

    if (inc.description !== undefined) payload.description = inc.description;
    if (inc.amount !== undefined) payload.amount = inc.amount;
    if (inc.type !== undefined) payload.type = inc.type;
    if (inc.date) {
      const date = new Date(`${inc.date}T00:00:00`);
      payload.month = date.getMonth() + 1;
      payload.year = date.getFullYear();
      payload.day_of_month = date.getDate();
      payload.date = inc.date;
    }

    const { error } = await supabase.from('incomes').update(payload).eq('id', id);
    if (error) throw new Error('Não foi possível atualizar a entrada.');
    await loadAll();
  };

  const deleteIncome = async (id: string) => {
    const { error } = await supabase.from('incomes').delete().eq('id', id);
    if (error) throw new Error('Não foi possível excluir a entrada.');
    await loadAll();
  };

  const getIncomesForMonth = useCallback((month: number, year: number) => {
    return incomes.filter(i => i.month === month && i.year === year);
  }, [incomes]);

  const getMonthlyIncomeTotal = useCallback((month: number, year: number) => {
    return incomes
      .filter(i => i.month === month && i.year === year && i.status !== 'expected')
      .reduce((s, i) => s + i.amount, 0);
  }, [incomes]);

  // Caixinha
  const addCaixinhaDeposit = async (amount: number) => {
    if (!accountId) throw new Error('Conta não encontrada.');

    const { error } = await supabase.from('caixinha_deposits').insert({ account_id: accountId, amount, type: 'deposit' });
    if (error) throw new Error('Não foi possível registrar o depósito.');

    await loadAll();
  };

  // Account
  const updateMonthlyIncome = async (val: number) => {
    if (!accountId || !user) throw new Error('Conta não encontrada.');

    const { error } = await supabase.from('accounts').upsert({
      id: accountId,
      user_id: user.id,
      name: account?.name ?? profile?.name?.trim() ?? 'Minha Conta',
      monthly_income: val,
    }, { onConflict: 'id' });

    if (error) throw new Error('Não foi possível atualizar o salário.');
    await loadAll();
  };

  // Helpers
  const getExpensesForMonth = useCallback((month: string) => {
    return expenses.filter(e => e.date.startsWith(month));
  }, [expenses]);

  const getInstallmentsForMonth = useCallback((month: string) => {
    const [yearStr, monthStr] = month.split('-');
    const y = parseInt(yearStr);
    const m = parseInt(monthStr);
    return installments.filter(i => i.month === m && i.year === y);
  }, [installments]);

  const getCardUsedLimit = useCallback((cardId: string) => {
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    return installments
      .filter(i => i.card_id === cardId && (i.year > currentYear || (i.year === currentYear && i.month >= currentMonth)))
      .reduce((sum, i) => sum + i.amount, 0);
  }, [installments]);

  const getCardAvailableLimit = useCallback((cardId: string) => {
    const card = cards.find(c => c.id === cardId);
    const limit = card?.credit_limit ?? card?.card_limit ?? 0;
    return limit - getCardUsedLimit(cardId);
  }, [cards, getCardUsedLimit]);

  const getCardInvoiceForMonth = useCallback((cardId: string, month: number, year: number) => {
    return invoices.find(i => i.card_id === cardId && i.month === month && i.year === year);
  }, [invoices]);

  const getCaixinhaSaldo = useCallback(() => {
    const deposits = caixinhaDeposits.filter(d => d.type === 'deposit');
    const totalDeposited = deposits.reduce((s, d) => s + d.amount, 0);
    let total = 0;
    const now = new Date();
    deposits.forEach(dep => {
      const depDate = new Date(dep.date);
      const months = Math.max(0, (now.getFullYear() - depDate.getFullYear()) * 12 + now.getMonth() - depDate.getMonth());
      total += dep.amount * Math.pow(1.01, months);
    });
    return { total, deposited: totalDeposited, yields: total - totalDeposited };
  }, [caixinhaDeposits]);

  return (
    <FinanceContext.Provider value={{
      account, cards, categories, recurringBills, expenses, installments, invoices, incomes, caixinhaDeposits, loading,
      incomeSources, addIncomeSource, updateIncomeSource, deleteIncomeSource, confirmSourceReceived, setIncomeStatus, payBill,
      addCard, deleteCard, addCategory, deleteCategory,
      addRecurringBill, deleteRecurringBill, markBillPaid, unmarkBillPaid,
      addExpense, deleteExpense,
      addIncome, updateIncome, deleteIncome, getIncomesForMonth, getMonthlyIncomeTotal,
      addCaixinhaDeposit, updateMonthlyIncome,
      getExpensesForMonth, getInstallmentsForMonth, getCardUsedLimit, getCardAvailableLimit,
      getCardInvoiceForMonth, getCaixinhaSaldo, refresh: loadAll,
    }}>
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error('useFinance must be used within FinanceProvider');
  return ctx;
}
