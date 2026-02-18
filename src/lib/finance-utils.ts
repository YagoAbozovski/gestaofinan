import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

export function formatMonth(month: string): string {
  // month is "YYYY-MM"
  const date = parseISO(month + '-01');
  return format(date, "MMMM 'de' yyyy", { locale: ptBR });
}

export function getCurrentMonth(): string {
  return format(new Date(), 'yyyy-MM');
}

export function getPreviousMonth(month: string): string {
  const date = parseISO(month + '-01');
  date.setMonth(date.getMonth() - 1);
  return format(date, 'yyyy-MM');
}

export function getMonthsList(count: number): string[] {
  const months: string[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(format(d, 'yyyy-MM'));
  }
  return months;
}
