import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useFinance } from '@/contexts/FinanceContext';
import { ArrowLeft, CreditCard } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function CardDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { cards, expenses } = useFinance();

  const card = cards.find(c => c.id === id);

  const { totalSpent, cardExpenses } = useMemo(() => {
    const filtered = expenses.filter(e => e.card_id === id);
    const total = filtered.reduce((sum, e) => sum + e.amount, 0);
    return { totalSpent: total, cardExpenses: filtered };
  }, [expenses, id]);

  const availableCredit = card ? card.card_limit - totalSpent : 0;

  if (!card) {
    return (
      <div className="space-y-5 animate-fade-in">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="text-muted-foreground">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-lg font-bold">Cartão não encontrado</h1>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-muted-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-bold">{card.name}</h1>
      </div>

      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center gap-3">
            <CreditCard className="h-5 w-5 text-muted-foreground" />
            <span className="text-sm font-medium">Vencimento: dia {card.due_day}</span>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <p className="text-xs text-muted-foreground">Limite</p>
              <p className="text-sm font-bold">R$ {card.card_limit.toFixed(2).replace('.', ',')}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Usado</p>
              <p className="text-sm font-bold text-destructive">R$ {totalSpent.toFixed(2).replace('.', ',')}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Disponível</p>
              <p className="text-sm font-bold text-primary">R$ {availableCredit.toFixed(2).replace('.', ',')}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div>
        <h2 className="text-sm font-semibold mb-2">Últimos gastos</h2>
        {cardExpenses.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nenhum gasto neste cartão.</p>
        ) : (
          <div className="space-y-2">
            {cardExpenses.slice(0, 20).map(exp => (
              <Card key={exp.id} className="p-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">{exp.description}</p>
                  <p className="text-xs text-muted-foreground">{exp.date}{exp.installment_total ? ` • ${exp.installment_number}/${exp.installment_total}` : ''}</p>
                </div>
                <p className="text-sm font-bold">R$ {exp.amount.toFixed(2).replace('.', ',')}</p>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
