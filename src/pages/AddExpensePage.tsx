import { useState, useCallback, memo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useFinance } from '@/contexts/FinanceContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Check, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

const PAYMENT_METHODS = [
  { value: 'pix', label: 'Pix' },
  { value: 'cash', label: 'Dinheiro' },
  { value: 'debit', label: 'Débito' },
  { value: 'credit', label: 'Cartão' },
];

export default function AddExpensePage() {
  const { cards, categories, addExpense } = useFinance();
  const navigate = useNavigate();

  // All form state is fully local — changes here never trigger auth/navigation
  const [date, setDate] = useState(() => format(new Date(), 'yyyy-MM-dd'));
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('pix');
  const [cardId, setCardId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [installments, setInstallments] = useState('1');
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);
  const [validationError, setValidationError] = useState('');

  const isCredit = paymentMethod === 'credit';
  const numInstallments = parseInt(installments) || 1;

  const handlePaymentMethodChange = useCallback((value: string) => {
    setPaymentMethod(value);
    // Reset card when switching away from credit
    if (value !== 'credit') {
      setCardId('');
      setInstallments('1');
    }
    setValidationError('');
  }, []);

  const handleCardChange = useCallback((value: string) => {
    // Only update cardId — no side effects, no navigation
    setCardId(value);
    setValidationError('');
  }, []);

  const handleCategoryChange = useCallback((id: string) => {
    setCategoryId(id);
    setValidationError('');
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!description || !amount) {
      setValidationError('Preencha a descrição e o valor.');
      return;
    }
    if (!categoryId) {
      setValidationError('Selecione uma categoria.');
      return;
    }
    if (isCredit && cards.length > 0 && !cardId) {
      setValidationError('Selecione um cartão de crédito.');
      return;
    }
    setValidationError('');
    setLoading(true);
    try {
      await addExpense({
        date,
        description,
        amount: parseFloat(amount),
        payment_method: paymentMethod,
        card_id: isCredit ? cardId : undefined,
        category_id: categoryId,
        installments: isCredit && numInstallments > 1 ? numInstallments : undefined,
      });
      setSaved(true);
      setTimeout(() => navigate('/'), 800);
    } catch (err: any) {
      setValidationError(err?.message || 'Erro ao salvar gasto. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [description, amount, categoryId, isCredit, cards.length, cardId, date, paymentMethod, numInstallments, addExpense, navigate]);

  if (saved) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] animate-fade-in">
        <div className="h-16 w-16 rounded-full bg-economy flex items-center justify-center mb-4">
          <Check className="h-8 w-8 text-economy-foreground" />
        </div>
        <p className="text-lg font-semibold">Gasto registrado!</p>
        {numInstallments > 1 && (
          <p className="text-sm text-muted-foreground mt-1">{numInstallments} parcelas geradas automaticamente</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-muted-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-bold">Cadastrar Gasto</h1>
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
                type="button"
                key={m.value}
                onClick={() => handlePaymentMethodChange(m.value)}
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

        {/* Card selector — completely independent from date */}
        {isCredit && cards.length > 0 && (
          <div>
            <Label className="text-xs text-muted-foreground">Cartão</Label>
            <Select value={cardId} onValueChange={handleCardChange}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Selecione o cartão" />
              </SelectTrigger>
              <SelectContent>
                {cards.map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Parcelas */}
        {isCredit && (
          <div>
            <Label className="text-xs text-muted-foreground">Parcelas</Label>
            <Select value={installments} onValueChange={setInstallments}>
              <SelectTrigger className="mt-1"><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {Array.from({ length: 24 }, (_, i) => i + 1).map(n => (
                  <SelectItem key={n} value={String(n)}>
                    {n === 1 ? 'À vista' : `${n}x`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {numInstallments > 1 && amount && (
              <p className="text-xs text-muted-foreground mt-1">
                {numInstallments}x de R$ {(parseFloat(amount) / numInstallments).toFixed(2).replace('.', ',')}
              </p>
            )}
          </div>
        )}

        {/* Category */}
        <div>
          <Label className="text-xs text-muted-foreground">Categoria</Label>
          {categories.length === 0 ? (
            <Alert className="mt-2">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Nenhuma categoria cadastrada.{' '}
                <Link to="/settings" className="underline font-medium text-primary">
                  Crie uma categoria
                </Link>{' '}
                antes de registrar um gasto.
              </AlertDescription>
            </Alert>
          ) : (
            <div className="grid grid-cols-4 gap-2 mt-1">
              {categories.map(cat => (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => handleCategoryChange(cat.id)}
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
          )}
        </div>

        {validationError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{validationError}</AlertDescription>
          </Alert>
        )}

        <Button
          type="button"
          onClick={handleSubmit}
          className="w-full h-12 text-base font-semibold"
          disabled={loading || categories.length === 0}
        >
          {loading ? 'Salvando...' : 'Registrar gasto'}
        </Button>
      </div>
    </div>
  );
}
