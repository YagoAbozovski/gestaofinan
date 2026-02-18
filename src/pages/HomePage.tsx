import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFinance } from '@/contexts/FinanceContext';
import { formatCurrency, getCurrentMonth, formatMonth } from '@/lib/finance-utils';
import { Plus, CreditCard, CalendarClock, Wallet, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function HomePage() {
  const { data, getExpensesForMonth } = useFinance();
  const navigate = useNavigate();
  const currentMonth = getCurrentMonth();
  const monthExpenses = getExpensesForMonth(currentMonth);
  const totalSpent = monthExpenses.reduce((s, e) => s + e.amount, 0);
  const now = new Date();

  // Upcoming bills (next 7 days)
  const upcomingBills = data.recurringBills
    .filter(b => {
      const daysUntil = b.dueDay - now.getDate();
      return daysUntil >= 0 && daysUntil <= 7 && b.paidMonth !== currentMonth;
    })
    .sort((a, b) => a.dueDay - b.dueDay);

  // Upcoming card due dates
  const upcomingCards = data.cards
    .filter(c => {
      const daysUntil = c.dueDay - now.getDate();
      return daysUntil >= 0 && daysUntil <= 10;
    })
    .sort((a, b) => a.dueDay - b.dueDay);

  const totalUpcoming = upcomingBills.reduce((s, b) => s + b.amount, 0);
  const remaining = data.monthlyBalance - totalSpent;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Olá, {data.userName} 👋</p>
          <h1 className="text-xl font-bold capitalize">{formatMonth(currentMonth)}</h1>
        </div>
      </div>

      {/* Balance Card */}
      <Card className="p-5 bg-primary text-primary-foreground">
        <p className="text-sm opacity-80">Saldo do mês</p>
        <p className="text-3xl font-bold mt-1">{formatCurrency(remaining)}</p>
        <div className="flex items-center gap-4 mt-3 text-sm opacity-80">
          <span>Renda: {formatCurrency(data.monthlyBalance)}</span>
          <span>•</span>
          <span>Gasto: {formatCurrency(totalSpent)}</span>
        </div>
      </Card>

      {/* Quick Stats */}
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

      {/* Upcoming */}
      {(upcomingBills.length > 0 || upcomingCards.length > 0) && (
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
                    <p className="text-xs text-muted-foreground">Dia {bill.dueDay}</p>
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
                    <p className="text-xs text-muted-foreground">Fatura dia {card.dueDay}</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Recent expenses */}
      {monthExpenses.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-muted-foreground">Últimos gastos</h2>
            <button onClick={() => navigate('/summary')} className="text-xs text-primary font-medium">Ver todos</button>
          </div>
          <div className="space-y-2">
            {monthExpenses.slice(-5).reverse().map(exp => {
              const cat = data.categories.find(c => c.id === exp.categoryId);
              return (
                <Card key={exp.id} className="p-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">{exp.description}</p>
                    <p className="text-xs text-muted-foreground">{cat?.name || 'Outros'}</p>
                  </div>
                  <p className="text-sm font-semibold text-increase">{formatCurrency(exp.amount)}</p>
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
