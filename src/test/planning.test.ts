import { describe, it, expect } from 'vitest';
import { incomeOccurrences, paymentItems, monthPlan } from '@/lib/planning';

const src = (o: any) => ({ active: true, receive_date: null, receive_day: null, kind: 'fixed', ...o });

describe('planning', () => {
  it('fixed sources appear on their own day as expected', () => {
    const occ = incomeOccurrences([src({ id: 'a', name: 'Salário Yago', amount: 3500, receive_day: 10 }), src({ id: 'b', name: 'Vale', amount: 800, receive_day: 20 })], [], 2026, 12);
    expect(occ.map(o => [o.date, o.status])).toEqual([['2026-12-10', 'expected'], ['2026-12-20', 'expected']]);
  });
  it('a received fixed income is not counted twice', () => {
    const occ = incomeOccurrences([src({ id: 'a', name: 'Salário', amount: 3500, receive_day: 10 })],
      [{ id: 'i', description: 'Salário', amount: 3500, type: 'salary', status: 'received', date: '2026-12-10', month: 12, year: 2026, day_of_month: 10, source_id: 'a' }], 2026, 12);
    expect(occ).toHaveLength(1);
    expect(occ[0].status).toBe('received');
  });
  it('inactive sources are ignored', () => {
    expect(incomeOccurrences([src({ id: 'a', name: 'x', amount: 1, receive_day: 5, active: false })], [], 2026, 12)).toHaveLength(0);
  });
  it('partial payment keeps open amount and status', () => {
    const [p] = paymentItems([{ id: 'b', name: 'Conta', amount: 1000, due_day: 20, payments: [{ paid_month: '2026-12', amount_paid: 600 }] }], [], {}, 2026, 12, '2026-12-10');
    expect([p.paid, p.open, p.status]).toEqual([600, 400, 'partial']);
  });
  it('unpaid past due is overdue', () => {
    const [p] = paymentItems([{ id: 'b', name: 'Luz', amount: 180, due_day: 5, payments: [] }], [], {}, 2026, 12, '2026-12-10');
    expect(p.status).toBe('overdue');
  });
  it('expected income is not part of the real balance; paid bills are not deducted again', () => {
    const incomes = incomeOccurrences([src({ id: 'a', name: 'S', amount: 3000, receive_day: 1 }), src({ id: 'b', name: 'V', amount: 800, receive_day: 20 })],
      [{ id: 'i', description: 'S', amount: 3000, type: 'salary', status: 'received', date: '2026-12-01', month: 12, year: 2026, day_of_month: 1, source_id: 'a' }], 2026, 12);
    const pays = paymentItems([{ id: 'b', name: 'Luz', amount: 200, due_day: 5, payments: [{ paid_month: '2026-12', amount_paid: null }] }, { id: 'c', name: 'Net', amount: 100, due_day: 25, payments: [] }], [], {}, 2026, 12, '2026-12-10');
    const plan = monthPlan(incomes, pays, [], '2026-12-10');
    expect(plan.realBalance).toBe(2800);
    expect(plan.projectedBalance).toBe(2800 + 800 - 100);
  });
});
