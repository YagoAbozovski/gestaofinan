import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFinance } from '@/contexts/FinanceContext';
import { PAYMENT_METHODS } from '@/types/finance';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Check } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import type { PaymentMethod } from '@/types/finance';

export default function AddExpensePage() {
  const { data, addExpense } = useFinance();
  const navigate = useNavigate();
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [cardId, setCardId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [saved, setSaved] = useState(false);

  const handleSubmit = () => {
    if (!description || !amount || !categoryId) return;
    addExpense({
      date,
      description,
      amount: parseFloat(amount),
      paymentMethod,
      cardId: paymentMethod === 'credit' ? cardId : undefined,
      categoryId,
    });
    setSaved(true);
    setTimeout(() => navigate('/'), 800);
  };

  if (saved) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
        <div className="h-16 w-16 rounded-full bg-economy flex items-center justify-center mb-4">
          <Check className="h-8 w-8 text-economy-foreground" />
        </div>
        <p className="text-lg font-semibold">Gasto registrado!</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-muted-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-bold">Novo Gasto</h1>
      </div>

      <div className="space-y-4">
        <div>
          <Label className="text-xs text-muted-foreground">Valor (R$)</Label>
          <Input
            type="number"
            inputMode="decimal"
            placeholder="0,00"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            className="text-2xl font-bold h-14 mt-1"
          />
        </div>

        <div>
          <Label className="text-xs text-muted-foreground">Descrição</Label>
          <Input
            placeholder="Ex: Supermercado"
            value={description}
            onChange={e => setDescription(e.target.value)}
            className="mt-1"
          />
        </div>

        <div>
          <Label className="text-xs text-muted-foreground">Data</Label>
          <Input type="date" value={date} onChange={e => setDate(e.target.value)} className="mt-1" />
        </div>

        {/* Payment Method */}
        <div>
          <Label className="text-xs text-muted-foreground">Forma de pagamento</Label>
          <div className="grid grid-cols-4 gap-2 mt-1">
            {PAYMENT_METHODS.map(m => (
              <button
                key={m.value}
                onClick={() => setPaymentMethod(m.value)}
                className={cn(
                  "p-2 rounded-lg border text-xs font-medium text-center transition-all",
                  paymentMethod === m.value
                    ? "border-primary bg-accent text-accent-foreground"
                    : "border-border text-muted-foreground"
                )}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {paymentMethod === 'credit' && data.cards.length > 0 && (
          <div>
            <Label className="text-xs text-muted-foreground">Cartão</Label>
            <Select value={cardId} onValueChange={setCardId}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Selecione o cartão" /></SelectTrigger>
              <SelectContent>
                {data.cards.map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Category */}
        <div>
          <Label className="text-xs text-muted-foreground">Categoria</Label>
          <div className="grid grid-cols-4 gap-2 mt-1">
            {data.categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setCategoryId(cat.id)}
                className={cn(
                  "p-2 rounded-lg border text-xs font-medium text-center transition-all",
                  categoryId === cat.id
                    ? "border-primary bg-accent text-accent-foreground"
                    : "border-border text-muted-foreground"
                )}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        <Button onClick={handleSubmit} className="w-full h-12 text-base font-semibold" disabled={!description || !amount || !categoryId}>
          Registrar gasto
        </Button>
      </div>
    </div>
  );
}
