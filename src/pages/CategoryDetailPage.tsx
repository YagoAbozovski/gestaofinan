import { useState } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { useFinance } from '@/contexts/FinanceContext';
import { formatCurrency, getCurrentMonth, formatMonth } from '@/lib/finance-utils';
import { Card } from '@/components/ui/card';
import { ArrowLeft } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';

export default function CategoryDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { categories, cards, getExpensesForMonth } = useFinance();
  const [expandedCard, setExpandedCard] = useState<string | null>(null);
  
  const month = searchParams.get('month') || getCurrentMonth();
  const category = categories.find(c => c.id === id);
  const expenses = getExpensesForMonth(month).filter(e => e.category_id === id);
  const total = expenses.reduce((s, e) => s + e.amount, 0);

  // Group by card
  const byCard: Record<string, { name: string; total: number; expenses: typeof expenses }> = {};
  expenses.forEach(exp => {
    const key = exp.card_id || 'other';
    const card = cards.find(c => c.id === exp.card_id);
    if (!byCard[key]) byCard[key] = { name: card?.name || 'Outros pagamentos', total: 0, expenses: [] };
    byCard[key].total += exp.amount;
    byCard[key].expenses.push(exp);
  });

  const chartData = Object.entries(byCard).map(([, val]) => ({
    name: val.name.length > 10 ? val.name.slice(0, 10) + '…' : val.name,
    valor: val.total,
  }));

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-muted-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <h1 className="text-lg font-bold">{category?.name || 'Categoria'}</h1>
          <p className="text-xs text-muted-foreground capitalize">{formatMonth(month)}</p>
        </div>
      </div>

      <Card className="p-5 text-center">
        <p className="text-sm text-muted-foreground">Total na categoria</p>
        <p className="text-3xl font-bold mt-1">{formatCurrency(total)}</p>
      </Card>

      {chartData.length > 1 && (
        <Card className="p-4">
          <p className="text-xs font-medium text-muted-foreground mb-3">Gasto por forma de pagamento</p>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={chartData}>
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip formatter={(v: number) => formatCurrency(v)} />
              <Bar dataKey="valor" fill="hsl(168, 55%, 38%)" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      <div className="space-y-2">
        {Object.entries(byCard).map(([key, val]) => (
          <div key={key}>
            <Card
              className="p-4 flex items-center justify-between cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => setExpandedCard(expandedCard === key ? null : key)}
            >
              <p className="text-sm font-semibold">{val.name}</p>
              <p className="text-sm font-bold">{formatCurrency(val.total)}</p>
            </Card>
            {expandedCard === key && (
              <div className="ml-4 mt-1 space-y-1">
                {val.expenses.map(exp => (
                  <div key={exp.id} className="flex items-center justify-between py-2 px-3 border-l-2 border-primary">
                    <div>
                      <p className="text-xs font-medium">{exp.description}</p>
                      <p className="text-[10px] text-muted-foreground">{new Date(exp.date + 'T12:00:00').toLocaleDateString('pt-BR')}</p>
                    </div>
                    <p className="text-xs font-semibold">{formatCurrency(exp.amount)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
