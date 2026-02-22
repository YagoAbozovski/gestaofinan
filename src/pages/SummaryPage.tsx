import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFinance } from '@/contexts/FinanceContext';
import { formatCurrency, getCurrentMonth, formatMonth } from '@/lib/finance-utils';
import { getMonthlyTotal, getActiveExpensesForMonth } from '@/lib/installment-utils';
import { Card } from '@/components/ui/card';
import { ArrowLeft, ChevronLeft, ChevronRight, TrendingDown, TrendingUp } from 'lucide-react';

export default function SummaryPage() {
  const { categories, expenses } = useFinance();
  const navigate = useNavigate();
  const [monthOffset, setMonthOffset] = useState(0);
  
  const getMonth = (offset: number) => {
    const d = new Date();
    d.setMonth(d.getMonth() - offset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };

  const month = getMonth(monthOffset);
  const prevMonth = getMonth(monthOffset + 1);
  const monthExpenses = getActiveExpensesForMonth(expenses, month);
  const prevMonthExpenses = getActiveExpensesForMonth(expenses, prevMonth);
  const totalSpent = getMonthlyTotal(expenses, month);

  const byCategory = categories.map(cat => {
    const catExpenses = monthExpenses.filter(e => e.category_id === cat.id);
    const catTotal = catExpenses.reduce((s, e) => s + e.monthlyValue, 0);
    const prevCatExpenses = prevMonthExpenses.filter(e => e.category_id === cat.id);
    const prevTotal = prevCatExpenses.reduce((s, e) => s + e.monthlyValue, 0);
    const diff = prevTotal > 0 ? ((catTotal - prevTotal) / prevTotal) * 100 : 0;
    return { ...cat, total: catTotal, prevTotal, diff, count: catExpenses.length };
  }).filter(c => c.total > 0).sort((a, b) => b.total - a.total);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/')} className="text-muted-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-bold">Resumo do Mês</h1>
      </div>

      {/* Month Selector */}
      <div className="flex items-center justify-between">
        <button onClick={() => setMonthOffset(o => o + 1)} className="p-2 text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <span className="font-semibold capitalize">{formatMonth(month)}</span>
        <button onClick={() => setMonthOffset(o => Math.max(0, o - 1))} className="p-2 text-muted-foreground" disabled={monthOffset === 0}>
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Total */}
      <Card className="p-5 text-center">
        <p className="text-sm text-muted-foreground">Total gasto</p>
        <p className="text-3xl font-bold mt-1">{formatCurrency(totalSpent)}</p>
      </Card>

      {/* Categories */}
      <div className="space-y-2">
        {byCategory.map(cat => (
          <Card
            key={cat.id}
            className="p-4 flex items-center justify-between cursor-pointer hover:shadow-md transition-shadow"
            onClick={() => navigate(`/category/${cat.id}?month=${month}`)}
          >
            <div>
              <p className="text-sm font-semibold">{cat.name}</p>
              <p className="text-xs text-muted-foreground">{cat.count} lançamentos</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold">{formatCurrency(cat.total)}</p>
              {cat.prevTotal > 0 && (
                <div className={`flex items-center gap-1 text-xs ${cat.diff <= 0 ? 'text-economy' : 'text-increase'}`}>
                  {cat.diff <= 0 ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
                  <span>{Math.abs(cat.diff).toFixed(0)}%</span>
                </div>
              )}
            </div>
          </Card>
        ))}
        {byCategory.length === 0 && (
          <p className="text-center text-muted-foreground text-sm py-8">Nenhum gasto registrado neste mês</p>
        )}
      </div>
    </div>
  );
}
