import type { Expense } from '@/contexts/FinanceContext';

/**
 * For a given month (YYYY-MM), calculate the effective monthly cost of an expense.
 * - Non-installment expenses: full amount if in that month
 * - Installment expenses: amount / installment_total, spread across months starting from purchase date
 */
export function getMonthlyExpenseValue(expense: Expense, month: string): number {
  // Non-installment: return full amount if it matches the month
  if (!expense.installment_total || expense.installment_total <= 1) {
    return expense.date.startsWith(month) ? expense.amount : 0;
  }

  const installmentValue = expense.amount / expense.installment_total;
  const purchaseDate = new Date(expense.date + 'T00:00:00');
  const purchaseMonth = purchaseDate.getFullYear() * 12 + purchaseDate.getMonth();

  const [yearStr, monthStr] = month.split('-');
  const targetMonth = parseInt(yearStr) * 12 + parseInt(monthStr) - 1;

  const monthIndex = targetMonth - purchaseMonth; // 0-based: 0 = purchase month

  if (monthIndex >= 0 && monthIndex < expense.installment_total) {
    return installmentValue;
  }

  return 0;
}

/**
 * Get the total monthly cost for a list of expenses in a given month.
 * Uses installment-aware calculation.
 */
export function getMonthlyTotal(expenses: Expense[], month: string): number {
  return expenses.reduce((sum, exp) => sum + getMonthlyExpenseValue(exp, month), 0);
}

/**
 * Filter expenses that have any value in a given month (including installments spanning into it).
 */
export function getActiveExpensesForMonth(expenses: Expense[], month: string): Array<Expense & { monthlyValue: number }> {
  return expenses
    .map(exp => ({ ...exp, monthlyValue: getMonthlyExpenseValue(exp, month) }))
    .filter(exp => exp.monthlyValue > 0);
}

/**
 * Calculate future monthly commitments for N months ahead.
 * Returns array of { month, installmentsTotal, recurringTotal, total }.
 */
export function getFutureCommitments(
  expenses: Expense[],
  recurringBills: Array<{ amount: number; paidMonths: string[] }>,
  monthsAhead: number = 3
): Array<{ month: string; installmentsTotal: number; recurringTotal: number; total: number }> {
  const result = [];
  const now = new Date();

  for (let i = 1; i <= monthsAhead; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
    const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

    // Sum installment values for this future month
    const installmentsTotal = expenses
      .filter(e => e.installment_total && e.installment_total > 1)
      .reduce((sum, exp) => sum + getMonthlyExpenseValue(exp, month), 0);

    // All recurring bills (assume unpaid in future months)
    const recurringTotal = recurringBills.reduce((sum, b) => sum + b.amount, 0);

    result.push({ month, installmentsTotal, recurringTotal, total: installmentsTotal + recurringTotal });
  }

  return result;
}
