import { useMemo } from 'react';
import { useFinance } from '@/contexts/FinanceContext';
import { incomeOccurrences, paymentItems, monthPlan, toISODate } from '@/lib/planning';

/** Income forecast, payments and projection for month m (1-12) of year y. */
export function useMonthPlan(y: number, m: number) {
  const { incomeSources, incomes, recurringBills, invoices, cards, expenses } = useFinance();
  return useMemo(() => {
    const today = toISODate(new Date());
    const cardInfo = Object.fromEntries(cards.map(c => [c.id, { name: c.name, due_day: c.due_day }]));
    const occ = incomeOccurrences(incomeSources, incomes, y, m);
    const pays = paymentItems(recurringBills, invoices, cardInfo, y, m, today);
    const prefix = `${y}-${String(m).padStart(2, '0')}`;
    const exp = expenses.filter(e => e.payment_method !== 'credit' && e.date.startsWith(prefix));
    return { today, incomes: occ, payments: pays, plan: monthPlan(occ, pays, exp, today) };
  }, [incomeSources, incomes, recurringBills, invoices, cards, expenses, y, m]);
}
