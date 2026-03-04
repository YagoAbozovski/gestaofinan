import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useFinance } from '@/contexts/FinanceContext';
import { formatCurrency } from '@/lib/finance-utils';
import { ArrowLeft, CreditCard, Lock } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

export default function CardDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { cards, installments, expenses, getCardUsedLimit, getCardAvailableLimit } = useFinance();

  const card = cards.find(c => c.id === id);

  const usedLimit = id ? getCardUsedLimit(id) : 0;
  const availableLimit = id ? getCardAvailableLimit(id) : 0;
  const creditLimit = card?.credit_limit ?? card?.card_limit ?? 0;
  const usagePercent = creditLimit > 0 ? Math.min(100, (usedLimit / creditLimit) * 100) : 0;

  const cardInstallments = useMemo(() => {
    if (!id) return [];
    return installments
      .filter(i => i.card_id === id)
      .sort((a, b) => a.year !== b.year ? a.year - b.year : a.month - b.month);
  }, [installments, id]);

  // Group installments by month/year
  const groupedInstallments = useMemo(() => {
    const groups: Record<string, typeof cardInstallments> = {};
    cardInstallments.forEach(inst => {
      const key = `${inst.year}-${String(inst.month).padStart(2, '0')}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(inst);
    });
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [cardInstallments]);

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
        <CardContent className="p-4 space-y-4">
          <div className="flex items-center gap-3">
            <CreditCard className="h-5 w-5 text-muted-foreground" />
            <div className="flex gap-4 text-sm text-muted-foreground">
              <span>Fecha dia {card.closing_day ?? '-'}</span>
              <span>Vence dia {card.due_day}</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs text-muted-foreground mb-1">
              <span>Usado: {formatCurrency(usedLimit)}</span>
              <span>Limite: {formatCurrency(creditLimit)}</span>
            </div>
            <Progress value={usagePercent} className="h-2" />
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <p className="text-xs text-muted-foreground">Limite</p>
              <p className="text-sm font-bold">{formatCurrency(creditLimit)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Usado</p>
              <p className="text-sm font-bold text-destructive">{formatCurrency(usedLimit)}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Disponível</p>
              <p className={`text-sm font-bold ${availableLimit <= 0 ? 'text-destructive' : 'text-primary'}`}>
                {formatCurrency(availableLimit)}
              </p>
            </div>
          </div>

          {availableLimit <= 0 && (
            <div className="flex items-center gap-2 text-xs text-destructive bg-destructive/10 p-2 rounded-md">
              <Lock className="h-4 w-4" />
              <span>Limite esgotado. Novos gastos bloqueados neste cartão.</span>
            </div>
          )}
        </CardContent>
      </Card>

      <div>
        <h2 className="text-sm font-semibold mb-2">Parcelas por mês</h2>
        {groupedInstallments.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nenhuma parcela registrada.</p>
        ) : (
          <div className="space-y-3">
            {groupedInstallments.map(([monthKey, items]) => {
              const monthTotal = items.reduce((s, i) => s + i.amount, 0);
              const [y, m] = monthKey.split('-');
              const monthLabel = new Date(parseInt(y), parseInt(m) - 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
              return (
                <Card key={monthKey} className="p-3">
                  <div className="flex justify-between items-center mb-2">
                    <p className="text-sm font-semibold capitalize">{monthLabel}</p>
                    <p className="text-sm font-bold">{formatCurrency(monthTotal)}</p>
                  </div>
                  <div className="space-y-1">
                    {items.map(inst => {
                      const expense = expenses.find(e => e.id === inst.expense_id);
                      return (
                        <div key={inst.id} className="flex justify-between text-xs">
                          <span className="text-muted-foreground">
                            {expense?.description ?? 'Gasto'} ({inst.installment_number}/{inst.total_installments})
                          </span>
                          <span className="font-medium">{formatCurrency(inst.amount)}</span>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
