// Pure planning logic: income occurrences, payment statuses and monthly projection.
export type IncomeStatus = 'expected' | 'received';
export type PayStatus = 'pending' | 'partial' | 'paid' | 'overdue';

export interface SourceLike {
  id: string; name: string; amount: number; kind: string;
  receive_day: number | null; receive_date: string | null; active: boolean;
}
export interface IncomeLike {
  id: string; description: string; amount: number; type: string;
  status?: string | null; date: string | null; month: number | null; year: number | null;
  day_of_month: number | null; source_id?: string | null;
}
export interface IncomeOccurrence {
  key: string; label: string; amount: number; date: string; status: IncomeStatus;
  incomeId: string | null; sourceId: string | null; type: string;
}
export interface BillLike { id: string; name: string; amount: number; due_day: number; payments: { paid_month: string; amount_paid: number | null }[] }
export interface InvoiceLike { id: string; card_id: string; month: number; year: number; total_amount: number; amount_paid: number; status: string }
export interface PaymentItem {
  key: string; label: string; origin: 'bill' | 'invoice'; sourceId: string; date: string;
  amount: number; paid: number; open: number; status: PayStatus;
}

const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;
export const clampDay = (y: number, m: number, d: number) => Math.min(Math.max(d, 1), new Date(y, m, 0).getDate());
export const toISODate = (d: Date) => ymd(d.getFullYear(), d.getMonth() + 1, d.getDate());

function incomeDate(i: IncomeLike): string | null {
  if (i.date) return i.date.slice(0, 10);
  if (i.year && i.month) return ymd(i.year, i.month, clampDay(i.year, i.month, i.day_of_month ?? 1));
  return null;
}

/** All income entries for month m (1-12) of year y. A fixed source shows once per month; its recorded entry replaces the forecast. */
export function incomeOccurrences(sources: SourceLike[], incomes: IncomeLike[], y: number, m: number): IncomeOccurrence[] {
  const prefix = `${y}-${pad(m)}`;
  const out: IncomeOccurrence[] = [];
  const recordedSources = new Set<string>();
  for (const i of incomes) {
    const date = incomeDate(i);
    if (!date || !date.startsWith(prefix)) continue;
    if (i.source_id) recordedSources.add(i.source_id);
    out.push({
      key: `inc-${i.id}`, label: i.description, amount: Number(i.amount), date,
      status: i.status === 'expected' ? 'expected' : 'received',
      incomeId: i.id, sourceId: i.source_id ?? null, type: i.type,
    });
  }
  for (const s of sources) {
    if (!s.active || recordedSources.has(s.id)) continue;
    let date: string | null = null;
    if (s.kind === 'fixed' && s.receive_day) date = ymd(y, m, clampDay(y, m, s.receive_day));
    if (s.kind === 'variable' && s.receive_date?.startsWith(prefix)) date = s.receive_date.slice(0, 10);
    if (!date) continue;
    out.push({ key: `src-${s.id}`, label: s.name, amount: Number(s.amount), date, status: 'expected', incomeId: null, sourceId: s.id, type: s.kind === 'fixed' ? 'salary' : 'extra' });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.label.localeCompare(b.label));
}

export function paymentStatus(amount: number, paid: number, date: string, today: string): PayStatus {
  if (paid >= amount - 0.005) return 'paid';
  if (date < today) return 'overdue';
  if (paid > 0) return 'partial';
  return 'pending';
}

export function paymentItems(bills: BillLike[], invoices: InvoiceLike[], cardInfo: Record<string, { name: string; due_day: number }>, y: number, m: number, today: string): PaymentItem[] {
  const month = `${y}-${pad(m)}`;
  const items: PaymentItem[] = [];
  for (const b of bills) {
    const p = b.payments.find(x => x.paid_month === month);
    const amount = Number(b.amount);
    const paid = p ? Math.min(amount, p.amount_paid == null ? amount : Number(p.amount_paid)) : 0;
    const date = ymd(y, m, clampDay(y, m, b.due_day));
    items.push({ key: `bill-${b.id}`, label: b.name, origin: 'bill', sourceId: b.id, date, amount, paid, open: amount - paid, status: paymentStatus(amount, paid, date, today) });
  }
  for (const inv of invoices) {
    if (inv.month !== m || inv.year !== y || Number(inv.total_amount) <= 0) continue;
    const card = cardInfo[inv.card_id];
    const amount = Number(inv.total_amount);
    const paid = inv.status === 'paid' ? amount : Math.min(amount, Number(inv.amount_paid));
    const date = ymd(y, m, clampDay(y, m, card?.due_day ?? 1));
    items.push({ key: `inv-${inv.id}`, label: card?.name ?? 'Cartão', origin: 'invoice', sourceId: inv.id, date, amount, paid, open: amount - paid, status: paymentStatus(amount, paid, date, today) });
  }
  return items.sort((a, b) => a.date.localeCompare(b.date) || a.label.localeCompare(b.label));
}

export interface TimelineEvent { date: string; label: string; value: number; realized: boolean }
export interface MonthPlan {
  incomeReceived: number; incomeExpected: number; spent: number;
  paymentsPaid: number; paymentsOpen: number;
  realBalance: number; projectedBalance: number;
  timeline: { date: string; events: TimelineEvent[]; balance: number }[];
}

/** realBalance = received − spent (up to today) − paid; projected also adds expected incomes and subtracts open payments and future spending. */
export function monthPlan(incomes: IncomeOccurrence[], payments: PaymentItem[], expenses: { date: string; description: string; amount: number }[], today: string): MonthPlan {
  const events: TimelineEvent[] = [];
  let incomeReceived = 0, incomeExpected = 0, spent = 0, paymentsPaid = 0, paymentsOpen = 0;
  for (const i of incomes) {
    if (i.status === 'received') incomeReceived += i.amount; else incomeExpected += i.amount;
    events.push({ date: i.date, label: i.label, value: i.amount, realized: i.status === 'received' });
  }
  for (const p of payments) {
    paymentsPaid += p.paid; paymentsOpen += p.open;
    if (p.paid > 0) events.push({ date: p.date, label: `${p.label} (pago)`, value: -p.paid, realized: true });
    if (p.open > 0) events.push({ date: p.date, label: p.label, value: -p.open, realized: false });
  }
  let futureSpent = 0;
  for (const e of expenses) {
    const done = e.date <= today;
    if (done) spent += Number(e.amount); else futureSpent += Number(e.amount);
    events.push({ date: e.date, label: e.description, value: -Number(e.amount), realized: done });
  }
  events.sort((a, b) => a.date.localeCompare(b.date));
  const timeline: MonthPlan['timeline'] = [];
  let running = 0;
  for (const ev of events) {
    running += ev.value;
    const last = timeline[timeline.length - 1];
    if (last && last.date === ev.date) { last.events.push(ev); last.balance = running; }
    else timeline.push({ date: ev.date, events: [ev], balance: running });
  }
  const realBalance = incomeReceived - spent - paymentsPaid;
  return {
    incomeReceived, incomeExpected, spent, paymentsPaid, paymentsOpen, realBalance,
    projectedBalance: realBalance + incomeExpected - paymentsOpen - futureSpent, timeline,
  };
}
