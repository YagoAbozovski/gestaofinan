import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFinance } from '@/contexts/FinanceContext';
import { formatCurrency } from '@/lib/finance-utils';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, PiggyBank, AlertTriangle } from 'lucide-react';

export default function CaixinhaPage() {
  const { caixinhaDeposits, addCaixinhaDeposit, getCaixinhaSaldo } = useFinance();
  const navigate = useNavigate();
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const { total, deposited, yields } = getCaixinhaSaldo();

  const deposits = caixinhaDeposits
    .filter(d => d.type === 'deposit')
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleDeposit = async () => {
    if (!amount || parseFloat(amount) <= 0) return;
    setLoading(true);
    await addCaixinhaDeposit(parseFloat(amount));
    setAmount('');
    setLoading(false);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/dashboard')} className="text-muted-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-bold">Caixinha de Economia</h1>
      </div>

      {/* Simulation Warning */}
      <div className="flex items-center gap-2 bg-warning-soft rounded-lg px-3 py-2">
        <AlertTriangle className="h-4 w-4 text-warning flex-shrink-0" />
        <p className="text-xs text-warning">Simulação com rendimento fictício de 1% ao mês. Não é investimento real.</p>
      </div>

      {/* Saldo */}
      <Card className="p-5 bg-primary text-primary-foreground text-center">
        <PiggyBank className="h-8 w-8 mx-auto mb-2 opacity-80" />
        <p className="text-sm opacity-80">Saldo atual (simulado)</p>
        <p className="text-3xl font-bold mt-1">{formatCurrency(total)}</p>
        <div className="flex justify-center gap-6 mt-3 text-sm opacity-80">
          <div>
            <p className="text-xs">Depositado</p>
            <p className="font-semibold">{formatCurrency(deposited)}</p>
          </div>
          <div>
            <p className="text-xs">Rendimento</p>
            <p className="font-semibold">{formatCurrency(yields)}</p>
          </div>
        </div>
      </Card>

      {/* Deposit */}
      <Card className="p-4">
        <p className="text-sm font-semibold mb-3">Depositar na caixinha</p>
        <div className="flex gap-2">
          <Input
            type="number"
            inputMode="decimal"
            placeholder="Valor (R$)"
            value={amount}
            onChange={e => setAmount(e.target.value)}
          />
          <Button onClick={handleDeposit} disabled={!amount || loading}>
            {loading ? '...' : 'Depositar'}
          </Button>
        </div>
      </Card>

      {/* History */}
      {deposits.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground mb-2">Histórico de depósitos</h2>
          <div className="space-y-2">
            {deposits.map(dep => (
              <Card key={dep.id} className="p-3 flex items-center justify-between">
                <p className="text-xs text-muted-foreground">
                  {new Date(dep.date).toLocaleDateString('pt-BR')}
                </p>
                <p className="text-sm font-semibold text-economy">+{formatCurrency(dep.amount)}</p>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
