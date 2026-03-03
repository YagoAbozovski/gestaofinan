import type { Expense } from '@/contexts/FinanceContext';

/**
 * For a given month (YYYY-MM), calculate the effective monthly cost of an expense.
 * Each installment is now stored as a separate record with its due date,
 * so we simply check if the expense's date falls in the target month.
 */
export function getMonthlyExpenseValue(expense: Expense, month: string): number {
  if (expense.date.startsWith(month)) {
    return expense.amount;
  }
  return 0;
}

/**
 * Get the total monthly cost for a list of expenses in a given month.
 */
export function getMonthlyTotal(expenses: Expense[], month: string): number {
  return expenses.reduce((sum, exp) => sum + getMonthlyExpenseValue(exp, month), 0);
}

/**
 * Filter expenses that have any value in a given month.
 */
export function getActiveExpensesForMonth(expenses: Expense[], month: string): Array<Expense & { monthlyValue: number }> {
  return expenses
    .filter(exp => exp.date.startsWith(month))
    .map(exp => ({ ...exp, monthlyValue: exp.amount }));
}

/**
 * Calculate future monthly commitments for N months ahead.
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

    // Sum installment expenses for this future month
    const installmentsTotal = expenses
      .filter(e => e.installment_total && e.installment_total > 1)
      .reduce((sum, exp) => sum + getMonthlyExpenseValue(exp, month), 0);

    // All recurring bills (assume unpaid in future months)
    const recurringTotal = recurringBills.reduce((sum, b) => sum + b.amount, 0);

    result.push({ month, installmentsTotal, recurringTotal, total: installmentsTotal + recurringTotal });
  }

  return result;
}
