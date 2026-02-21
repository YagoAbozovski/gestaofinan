import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { DEFAULT_CATEGORIES } from '@/types/finance';
import { PiggyBank } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function OnboardingPage() {
  const { user, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [accountName, setAccountName] = useState('Minha Conta');
  const [monthlyIncome, setMonthlyIncome] = useState('');
  const [loading, setLoading] = useState(false);

  const createAccount = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data: account, error: accError } = await supabase
        .from('accounts')
        .insert({
          user_id: user.id,
          name: accountName,
          monthly_income: parseFloat(monthlyIncome) || null,
        })
        .select()
        .single();
      if (accError || !account) throw accError;

      // Link profile to account
      const { error: profError } = await supabase
        .from('profiles')
        .update({ account_id: account.id })
        .eq('id', user.id);
      if (profError) throw profError;

      // Seed default categories
      const cats = DEFAULT_CATEGORIES.map(c => ({
        account_id: account.id,
        name: c.name,
        icon: c.icon,
        color: c.color,
      }));
      await supabase.from('categories').insert(cats);

      await refreshProfile();
    } catch (e: any) {
      toast({ title: 'Erro', description: e?.message || 'Erro ao criar conta', variant: 'destructive' });
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <div className="h-16 w-16 rounded-2xl bg-primary flex items-center justify-center mx-auto mb-3">
            <PiggyBank className="h-8 w-8 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold">Bem-vindo!</h1>
          <p className="text-sm text-muted-foreground mt-1">Configure sua conta para começar</p>
        </div>

        <Card className="p-5 space-y-4">
          <h2 className="font-semibold">Nova Conta</h2>
          <div>
            <Label className="text-xs text-muted-foreground">Nome da conta</Label>
            <Input value={accountName} onChange={e => setAccountName(e.target.value)} className="mt-1" />
          </div>
          <div>
            <Label className="text-xs text-muted-foreground">Renda mensal (R$)</Label>
            <Input
              type="number"
              inputMode="decimal"
              placeholder="0,00"
              value={monthlyIncome}
              onChange={e => setMonthlyIncome(e.target.value)}
              className="mt-1"
            />
          </div>
          <Button onClick={createAccount} className="w-full" disabled={loading || !accountName}>
            {loading ? 'Criando...' : 'Criar conta'}
          </Button>
        </Card>
      </div>
    </div>
  );
}
