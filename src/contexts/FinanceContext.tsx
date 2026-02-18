import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { AppData, CreditCard, Category, RecurringBill, Expense, CaixinhaDeposit, DEFAULT_CATEGORIES } from '@/types/finance';

const STORAGE_KEY = 'finapp-data';

const defaultData: AppData = {
  cards: [],
  categories: DEFAULT_CATEGORIES,
  recurringBills: [],
  expenses: [],
  caixinhaDeposits: [],
  monthlyBalance: 0,
  userName: 'Usuário',
};

function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...defaultData, ...JSON.parse(raw) };
  } catch {}
  return defaultData;
}

function saveData(data: AppData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function genId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

interface FinanceContextType {
  data: AppData;
  // Cards
  addCard: (card: Omit<CreditCard, 'id'>) => void;
  updateCard: (card: CreditCard) => void;
  deleteCard: (id: string) => void;
  // Categories
  addCategory: (cat: Omit<Category, 'id'>) => void;
  updateCategory: (cat: Category) => void;
  deleteCategory: (id: string) => void;
  // Recurring
  addRecurringBill: (bill: Omit<RecurringBill, 'id'>) => void;
  updateRecurringBill: (bill: RecurringBill) => void;
  deleteRecurringBill: (id: string) => void;
  markBillPaid: (id: string, month: string) => void;
  // Expenses
  addExpense: (exp: Omit<Expense, 'id' | 'createdAt' | 'createdBy'>) => void;
  deleteExpense: (id: string) => void;
  // Caixinha
  addCaixinhaDeposit: (amount: number) => void;
  // Settings
  setMonthlyBalance: (val: number) => void;
  setUserName: (name: string) => void;
  // Helpers
  getExpensesForMonth: (month: string) => Expense[];
  getCaixinhaSaldo: () => { total: number; deposited: number; yields: number };
}

const FinanceContext = createContext<FinanceContextType | null>(null);

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<AppData>(loadData);

  useEffect(() => { saveData(data); }, [data]);

  const update = useCallback((fn: (d: AppData) => AppData) => {
    setData(prev => fn(prev));
  }, []);

  const addCard = (card: Omit<CreditCard, 'id'>) => update(d => ({ ...d, cards: [...d.cards, { ...card, id: genId() }] }));
  const updateCard = (card: CreditCard) => update(d => ({ ...d, cards: d.cards.map(c => c.id === card.id ? card : c) }));
  const deleteCard = (id: string) => update(d => ({ ...d, cards: d.cards.filter(c => c.id !== id) }));

  const addCategory = (cat: Omit<Category, 'id'>) => update(d => ({ ...d, categories: [...d.categories, { ...cat, id: genId() }] }));
  const updateCategory = (cat: Category) => update(d => ({ ...d, categories: d.categories.map(c => c.id === cat.id ? cat : c) }));
  const deleteCategory = (id: string) => update(d => ({ ...d, categories: d.categories.filter(c => c.id !== id) }));

  const addRecurringBill = (bill: Omit<RecurringBill, 'id'>) => update(d => ({ ...d, recurringBills: [...d.recurringBills, { ...bill, id: genId() }] }));
  const updateRecurringBill = (bill: RecurringBill) => update(d => ({ ...d, recurringBills: d.recurringBills.map(b => b.id === bill.id ? bill : b) }));
  const deleteRecurringBill = (id: string) => update(d => ({ ...d, recurringBills: d.recurringBills.filter(b => b.id !== id) }));
  const markBillPaid = (id: string, month: string) => update(d => ({
    ...d,
    recurringBills: d.recurringBills.map(b => b.id === id ? { ...b, paid: true, paidMonth: month } : b),
  }));

  const addExpense = (exp: Omit<Expense, 'id' | 'createdAt' | 'createdBy'>) => update(d => ({
    ...d,
    expenses: [...d.expenses, { ...exp, id: genId(), createdAt: new Date().toISOString(), createdBy: d.userName }],
  }));
  const deleteExpense = (id: string) => update(d => ({ ...d, expenses: d.expenses.filter(e => e.id !== id) }));

  const addCaixinhaDeposit = (amount: number) => update(d => ({
    ...d,
    caixinhaDeposits: [...d.caixinhaDeposits, { id: genId(), date: new Date().toISOString(), amount, type: 'deposit' as const }],
  }));

  const setMonthlyBalance = (val: number) => update(d => ({ ...d, monthlyBalance: val }));
  const setUserName = (name: string) => update(d => ({ ...d, userName: name }));

  const getExpensesForMonth = useCallback((month: string) => {
    return data.expenses.filter(e => e.date.startsWith(month));
  }, [data.expenses]);

  const getCaixinhaSaldo = useCallback(() => {
    const deposits = data.caixinhaDeposits.filter(d => d.type === 'deposit');
    const totalDeposited = deposits.reduce((s, d) => s + d.amount, 0);
    // Calculate compound interest: 1% per month since each deposit
    let total = 0;
    const now = new Date();
    deposits.forEach(dep => {
      const depDate = new Date(dep.date);
      const months = Math.max(0, (now.getFullYear() - depDate.getFullYear()) * 12 + now.getMonth() - depDate.getMonth());
      total += dep.amount * Math.pow(1.01, months);
    });
    return { total, deposited: totalDeposited, yields: total - totalDeposited };
  }, [data.caixinhaDeposits]);

  return (
    <FinanceContext.Provider value={{
      data, addCard, updateCard, deleteCard, addCategory, updateCategory, deleteCategory,
      addRecurringBill, updateRecurringBill, deleteRecurringBill, markBillPaid,
      addExpense, deleteExpense, addCaixinhaDeposit,
      setMonthlyBalance, setUserName, getExpensesForMonth, getCaixinhaSaldo,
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
