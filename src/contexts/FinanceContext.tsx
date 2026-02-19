import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { DEFAULT_CATEGORIES } from '@/types/finance';

// ---- Types ----
export interface Card {
  id: string;
  name: string;
  card_limit: number;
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

export interface CaixinhaDeposit {
  id: string;
  date: string;
  amount: number;
  type: 'deposit' | 'yield';
}

export interface SharedAccount {
  id: string;
  name: string;
  monthly_balance: number;
  invite_code: string;
}

interface FinanceContextType {
  account: SharedAccount | null;
  cards: Card[];
  categories: Category[];
  recurringBills: RecurringBill[];
  expenses: Expense[];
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
  // Caixinha
  addCaixinhaDeposit: (amount: number) => Promise<void>;
  // Account
  updateMonthlyBalance: (val: number) => Promise<void>;
  // Helpers
  getExpensesForMonth: (month: string) => Expense[];
  getCaixinhaSaldo: () => { total: number; deposited: number; yields: number };
  refresh: () => Promise<void>;
}

const FinanceContext = createContext<FinanceContextType | null>(null);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const { user, profile } = useAuth();
  const accountId = profile?.account_id;

  const [account, setAccount] = useState<SharedAccount | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [recurringBills, setRecurringBills] = useState<RecurringBill[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [caixinhaDeposits, setCaixinhaDeposits] = useState<CaixinhaDeposit[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    if (!accountId) { setLoading(false); return; }
    setLoading(true);
    const [
      { data: accData },
      { data: cardsData },
      { data: catsData },
      { data: billsData },
      { data: paymentsData },
      { data: expData },
      { data: caixData },
    ] = await Promise.all([
      supabase.from('shared_accounts').select('*').eq('id', accountId).single(),
      supabase.from('cards').select('*').eq('account_id', accountId).order('created_at'),
      supabase.from('categories').select('*').eq('account_id', accountId).order('name'),
      supabase.from('recurring_bills').select('*').eq('account_id', accountId).order('due_day'),
      supabase.from('bill_payments').select('*'),
      supabase.from('expenses').select('*').eq('account_id', accountId).order('date', { ascending: false }),
      supabase.from('caixinha_deposits').select('*').eq('account_id', accountId).order('date', { ascending: false }),
    ]);

    if (accData) setAccount(accData as SharedAccount);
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
    if (caixData) setCaixinhaDeposits(caixData as CaixinhaDeposit[]);
    setLoading(false);
  }, [accountId]);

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
    const { installments, ...base } = exp;
    const n = installments && installments > 1 ? installments : 1;
    const groupId = n > 1 ? crypto.randomUUID() : null;

    const rows = Array.from({ length: n }, (_, i) => {
      const d = new Date(base.date + 'T12:00:00');
      d.setMonth(d.getMonth() + i);
      const dateStr = d.toISOString().split('T')[0];
      return {
        account_id: accountId,
        created_by: user.id,
        date: dateStr,
        description: n > 1 ? `${base.description} (${i + 1}/${n})` : base.description,
        amount: base.amount,
        payment_method: base.payment_method,
        card_id: base.card_id || null,
        category_id: base.category_id,
        installment_group_id: groupId,
        installment_number: n > 1 ? i + 1 : null,
        installment_total: n > 1 ? n : null,
      };
    });

    await supabase.from('expenses').insert(rows);
    await loadAll();
  };

  const deleteExpense = async (id: string) => {
    await supabase.from('expenses').delete().eq('id', id);
    await loadAll();
  };

  // Caixinha
  const addCaixinhaDeposit = async (amount: number) => {
    if (!accountId) return;
    await supabase.from('caixinha_deposits').insert({ account_id: accountId, amount, type: 'deposit' });
    await loadAll();
  };

  // Account
  const updateMonthlyBalance = async (val: number) => {
    if (!accountId) return;
    await supabase.from('shared_accounts').update({ monthly_balance: val }).eq('id', accountId);
    await loadAll();
  };

  // Helpers
  const getExpensesForMonth = useCallback((month: string) => {
    return expenses.filter(e => e.date.startsWith(month));
  }, [expenses]);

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
      account, cards, categories, recurringBills, expenses, caixinhaDeposits, loading,
      addCard, deleteCard, addCategory, deleteCategory,
      addRecurringBill, deleteRecurringBill, markBillPaid, unmarkBillPaid,
      addExpense, deleteExpense, addCaixinhaDeposit, updateMonthlyBalance,
      getExpensesForMonth, getCaixinhaSaldo, refresh: loadAll,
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
