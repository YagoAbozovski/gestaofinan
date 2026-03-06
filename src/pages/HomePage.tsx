import { useNavigate } from 'react-router-dom';
import { useFinance } from '@/contexts/FinanceContext';
import { useAuth } from '@/contexts/AuthContext';
import { formatCurrency, getCurrentMonth, formatMonth } from '@/lib/finance-utils';
import { getActiveExpensesForMonth } from '@/lib/installment-utils';
import { Plus, CreditCard, CalendarClock, Wallet, Sparkles, DollarSign, TrendingUp, ArrowDownCircle, ArrowUpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

const INCOME_TYPE_LABELS: Record<string, string> = {
  salary: 'Salário',
  commission: 'Comissão',
  service: 'Serviço',
  extra: 'Extra',
};

export default function HomePage() {
  const { account, recurringBills, cards, expenses, categories, invoices, incomes, getMonthlyIncomeTotal, getIncomesForMonth } = useFinance();
  const { profile } = useAuth();
  const navigate = useNavigate();
  const currentMonth = getCurrentMonth();
  
  const now = new Date();
  const currentMonthNum = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  // Monthly income total
  const monthlyIncomeTotal = getMonthlyIncomeTotal(currentMonthNum, currentYear);
  const monthIncomes = getIncomesForMonth(currentMonthNum, currentYear);

  // Non-credit expenses for this month
  const nonCreditExpenses = getActiveExpensesForMonth(expenses.filter(e => e.payment_method !== 'credit'), currentMonth);
  const nonCreditTotal = nonCreditExpenses.reduce((s, e) => s + e.monthlyValue, 0);

  // Current month card invoices total
  const currentInvoicesTotal = invoices
    .filter(inv => inv.month === currentMonthNum && inv.year === currentYear)
    .reduce((s, inv) => s + inv.total_amount, 0);

  const totalSpent = nonCreditTotal + currentInvoicesTotal;

  // All month expenses for the list (non-credit only shown inline)
  const monthExpenses = getActiveExpensesForMonth(expenses.filter(e => e.payment_method !== 'credit'), currentMonth);

  // Upcoming recurring bills (next 7 days, not yet paid this month)
  const upcomingBills = recurringBills
    .filter(b => {
      const daysUntil = b.due_day - now.getDate();
      return daysUntil >= 0 && daysUntil <= 7 && !b.paidMonths.includes(currentMonth);
    })
    .sort((a, b) => a.due_day - b.due_day);

  const futureRecurringTotal = recurringBills
    .filter(b => !b.paidMonths.includes(currentMonth))
    .reduce((s, b) => s + b.amount, 0);

  // Upcoming card due dates
  const upcomingCards = cards
    .filter(c => {
      const daysUntil = c.due_day - now.getDate();
      return daysUntil >= 0 && daysUntil <= 10;
    })
    .sort((a, b) => a.due_day - b.due_day);

  const totalUpcoming = futureRecurringTotal;
  // Receitas = salário fixo + entradas registradas no mês
  const totalRevenue = (account?.monthly_income ?? 0) + monthlyIncomeTotal;
  const remaining = totalRevenue - totalSpent;

  const hasData = expenses.length > 0 || recurringBills.length > 0 || cards.length > 0 || incomes.length > 0;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">Olá, {profile?.name || 'Usuário'} 👋</p>
          <h1 className="text-xl font-bold capitalize">{formatMonth(currentMonth)}</h1>
        </div>
        <Button variant="outline" size="sm" onClick={() => navigate('/add-income')}>
          <DollarSign className="h-4 w-4 mr-1" /> Registrar entrada
        </Button>
      </div>

      {/* Balance Card */}
      <Card className="p-5 bg-primary text-primary-foreground">
        <p className="text-sm opacity-80">Receitas do mês</p>
        <p className="text-3xl font-bold mt-1">{formatCurrency(totalRevenue)}</p>
        {hasData && (
          <div className="flex items-center gap-3 mt-3 text-sm opacity-80 flex-wrap">
            <span>Gasto: {formatCurrency(totalSpent)}</span>
            {totalUpcoming > 0 && <>
              <span>•</span>
              <span>A pagar: {formatCurrency(totalUpcoming)}</span>
            </>}
            <span>•</span>
            <span>Saldo: {formatCurrency(remaining)}</span>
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
              Adicione seu primeiro gasto ou entrada para ver os cálculos e resumos financeiros aqui.
            </p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => navigate('/add-expense')}>
              <Plus className="h-4 w-4 mr-1" /> Gasto
            </Button>
            <Button size="sm" variant="outline" onClick={() => navigate('/add-income')}>
              <DollarSign className="h-4 w-4 mr-1" /> Entrada
            </Button>
          </div>
        </Card>
      )}

      {/* Quick Stats */}
      {hasData && (
        <div className="grid grid-cols-2 gap-3">
          <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/summary')}>
            <div className="flex items-center gap-2 text-economy mb-1">
              <ArrowDownCircle className="h-4 w-4" />
              <span className="text-xs font-medium">Receitas</span>
            </div>
            <p className="text-lg font-bold text-economy">{formatCurrency(totalRevenue)}</p>
          </Card>
          <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/summary')}>
            <div className="flex items-center gap-2 text-increase mb-1">
              <ArrowUpCircle className="h-4 w-4" />
              <span className="text-xs font-medium">Gastos</span>
            </div>
            <p className="text-lg font-bold text-increase">{formatCurrency(totalSpent)}</p>
          </Card>
          <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/summary')}>
            <div className="flex items-center gap-2 text-warning mb-1">
              <CalendarClock className="h-4 w-4" />
              <span className="text-xs font-medium">A pagar</span>
            </div>
            <p className="text-lg font-bold text-warning">{formatCurrency(totalUpcoming)}</p>
          </Card>
          <Card className="p-4 cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/summary')}>
            <div className="flex items-center gap-2 text-primary mb-1">
              <Wallet className="h-4 w-4" />
              <span className="text-xs font-medium">Saldo disponível</span>
            </div>
            <p className="text-lg font-bold text-primary">{formatCurrency(remaining)}</p>
          </Card>
        </div>
      )}

      {/* Recent incomes */}
      {hasData && monthIncomes.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-muted-foreground">Entradas do mês</h2>
            <button onClick={() => navigate('/summary')} className="text-xs text-primary font-medium">Ver resumo</button>
          </div>
          <div className="space-y-2">
            {monthIncomes.slice(0, 3).map(inc => (
              <Card key={inc.id} className="p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-economy/10 flex items-center justify-center">
                    <DollarSign className="h-4 w-4 text-economy" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{inc.description}</p>
                    <p className="text-xs text-muted-foreground">{INCOME_TYPE_LABELS[inc.type] || inc.type}</p>
                  </div>
                </div>
                <p className="text-sm font-semibold text-economy">{formatCurrency(inc.amount)}</p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Card invoices for current month */}
      {hasData && currentInvoicesTotal > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-2">Faturas do mês</h2>
          <div className="space-y-2">
            {cards.map(card => {
              const inv = invoices.find(i => i.card_id === card.id && i.month === currentMonthNum && i.year === currentYear);
              if (!inv || inv.total_amount === 0) return null;
              return (
                <Card key={card.id} className="p-3 flex items-center justify-between cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate(`/card/${card.id}`)}>
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-increase-soft flex items-center justify-center">
                      <CreditCard className="h-4 w-4 text-increase" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{card.name}</p>
                      <p className="text-xs text-muted-foreground">Vence dia {card.due_day}</p>
                    </div>
                  </div>
                  <p className="text-sm font-semibold">{formatCurrency(inv.total_amount)}</p>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Upcoming */}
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
            {upcomingCards.map(card => {
              const inv = invoices.find(i => i.card_id === card.id && i.month === currentMonthNum && i.year === currentYear);
              return (
                <Card key={card.id} className="p-3 flex items-center justify-between cursor-pointer" onClick={() => navigate(`/card/${card.id}`)}>
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-increase-soft flex items-center justify-center">
                      <CreditCard className="h-4 w-4 text-increase" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">{card.name}</p>
                      <p className="text-xs text-muted-foreground">Fatura dia {card.due_day}</p>
                    </div>
                  </div>
                  {inv && <p className="text-sm font-semibold">{formatCurrency(inv.total_amount)}</p>}
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent non-credit expenses */}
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
                    <p className="text-xs text-muted-foreground">{cat?.name || 'Outros'}</p>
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
