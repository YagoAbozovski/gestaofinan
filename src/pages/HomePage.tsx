import { useNavigate } from 'react-router-dom';
import { useFinance } from '@/contexts/FinanceContext';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency, getCurrentMonth, formatMonth } from '@/lib/finance-utils';
import { getMonthlyTotal, getActiveExpensesForMonth, getFutureCommitments } from '@/lib/installment-utils';
import { Plus, CreditCard, CalendarClock, Wallet, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function HomePage() {
  const { account, recurringBills, cards, expenses, categories, getExpensesForMonth } = useFinance();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const currentMonth = getCurrentMonth();
  const totalSpent = getMonthlyTotal(expenses, currentMonth);
  const monthExpenses = getActiveExpensesForMonth(expenses, currentMonth);
  const now = new Date();

  // Upcoming recurring bills (next 7 days, not yet paid this month)
  const upcomingBills = recurringBills
    .filter(b => {
      const daysUntil = b.due_day - now.getDate();
      return daysUntil >= 0 && daysUntil <= 7 && !b.paidMonths.includes(currentMonth);
    })
    .sort((a, b) => a.due_day - b.due_day);

  // All unpaid recurring bills total (for future balance)
  const futureRecurringTotal = recurringBills
    .filter(b => !b.paidMonths.includes(currentMonth))
    .reduce((s, b) => s + b.amount, 0);

  // Future installments using installment-aware calculation
  const futureCommitments = getFutureCommitments(expenses, recurringBills, 3);
  const futureInstallmentsTotal = futureCommitments.reduce((s, c) => s + c.installmentsTotal, 0);

  // Upcoming card due dates
  const upcomingCards = cards
    .filter(c => {
      const daysUntil = c.due_day - now.getDate();
      return daysUntil >= 0 && daysUntil <= 10;
    })
    .sort((a, b) => a.due_day - b.due_day);

  const totalUpcoming = futureRecurringTotal + futureInstallmentsTotal;
  const remaining = (account?.monthly_income ?? 0) - totalSpent - totalUpcoming;

  const hasData = expenses.length > 0 || recurringBills.length > 0 || cards.length > 0;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Olá, {profile?.name || 'Usuário'} 👋</p>
          <h1 className="text-xl font-bold capitalize">{formatMonth(currentMonth)}</h1>
        </div>
      </div>

      {/* Balance Card */}
      <Card className="p-5 bg-primary text-primary-foreground">
        <p className="text-sm opacity-80">Renda mensal</p>
        <p className="text-3xl font-bold mt-1">{formatCurrency(account?.monthly_income ?? 0)}</p>
        {hasData && (
          <div className="flex items-center gap-3 mt-3 text-sm opacity-80 flex-wrap">
            <span>Gasto: {formatCurrency(totalSpent)}</span>
            {totalUpcoming > 0 && <>
              <span>•</span>
              <span>A pagar: {formatCurrency(totalUpcoming)}</span>
            </>}
            <span>•</span>
            <span>Restante: {formatCurrency(remaining)}</span>
          </div>
        )}
      </Card>

      {/* Empty state */}
      {!hasData && (
        <Card className="p-6 flex flex-col items-center text-center gap-3">
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
            <Sparkles className="h-6 w-6 text-primary" />
          </div>
          <div>
            <p className="font-semibold text-sm">Tudo pronto para começar!</p>
            <p className="text-xs text-muted-foreground mt-1">
              Adicione seu primeiro gasto para ver os cálculos e resumos financeiros aqui.
            </p>
          </div>
          <Button size="sm" onClick={() => navigate('/add-expense')}>
            <Plus className="h-4 w-4 mr-1" /> Adicionar gasto
          </Button>
        </Card>
      )}

      {/* Quick Stats - only when has data */}
      {hasData && (
        <div className="grid grid-cols-2 gap-3">
          <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/summary')}>
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Wallet className="h-4 w-4" />
              <span className="text-xs font-medium">Total gasto</span>
            </div>
            <p className="text-lg font-bold">{formatCurrency(totalSpent)}</p>
          </Card>
          <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/summary')}>
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <CalendarClock className="h-4 w-4" />
              <span className="text-xs font-medium">A pagar</span>
            </div>
            <p className="text-lg font-bold">{formatCurrency(totalUpcoming)}</p>
          </Card>
        </div>
      )}

      {/* Upcoming - only when has data */}
      {hasData && (upcomingBills.length > 0 || upcomingCards.length > 0) && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-2">Próximos vencimentos</h2>
          <div className="space-y-2">
            {upcomingBills.map(bill => (
              <Card key={bill.id} className="p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-warning-soft flex items-center justify-center">
                    <CalendarClock className="h-4 w-4 text-warning" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{bill.name}</p>
                    <p className="text-xs text-muted-foreground">Dia {bill.due_day}</p>
                  </div>
                </div>
                <p className="text-sm font-semibold">{formatCurrency(bill.amount)}</p>
              </Card>
            ))}
            {upcomingCards.map(card => (
              <Card key={card.id} className="p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-increase-soft flex items-center justify-center">
                    <CreditCard className="h-4 w-4 text-increase" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{card.name}</p>
                    <p className="text-xs text-muted-foreground">Fatura dia {card.due_day}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Future commitments - only when has data */}
      {hasData && futureCommitments.some(c => c.total > 0) && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-2">Compromissos futuros</h2>
          <div className="space-y-2">
            {futureCommitments.filter(c => c.total > 0).map(c => (
              <Card key={c.month} className="p-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium capitalize">{formatMonth(c.month)}</p>
                  <p className="text-xs text-muted-foreground">
                    {c.installmentsTotal > 0 ? `Parcelas: ${formatCurrency(c.installmentsTotal)}` : ''}
                    {c.installmentsTotal > 0 && c.recurringTotal > 0 ? ' • ' : ''}
                    {c.recurringTotal > 0 ? `Fixos: ${formatCurrency(c.recurringTotal)}` : ''}
                  </p>
                </div>
                <p className="text-sm font-bold">{formatCurrency(c.total)}</p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Recent expenses - only when has data */}
      {hasData && monthExpenses.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-muted-foreground">Últimos gastos</h2>
            <button onClick={() => navigate('/summary')} className="text-xs text-primary font-medium">Ver todos</button>
          </div>
          <div className="space-y-2">
          {monthExpenses.slice(0, 5).map(exp => {
              const cat = categories.find(c => c.id === exp.category_id);
              return (
                <Card key={exp.id} className="p-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{exp.description}</p>
                    <p className="text-xs text-muted-foreground">
                      {cat?.name || 'Outros'}
                      {exp.installment_total && exp.installment_total > 1 ? ` • parcela ${formatCurrency(exp.monthlyValue)}` : ''}
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-increase">{formatCurrency(exp.monthlyValue)}</p>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* FAB */}
      <Button
        onClick={() => navigate('/add-expense')}
        className="fixed bottom-20 right-4 h-14 w-14 rounded-full shadow-lg z-40 max-w-lg"
        size="icon"
      >
        <Plus className="h-6 w-6" />
      </Button>
    </div>
  );
}
