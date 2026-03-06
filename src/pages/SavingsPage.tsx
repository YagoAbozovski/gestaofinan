import { useFinance } from '@/contexts/FinanceContext';
import { formatCurrency, getCurrentMonth, getMonthsList, formatMonth, getPreviousMonth } from '@/lib/finance-utils';
import { Card } from '@/components/ui/card';
import { ArrowLeft, TrendingDown, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function SavingsPage() {
  const { categories, getExpensesForMonth } = useFinance();
  const navigate = useNavigate();
  const months = getMonthsList(6).reverse();

  const monthlyData = months.map(m => {
    const total = getExpensesForMonth(m).reduce((s, e) => s + e.amount, 0);
    const label = format(parseISO(m + '-01'), 'MMM', { locale: ptBR });
    return { month: m, label, total };
  });

  const currentMonth = getCurrentMonth();
  const prevMonth = getPreviousMonth(currentMonth);
  const currentTotal = getExpensesForMonth(currentMonth).reduce((s, e) => s + e.amount, 0);
  const prevTotal = getExpensesForMonth(prevMonth).reduce((s, e) => s + e.amount, 0);
  const diff = prevTotal - currentTotal;
  const isEconomy = diff >= 0;

  // Accumulated savings (only reductions, never negative)
  let accumulated = 0;
  for (let i = 1; i < monthlyData.length; i++) {
    const saving = monthlyData[i - 1].total - monthlyData[i].total;
    if (saving > 0) accumulated += saving;
  }

  const categoryComparison = categories.map(cat => {
    const cur = getExpensesForMonth(currentMonth).filter(e => e.category_id === cat.id).reduce((s, e) => s + e.amount, 0);
    const prev = getExpensesForMonth(prevMonth).filter(e => e.category_id === cat.id).reduce((s, e) => s + e.amount, 0);
    return { ...cat, current: cur, previous: prev, diff: prev - cur };
  }).filter(c => c.current > 0 || c.previous > 0);

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/dashboard')} className="text-muted-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-bold">Economia</h1>
      </div>

      {/* Main savings card */}
      <Card className={`p-5 ${isEconomy ? 'bg-economy-soft' : 'bg-increase-soft'}`}>
        <div className="flex items-center gap-2 mb-1">
          {isEconomy ? <TrendingDown className="h-5 w-5 text-economy" /> : <TrendingUp className="h-5 w-5 text-increase" />}
          <span className={`text-sm font-medium ${isEconomy ? 'text-economy' : 'text-increase'}`}>
            {isEconomy ? 'Você economizou' : 'Gastou a mais'}
          </span>
        </div>
        <p className={`text-2xl font-bold ${isEconomy ? 'text-economy' : 'text-increase'}`}>
          {formatCurrency(Math.abs(diff))}
        </p>
        <p className="text-xs text-muted-foreground mt-1">em relação ao mês anterior</p>
      </Card>

      {/* Accumulated */}
      <Card className="p-4 bg-economy-soft">
        <p className="text-xs text-muted-foreground">Economia acumulada desde o início</p>
        <p className="text-xl font-bold text-economy mt-1">{formatCurrency(accumulated)}</p>
        <p className="text-xs text-muted-foreground mt-0.5">Soma de todos os meses com redução real de gastos</p>
      </Card>

      {/* Trend chart */}
      {monthlyData.length > 1 && (
        <Card className="p-4">
          <p className="text-xs font-medium text-muted-foreground mb-3">Tendência de gastos</p>
          <ResponsiveContainer width="100%" height={160}>
            <LineChart data={monthlyData}>
              <XAxis dataKey="label" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Line type="monotone" dataKey="total" stroke="hsl(168, 55%, 38%)" strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* By category */}
      <div>
        <h2 className="text-sm font-semibold text-muted-foreground mb-2">Comparação por categoria</h2>
        <div className="space-y-2">
          {categoryComparison.map(cat => (
            <Card key={cat.id} className="p-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">{cat.name}</p>
                <p className="text-xs text-muted-foreground">
                  {formatCurrency(cat.current)} vs {formatCurrency(cat.previous)}
                </p>
              </div>
              <div className={`text-sm font-semibold ${cat.diff >= 0 ? 'text-economy' : 'text-increase'}`}>
                {cat.diff >= 0 ? '-' : '+'}{formatCurrency(Math.abs(cat.diff))}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
