import { useState } from 'react';
import { useFinance } from '@/contexts/FinanceContext';
import { formatCurrency, getCurrentMonth } from '@/lib/finance-utils';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CreditCard, FileText, Check, AlertCircle, ArrowLeft } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

type PaymentStatus = 'pending' | 'paid' | 'partial';

interface PaymentItem {
  id: string;
  label: string;
  amount: number;
  dueDay: number;
  type: 'invoice' | 'bill';
  status: PaymentStatus;
  amountPaid: number;
  sourceId: string; // invoice id or bill id
}

export default function PaymentsPage() {
  const { invoices, cards, recurringBills, markBillPaid, unmarkBillPaid } = useFinance();
  const navigate = useNavigate();
  const now = new Date();
  const currentMonthNum = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const currentMonth = getCurrentMonth();

  const [partialDialogOpen, setPartialDialogOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<PaymentItem | null>(null);
  const [partialAmount, setPartialAmount] = useState('');
  const [saving, setSaving] = useState(false);

  // Build payment items from invoices
  const invoicePayments: PaymentItem[] = invoices
    .filter(inv => inv.month === currentMonthNum && inv.year === currentYear && inv.total_amount > 0)
    .map(inv => {
      const card = cards.find(c => c.id === inv.card_id);
      const status: PaymentStatus = inv.status === 'paid' ? 'paid' : inv.amount_paid > 0 ? 'partial' : 'pending';
      return {
        id: `inv-${inv.id}`,
        label: card?.name ?? 'Cartão',
        amount: inv.total_amount,
        dueDay: card?.due_day ?? 1,
        type: 'invoice' as const,
        status,
        amountPaid: inv.amount_paid,
        sourceId: inv.id,
      };
    });

  // Build payment items from recurring bills
  const billPayments: PaymentItem[] = recurringBills.map(bill => {
    const isPaid = bill.paidMonths.includes(currentMonth);
    return {
      id: `bill-${bill.id}`,
      label: bill.name,
      amount: bill.amount,
      dueDay: bill.due_day,
      type: 'bill' as const,
      status: isPaid ? 'paid' : 'pending',
      amountPaid: isPaid ? bill.amount : 0,
      sourceId: bill.id,
    };
  });

  const allPayments = [...invoicePayments, ...billPayments].sort((a, b) => a.dueDay - b.dueDay);

  // Group by due day
  const grouped: Record<number, PaymentItem[]> = {};
  allPayments.forEach(p => {
    if (!grouped[p.dueDay]) grouped[p.dueDay] = [];
    grouped[p.dueDay].push(p);
  });

  const totalPending = allPayments
    .filter(p => p.status !== 'paid')
    .reduce((s, p) => s + (p.amount - p.amountPaid), 0);

  const handleMarkPaid = async (payment: PaymentItem) => {
    setSaving(true);
    try {
      if (payment.type === 'bill') {
        await markBillPaid(payment.sourceId, currentMonth);
        toast.success('Conta marcada como paga');
      } else {
        // For invoices, update status via context
        const { supabase } = await import('@/integrations/supabase/client');
        await supabase.from('invoices').update({ status: 'paid', amount_paid: payment.amount }).eq('id', payment.sourceId);
        toast.success('Fatura marcada como paga');
        // Trigger refresh
        const { useFinance: _ } = await import('@/contexts/FinanceContext');
      }
      window.location.reload();
    } catch {
      toast.error('Erro ao marcar pagamento');
    } finally {
      setSaving(false);
    }
  };

  const handlePartialPaid = (payment: PaymentItem) => {
    setSelectedPayment(payment);
    setPartialAmount('');
    setPartialDialogOpen(true);
  };

  const handleConfirmPartial = async () => {
    if (!selectedPayment) return;
    const val = parseFloat(partialAmount.replace(',', '.'));
    if (isNaN(val) || val <= 0 || val >= selectedPayment.amount) {
      toast.error('Informe um valor válido menor que o total');
      return;
    }

    setSaving(true);
    try {
      if (selectedPayment.type === 'invoice') {
        const { supabase } = await import('@/integrations/supabase/client');
        await supabase.from('invoices').update({ status: 'partial', amount_paid: val }).eq('id', selectedPayment.sourceId);
        toast.success('Pagamento parcial registrado');
      } else {
        // For bills, mark as paid (simplification - bills don't have partial in schema)
        await markBillPaid(selectedPayment.sourceId, currentMonth);
        toast.success('Pagamento registrado');
      }
      setPartialDialogOpen(false);
      window.location.reload();
    } catch {
      toast.error('Erro ao registrar pagamento parcial');
    } finally {
      setSaving(false);
    }
  };

  const handleUnmark = async (payment: PaymentItem) => {
    setSaving(true);
    try {
      if (payment.type === 'bill') {
        await unmarkBillPaid(payment.sourceId, currentMonth);
        toast.success('Pagamento revertido');
      } else {
        const { supabase } = await import('@/integrations/supabase/client');
        await supabase.from('invoices').update({ status: 'open', amount_paid: 0 }).eq('id', payment.sourceId);
        toast.success('Pagamento revertido');
      }
      window.location.reload();
    } catch {
      toast.error('Erro ao reverter pagamento');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/dashboard')} className="text-muted-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-bold">Pagamentos</h1>
      </div>

      {/* Summary */}
      <Card className="p-5 bg-primary text-primary-foreground text-center">
        <p className="text-sm opacity-80">Total pendente</p>
        <p className="text-3xl font-bold mt-1">{formatCurrency(totalPending)}</p>
        <p className="text-xs opacity-60 mt-1">{allPayments.filter(p => p.status !== 'paid').length} pagamentos pendentes</p>
      </Card>

      {/* Grouped by due day */}
      {Object.keys(grouped).length === 0 && (
        <p className="text-center text-muted-foreground text-sm py-8">Nenhum pagamento para este mês</p>
      )}

      {Object.entries(grouped)
        .sort(([a], [b]) => Number(a) - Number(b))
        .map(([day, payments]) => {
          const dayNum = Number(day);
          const isToday = dayNum === now.getDate();
          const isPast = dayNum < now.getDate();

          return (
            <div key={day}>
              <h2 className="text-xs font-semibold text-muted-foreground mb-2">
                {isToday ? '📌 HOJE' : isPast ? `Dia ${day} (vencido)` : `Dia ${day}`}
              </h2>
              <div className="space-y-2">
                {payments.map(payment => (
                  <Card key={payment.id} className={`p-4 ${payment.status === 'paid' ? 'opacity-60' : ''}`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-3">
                        <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                          payment.type === 'invoice' ? 'bg-accent' : 'bg-secondary'
                        }`}>
                          {payment.type === 'invoice'
                            ? <CreditCard className="h-4 w-4 text-accent-foreground" />
                            : <FileText className="h-4 w-4 text-secondary-foreground" />
                          }
                        </div>
                        <div>
                          <p className="text-sm font-medium">{payment.label}</p>
                          <p className="text-xs text-muted-foreground">
                            {payment.status === 'paid' && '✅ Pago'}
                            {payment.status === 'partial' && `⚠️ Parcial: ${formatCurrency(payment.amountPaid)} de ${formatCurrency(payment.amount)}`}
                            {payment.status === 'pending' && `Vence dia ${payment.dueDay}`}
                          </p>
                        </div>
                      </div>
                      <p className={`text-sm font-bold ${payment.status === 'paid' ? 'line-through text-muted-foreground' : ''}`}>
                        {formatCurrency(payment.status === 'partial' ? payment.amount - payment.amountPaid : payment.amount)}
                      </p>
                    </div>

                    {payment.status !== 'paid' && (
                      <div className="flex gap-2 mt-2">
                        <Button
                          size="sm"
                          variant="default"
                          className="flex-1 h-8 text-xs"
                          onClick={() => handleMarkPaid(payment)}
                          disabled={saving}
                        >
                          <Check className="h-3 w-3 mr-1" /> Pago
                        </Button>
                        {payment.type === 'invoice' && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1 h-8 text-xs"
                            onClick={() => handlePartialPaid(payment)}
                            disabled={saving}
                          >
                            <AlertCircle className="h-3 w-3 mr-1" /> Pago parcial
                          </Button>
                        )}
                      </div>
                    )}

                    {payment.status === 'paid' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="w-full h-7 text-xs text-muted-foreground mt-1"
                        onClick={() => handleUnmark(payment)}
                        disabled={saving}
                      >
                        Desfazer pagamento
                      </Button>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          );
        })}

      {/* Partial payment dialog */}
      <Dialog open={partialDialogOpen} onOpenChange={setPartialDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pagamento parcial</DialogTitle>
          </DialogHeader>
          {selectedPayment && (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Fatura: <strong>{formatCurrency(selectedPayment.amount)}</strong>
              </p>
              <div>
                <label className="text-sm font-medium mb-1 block">Valor pago</label>
                <Input
                  type="text"
                  inputMode="decimal"
                  placeholder="0,00"
                  value={partialAmount}
                  onChange={e => setPartialAmount(e.target.value)}
                />
              </div>
              {partialAmount && !isNaN(parseFloat(partialAmount.replace(',', '.'))) && (
                <p className="text-xs text-muted-foreground">
                  Restante: {formatCurrency(selectedPayment.amount - parseFloat(partialAmount.replace(',', '.')))}
                </p>
              )}
              <Button onClick={handleConfirmPartial} disabled={saving} className="w-full">
                {saving ? 'Salvando...' : 'Confirmar pagamento parcial'}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
