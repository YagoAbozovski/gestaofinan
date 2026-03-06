import { useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useFinance } from '@/contexts/FinanceContext';
import { formatCurrency } from '@/lib/finance-utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, Check, AlertCircle, Lock } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import React from 'react';

const PAYMENT_METHODS = [
  { value: 'pix', label: 'Pix' },
  { value: 'cash', label: 'Dinheiro' },
  { value: 'debit', label: 'Débito' },
  { value: 'credit', label: 'Cartão' },
];

class ExpenseFormErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error) {
    console.error('ExpenseForm crash caught:', error);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
          <AlertCircle className="h-10 w-10 text-destructive" />
          <p className="text-sm text-muted-foreground">Erro ao carregar formulário.</p>
          <Button variant="outline" onClick={() => this.setState({ hasError: false })}>
            Tentar novamente
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}

function AddExpenseForm() {
  const { cards, categories, addExpense, getCardAvailableLimit, loading: financeLoading } = useFinance();
  const navigate = useNavigate();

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

  const selectedCard = isCredit && cardId ? cards?.find(c => c?.id === cardId) : undefined;
  const availableLimit = selectedCard ? getCardAvailableLimit(selectedCard.id) : null;
  const isLimitExceeded = availableLimit !== null && availableLimit <= 0;

  const handlePaymentMethodChange = useCallback((value: string) => {
    setPaymentMethod(value);
    if (value !== 'credit') {
      setCardId('');
      setInstallments('1');
    }
    setValidationError('');
  }, []);

  const handleCardChange = useCallback((value: string) => {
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
    const safeCards = cards ?? [];
    if (isCredit && safeCards.length > 0 && !cardId) {
      setValidationError('Selecione um cartão de crédito.');
      return;
    }
    if (isCredit && isLimitExceeded) {
      setValidationError('Limite do cartão esgotado. Escolha outro cartão.');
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
        installments: isCredit ? numInstallments : undefined,
      });
      setSaved(true);
      setTimeout(() => navigate('/dashboard'), 800);
    } catch (err: any) {
      console.error('Expense save error:', err);
      setValidationError(err?.message || 'Erro ao salvar gasto. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [description, amount, categoryId, isCredit, cards, cardId, isLimitExceeded, date, paymentMethod, numInstallments, addExpense, navigate]);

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

  const safeCards = cards ?? [];
  const safeCategories = categories ?? [];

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

        {/* Card selector */}
        {isCredit && safeCards.length > 0 && (
          <div>
            <Label className="text-xs text-muted-foreground">Cartão</Label>
            <Select value={cardId} onValueChange={handleCardChange}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Selecione o cartão" />
              </SelectTrigger>
              <SelectContent>
                {safeCards.map(c => c?.id ? (
                  <SelectItem key={c.id} value={c.id}>{c.name ?? 'Cartão'}</SelectItem>
                ) : null)}
              </SelectContent>
            </Select>
            {selectedCard && availableLimit !== null && (
              <p className={`text-xs mt-1 ${isLimitExceeded ? 'text-destructive' : 'text-muted-foreground'}`}>
                {isLimitExceeded ? (
                  <span className="flex items-center gap-1"><Lock className="h-3 w-3" /> Limite esgotado</span>
                ) : (
                  `Disponível: ${formatCurrency(availableLimit)}`
                )}
              </p>
            )}
          </div>
        )}

        {isCredit && safeCards.length === 0 && (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Nenhum cartão cadastrado.{' '}
              <Link to="/settings" className="underline font-medium text-primary">Cadastre um cartão</Link> primeiro.
            </AlertDescription>
          </Alert>
        )}

        {/* Parcelas */}
        {isCredit && !isLimitExceeded && (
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
          {safeCategories.length === 0 ? (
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
              {safeCategories.map(cat => cat?.id ? (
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
              ) : null)}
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
          disabled={loading || safeCategories.length === 0 || isLimitExceeded}
        >
          {loading ? 'Salvando...' : 'Registrar gasto'}
        </Button>
      </div>
    </div>
  );
}

export default function AddExpensePage() {
  return (
    <ExpenseFormErrorBoundary>
      <AddExpenseForm />
    </ExpenseFormErrorBoundary>
  );
}
