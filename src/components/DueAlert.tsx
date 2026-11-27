import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useMonthPlan } from '@/hooks/use-month-plan';
import { formatCurrency } from '@/lib/finance-utils';

/** Shows due-today / overdue payments once per day until the user reacts. */
export function DueAlert() {
  const now = new Date();
  const { payments, today } = useMonthPlan(now.getFullYear(), now.getMonth() + 1);
  const navigate = useNavigate();
  const storeKey = `due-alert-${today}`;
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(storeKey) === '1');
  const due = payments.filter(p => p.open > 0 && p.date <= today);
  if (dismissed || due.length === 0) return null;
  const close = () => { localStorage.setItem(storeKey, '1'); setDismissed(true); };
  return (
    <Dialog open onOpenChange={o => !o && close()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Contas para pagar</DialogTitle>
          <DialogDescription>Vencem hoje ou já venceram.</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          {due.map(p => (
            <div key={p.key} className="flex justify-between text-sm border rounded-lg p-3">
              <div>
                <p className="font-medium">{p.label}</p>
                <p className={`text-xs ${p.date < today ? 'text-destructive' : 'text-warning'}`}>
                  {p.date < today ? 'Vencida' : 'Vence hoje'}{p.paid > 0 && ` • pago ${formatCurrency(p.paid)}`}
                </p>
              </div>
              <p className="font-semibold">{formatCurrency(p.open)}</p>
            </div>
          ))}
        </div>
        <div className="flex gap-2">
          <Button className="flex-1" onClick={() => { close(); navigate('/payments'); }}>Ver pagamentos</Button>
          <Button variant="outline" className="flex-1" onClick={close}>Lembrar amanhã</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
