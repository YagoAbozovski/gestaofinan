import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFinance } from '@/contexts/FinanceContext';
import { formatCurrency, getCurrentMonth, formatMonth } from '@/lib/finance-utils';
import { getActiveExpensesForMonth } from '@/lib/installment-utils';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ChevronLeft, ChevronRight, TrendingDown, TrendingUp, Repeat, CreditCard, DollarSign, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

const INCOME_TYPE_LABELS: Record<string, string> = {
  salary: 'Salário',
  commission: 'Comissão',
  service: 'Serviço',
  extra: 'Extra',
};

export default function SummaryPage() {
  const { categories, expenses, recurringBills, installments, invoices, cards, getIncomesForMonth, getMonthlyIncomeTotal, deleteIncome } = useFinance();
  const navigate = useNavigate();
  const [monthOffset, setMonthOffset] = useState(0);
  
  const getMonth = (offset: number) => {
    const d = new Date();
    d.setMonth(d.getMonth() + offset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };

  const month = getMonth(monthOffset);
  const prevMonth = getMonth(monthOffset - 1);
  const currentMonth = getCurrentMonth();
  const isFutureMonth = month > currentMonth;

  const [yearStr, monthStr] = month.split('-');
  const monthNum = parseInt(monthStr);
  const yearNum = parseInt(yearStr);

  // Incomes for this month
  const monthIncomes = getIncomesForMonth(monthNum, yearNum);
  const incomeTotal = getMonthlyIncomeTotal(monthNum, yearNum);

  // Non-credit expenses for this month
  const nonCreditExpenses = getActiveExpensesForMonth(
    expenses.filter(e => e.payment_method !== 'credit'), month
  );
  const nonCreditTotal = nonCreditExpenses.reduce((s, e) => s + e.monthlyValue, 0);

  // Installments for this month
  const monthInstallments = useMemo(() => {
    return installments.filter(i => i.month === monthNum && i.year === yearNum);
  }, [installments, monthNum, yearNum]);

  const installmentsTotal = monthInstallments.reduce((s, i) => s + i.amount, 0);

  // Recurring bills total
  const recurringTotal = recurringBills.reduce((s, b) => s + b.amount, 0);
  const totalSpent = nonCreditTotal + installmentsTotal + (isFutureMonth ? recurringTotal : 0);

  const balance = incomeTotal - totalSpent;

  // Previous month for comparison
  const [prevYearStr, prevMonthStr] = prevMonth.split('-');
  const prevMonthNum = parseInt(prevMonthStr);
  const prevYearNum = parseInt(prevYearStr);

  const prevNonCreditExpenses = getActiveExpensesForMonth(
    expenses.filter(e => e.payment_method !== 'credit'), prevMonth
  );

  // Group by category
  const byCategory = useMemo(() => {
    const catMap: Record<string, { total: number; prevTotal: number; count: number }> = {};

    nonCreditExpenses.forEach(e => {
      if (!catMap[e.category_id]) catMap[e.category_id] = { total: 0, prevTotal: 0, count: 0 };
      catMap[e.category_id].total += e.monthlyValue;
      catMap[e.category_id].count++;
    });

    monthInstallments.forEach(inst => {
      const exp = expenses.find(e => e.id === inst.expense_id);
      const catId = exp?.category_id;
      if (catId) {
        if (!catMap[catId]) catMap[catId] = { total: 0, prevTotal: 0, count: 0 };
        catMap[catId].total += inst.amount;
        catMap[catId].count++;
      }
    });

    prevNonCreditExpenses.forEach(e => {
      if (!catMap[e.category_id]) catMap[e.category_id] = { total: 0, prevTotal: 0, count: 0 };
      catMap[e.category_id].prevTotal += e.monthlyValue;
    });

    const prevInstallments = installments.filter(i => i.month === prevMonthNum && i.year === prevYearNum);
    prevInstallments.forEach(inst => {
      const exp = expenses.find(e => e.id === inst.expense_id);
      const catId = exp?.category_id;
      if (catId) {
        if (!catMap[catId]) catMap[catId] = { total: 0, prevTotal: 0, count: 0 };
        catMap[catId].prevTotal += inst.amount;
      }
    });

    return categories
      .map(cat => {
        const data = catMap[cat.id] || { total: 0, prevTotal: 0, count: 0 };
        const diff = data.prevTotal > 0 ? ((data.total - data.prevTotal) / data.prevTotal) * 100 : 0;
        return { ...cat, ...data, diff };
      })
      .filter(c => c.total > 0)
      .sort((a, b) => b.total - a.total);
  }, [nonCreditExpenses, monthInstallments, prevNonCreditExpenses, installments, expenses, categories, prevMonthNum, prevYearNum]);

  // Card invoices for this month
  const monthInvoices = useMemo(() => {
    return invoices
      .filter(inv => inv.month === monthNum && inv.year === yearNum && inv.total_amount > 0)
      .map(inv => {
        const card = cards.find(c => c.id === inv.card_id);
        return { ...inv, cardName: card?.name ?? 'Cartão' };
      });
  }, [invoices, monthNum, yearNum, cards]);

  const handleDeleteIncome = async (id: string) => {
    try {
      await deleteIncome(id);
      toast.success('Entrada excluída');
    } catch {
      toast.error('Erro ao excluir');
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/dashboard')} className="text-muted-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-bold">Resumo do Mês</h1>
      </div>

      {/* Month Selector */}
      <div className="flex items-center justify-between">
        <button onClick={() => setMonthOffset(o => o - 1)} className="p-2 text-muted-foreground">
          <ChevronLeft className="h-5 w-5" />
        </button>
        <span className="font-semibold capitalize">{formatMonth(month)}</span>
        <button onClick={() => setMonthOffset(o => o + 1)} className="p-2 text-muted-foreground">
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Balance overview */}
      <Card className="p-5 text-center">
        {incomeTotal > 0 && (
          <div className="flex items-center justify-center gap-1 text-economy mb-1">
            <DollarSign className="h-4 w-4" />
            <span className="text-sm font-medium">Receitas: {formatCurrency(incomeTotal)}</span>
          </div>
        )}
        <p className="text-sm text-muted-foreground">{isFutureMonth ? 'Total previsto' : 'Total gasto'}</p>
        <p className="text-3xl font-bold mt-1">{formatCurrency(totalSpent)}</p>
        <div className="flex items-center justify-center gap-3 mt-2 text-xs text-muted-foreground flex-wrap">
          {nonCreditTotal > 0 && <span>Gastos: {formatCurrency(nonCreditTotal)}</span>}
          {installmentsTotal > 0 && <span>Parcelas: {formatCurrency(installmentsTotal)}</span>}
          {isFutureMonth && recurringTotal > 0 && <span>Fixos: {formatCurrency(recurringTotal)}</span>}
        </div>
        {incomeTotal > 0 && (
          <p className={`text-sm font-semibold mt-2 ${balance >= 0 ? 'text-economy' : 'text-increase'}`}>
            Saldo: {formatCurrency(balance)}
          </p>
        )}
      </Card>

      {/* Incomes section */}
      {monthIncomes.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-muted-foreground">Receitas</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/add-income')} className="text-xs text-primary h-auto p-0">
              + Adicionar
            </Button>
          </div>
          <div className="space-y-2">
            {monthIncomes.map(inc => (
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
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-economy">{formatCurrency(inc.amount)}</p>
                  <button onClick={() => handleDeleteIncome(inc.id)} className="text-muted-foreground hover:text-destructive">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Card invoices */}
      {monthInvoices.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-2">Faturas de cartão</h2>
          <div className="space-y-2">
            {monthInvoices.map(inv => (
              <Card key={inv.id} className="p-3 flex items-center justify-between cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate(`/card/${inv.card_id}`)}>
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                    <CreditCard className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <p className="text-sm font-medium">{inv.cardName}</p>
                </div>
                <p className="text-sm font-semibold">{formatCurrency(inv.total_amount)}</p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Recurring bills section for future months */}
      {isFutureMonth && recurringBills.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-2">Contas fixas</h2>
          <div className="space-y-2">
            {recurringBills.map(bill => (
              <Card key={bill.id} className="p-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-muted flex items-center justify-center">
                    <Repeat className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{bill.name}</p>
                    <p className="text-xs text-muted-foreground">Dia {bill.due_day}</p>
                  </div>
                </div>
                <p className="text-sm font-semibold">{formatCurrency(bill.amount)}</p>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Categories */}
      {byCategory.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-2">Despesas por categoria</h2>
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
          </div>
        </div>
      )}

      {byCategory.length === 0 && monthInvoices.length === 0 && monthIncomes.length === 0 && !isFutureMonth && (
        <p className="text-center text-muted-foreground text-sm py-8">Nenhum lançamento registrado neste mês</p>
      )}
      {byCategory.length === 0 && monthInvoices.length === 0 && monthIncomes.length === 0 && isFutureMonth && recurringBills.length === 0 && (
        <p className="text-center text-muted-foreground text-sm py-8">Nenhum compromisso previsto para este mês</p>
      )}
    </div>
  );
}
