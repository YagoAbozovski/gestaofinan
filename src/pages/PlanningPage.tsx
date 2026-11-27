import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowDownCircle, ArrowUpCircle, Check } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useFinance } from '@/contexts/FinanceContext';
import { useMonthPlan } from '@/hooks/use-month-plan';
import { formatCurrency } from '@/lib/finance-utils';
import type { IncomeOccurrence } from '@/lib/planning';

const FILTERS = [
  { key: 'today', label: 'Hoje' },
  { key: 'week', label: '7 dias' },
  { key: 'month', label: 'Este mês' },
  { key: 'next', label: 'Próximo mês' },
] as const;

const fmtDay = (d: string) => format(parseISO(d), "dd 'de' MMM", { locale: ptBR });
const STATUS_LABEL: Record<string, string> = { pending: 'Pendente', partial: 'Parcial', paid: 'Pago', overdue: 'Vencido' };
const STATUS_CLASS: Record<string, string> = { pending: 'text-muted-foreground', partial: 'text-warning', paid: 'text-economy', overdue: 'text-destructive' };

export default function PlanningPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const filter = (params.get('f') ?? 'month') as typeof FILTERS[number]['key'];
  const now = new Date();
  const next = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const target = filter === 'next' ? next : now;
  const { incomes, payments, plan, today } = useMonthPlan(target.getFullYear(), target.getMonth() + 1);
  const { incomeSources, confirmSourceReceived, setIncomeStatus } = useFinance();

  const weekEnd = format(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7), 'yyyy-MM-dd');
  const inRange = (d: string) => filter === 'today' ? d === today : filter === 'week' ? d >= today && d <= weekEnd : true;
  const shownIncomes = incomes.filter(i => inRange(i.date));
  const shownPayments = payments.filter(p => inRange(p.date) || (filter !== 'next' && p.status === 'overdue'));

  const confirm = async (i: IncomeOccurrence) => {
    try {
      if (i.incomeId) await setIncomeStatus(i.incomeId, 'received');
      else {
        const src = incomeSources.find(s => s.id === i.sourceId);
        if (src) await confirmSourceReceived(src, i.date, i.amount);
      }
      toast.success('Recebimento confirmado');
    } catch (e: any) { toast.error(e?.message || 'Erro ao confirmar'); }
  };
  const undo = async (i: IncomeOccurrence) => {
    try { if (i.incomeId) await setIncomeStatus(i.incomeId, 'expected'); toast.success('Voltou para previsto'); }
    catch (e: any) { toast.error(e?.message || 'Erro'); }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/dashboard')} className="text-muted-foreground" aria-label="Voltar"><ArrowLeft className="h-5 w-5" /></button>
        <h1 className="text-lg font-bold">Planejamento</h1>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map(f => (
          <button key={f.key} onClick={() => setParams({ f: f.key })}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap ${filter === f.key ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'}`}>
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Card className="p-4"><p className="text-xs text-muted-foreground">Saldo real</p><p className="text-lg font-bold">{formatCurrency(plan.realBalance)}</p></Card>
        <Card className="p-4"><p className="text-xs text-muted-foreground">Saldo projetado</p><p className={`text-lg font-bold ${plan.projectedBalance < 0 ? 'text-destructive' : 'text-primary'}`}>{formatCurrency(plan.projectedBalance)}</p></Card>
        <Card className="p-4"><p className="text-xs text-muted-foreground">Recebido</p><p className="font-bold text-economy">{formatCurrency(plan.incomeReceived)}</p><p className="text-xs text-muted-foreground">Previsto: {formatCurrency(plan.incomeExpected)}</p></Card>
        <Card className="p-4"><p className="text-xs text-muted-foreground">Pago</p><p className="font-bold">{formatCurrency(plan.paymentsPaid)}</p><p className="text-xs text-muted-foreground">Em aberto: {formatCurrency(plan.paymentsOpen)}</p></Card>
      </div>

      <section>
        <h2 className="text-sm font-semibold text-muted-foreground mb-2">Entradas</h2>
        {shownIncomes.length === 0 && <p className="text-xs text-muted-foreground">Nenhuma entrada no período.</p>}
        <div className="space-y-2">
          {shownIncomes.map(i => (
            <Card key={i.key} className="p-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <ArrowDownCircle className="h-5 w-5 text-economy shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{i.label}</p>
                  <p className="text-xs text-muted-foreground">{fmtDay(i.date)} • {i.status === 'received' ? 'Recebida' : 'Prevista'}</p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className={`text-sm font-semibold ${i.status === 'received' ? 'text-economy' : 'text-muted-foreground'}`}>{formatCurrency(i.amount)}</p>
                {i.status === 'expected'
                  ? <Button size="sm" variant="outline" className="h-7 text-xs mt-1" onClick={() => confirm(i)}><Check className="h-3 w-3 mr-1" />Recebi</Button>
                  : <button className="text-[11px] text-muted-foreground underline" onClick={() => undo(i)}>Desfazer</button>}
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-sm font-semibold text-muted-foreground mb-2">Pagamentos</h2>
        {shownPayments.length === 0 && <p className="text-xs text-muted-foreground">Nenhum pagamento no período.</p>}
        <div className="space-y-2">
          {shownPayments.map(p => (
            <Card key={p.key} className="p-3 flex items-center justify-between cursor-pointer" onClick={() => navigate('/payments')}>
              <div className="flex items-center gap-3">
                <ArrowUpCircle className="h-5 w-5 text-increase" />
                <div>
                  <p className="text-sm font-medium">{p.label}</p>
                  <p className="text-xs"><span className="text-muted-foreground">{fmtDay(p.date)} • </span><span className={STATUS_CLASS[p.status]}>{STATUS_LABEL[p.status]}</span></p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold">{formatCurrency(p.open)}</p>
                {p.paid > 0 && p.open > 0 && <p className="text-[11px] text-muted-foreground">de {formatCurrency(p.amount)}</p>}
              </div>
            </Card>
          ))}
        </div>
      </section>

      {filter !== 'today' && filter !== 'week' && (
        <section>
          <h2 className="text-sm font-semibold text-muted-foreground mb-2">Linha do tempo do mês</h2>
          <Card className="divide-y">
            {plan.timeline.length === 0 && <p className="p-3 text-xs text-muted-foreground">Sem movimentações.</p>}
            {plan.timeline.map(day => (
              <div key={day.date} className="p-3">
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span>{fmtDay(day.date)}</span>
                  <span className={day.balance < 0 ? 'text-destructive' : 'text-primary'}>Saldo: {formatCurrency(day.balance)}</span>
                </div>
                {day.events.map((ev, idx) => (
                  <div key={idx} className="flex justify-between text-xs">
                    <span className={ev.realized ? '' : 'text-muted-foreground italic'}>{ev.label}{!ev.realized && ' (previsto)'}</span>
                    <span className={ev.value >= 0 ? 'text-economy' : 'text-increase'}>{ev.value >= 0 ? '+' : ''}{formatCurrency(ev.value)}</span>
                  </div>
                ))}
              </div>
            ))}
          </Card>
        </section>
      )}
    </div>
  );
}
