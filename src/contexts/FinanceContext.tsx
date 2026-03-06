import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { DEFAULT_CATEGORIES } from '@/types/finance';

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
}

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
  addIncome: (inc: { description: string; amount: number; type: string; date: string }) => Promise<void>;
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
      ]);

      if (cardsData) setCards(cardsData as Card[]);
      if (catsData) setCategories(catsData as Category[]);
      if (billsData && paymentsData) {
        const bills = (billsData as any[]).map(b => ({
          ...b,
          paidMonths: paymentsData.filter((p: any) => p.bill_id === b.id).map((p: any) => p.paid_month),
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
    if (!accountId) return;
    await supabase.from('cards').insert({ ...c, account_id: accountId });
    await loadAll();
  };
  const deleteCard = async (id: string) => {
    await supabase.from('cards').delete().eq('id', id);
    await loadAll();
  };

  // Categories
  const addCategory = async (c: Omit<Category, 'id'>) => {
    if (!accountId) return;
    await supabase.from('categories').insert({ ...c, account_id: accountId });
    await loadAll();
  };
  const deleteCategory = async (id: string) => {
    await supabase.from('categories').delete().eq('id', id);
    await loadAll();
  };

  // Recurring bills
  const addRecurringBill = async (b: { name: string; amount: number; due_day: number }) => {
    if (!accountId) return;
    await supabase.from('recurring_bills').insert({ ...b, account_id: accountId });
    await loadAll();
  };
  const deleteRecurringBill = async (id: string) => {
    await supabase.from('recurring_bills').delete().eq('id', id);
    await loadAll();
  };
  const markBillPaid = async (id: string, month: string) => {
    await supabase.from('bill_payments').upsert({ bill_id: id, paid_month: month });
    await loadAll();
  };
  const unmarkBillPaid = async (id: string, month: string) => {
    await supabase.from('bill_payments').delete().eq('bill_id', id).eq('paid_month', month);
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
    if (!accountId || !user) return;
    const isCredit = exp.payment_method === 'credit' && exp.card_id;
    const n = exp.installments && exp.installments >= 1 ? exp.installments : 1;

    if (isCredit) {
      // For credit card: create single expense record, then call create_installments
      const { data: expenseData, error: expError } = await supabase.from('expenses').insert({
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
      }).select('id').single();

      if (expError) throw expError;
      if (!expenseData) throw new Error('Failed to create expense');

      // Determine which month the first installment goes to
      const purchaseDate = new Date(exp.date + 'T00:00:00');
      const card = cards.find(c => c.id === exp.card_id);
      const closingDay = card?.closing_day ?? 25;

      let firstMonth: number;
      let firstYear: number;

      if (purchaseDate.getDate() > closingDay) {
        // After closing day: first installment goes to month+2
        const d = new Date(purchaseDate.getFullYear(), purchaseDate.getMonth() + 2, 1);
        firstMonth = d.getMonth() + 1;
        firstYear = d.getFullYear();
      } else {
        // Before/on closing day: first installment goes to month+1
        const d = new Date(purchaseDate.getFullYear(), purchaseDate.getMonth() + 1, 1);
        firstMonth = d.getMonth() + 1;
        firstYear = d.getFullYear();
      }

      // Call the SQL function to distribute installments
      const { error: installError } = await supabase.rpc('create_installments', {
        p_account: accountId,
        p_card: exp.card_id!,
        p_expense: expenseData.id,
        p_total: exp.amount,
        p_installments: n,
        p_month: firstMonth,
        p_year: firstYear,
      });

      if (installError) throw installError;
    } else {
      // Non-credit: single expense, no installments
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
      if (error) throw error;
    }

    await loadAll();
  };

  const deleteExpense = async (id: string) => {
    // Delete related installments first (cascade should handle but be explicit)
    await supabase.from('installments').delete().eq('expense_id', id);
    await supabase.from('expenses').delete().eq('id', id);
    await loadAll();
  };

  // Incomes
  const addIncome = async (inc: { description: string; amount: number; type: string; month: number; year: number; day_of_month: number }) => {
    if (!accountId) return;
    await supabase.from('incomes').insert({
      account_id: accountId,
      description: inc.description,
      amount: inc.amount,
      type: inc.type,
      month: inc.month,
      year: inc.year,
      day_of_month: inc.day_of_month,
    });
    await loadAll();
  };
  const updateIncome = async (id: string, inc: { description?: string; amount?: number; type?: string }) => {
    await supabase.from('incomes').update(inc).eq('id', id);
    await loadAll();
  };
  const deleteIncome = async (id: string) => {
    await supabase.from('incomes').delete().eq('id', id);
    await loadAll();
  };
  const getIncomesForMonth = useCallback((month: number, year: number) => {
    return incomes.filter(i => i.month === month && i.year === year);
  }, [incomes]);
  const getMonthlyIncomeTotal = useCallback((month: number, year: number) => {
    return incomes
      .filter(i => i.month === month && i.year === year)
      .reduce((s, i) => s + i.amount, 0);
  }, [incomes]);

  // Caixinha
  const addCaixinhaDeposit = async (amount: number) => {
    if (!accountId) return;
    await supabase.from('caixinha_deposits').insert({ account_id: accountId, amount, type: 'deposit' });
    await loadAll();
  };

  // Account
  const updateMonthlyIncome = async (val: number) => {
    if (!accountId) return;
    await supabase.from('accounts').update({ monthly_income: val }).eq('id', accountId);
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
