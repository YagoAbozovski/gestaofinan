import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { DEFAULT_CATEGORIES } from '@/types/finance';
import { PiggyBank, Users, Plus, ArrowRight } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function OnboardingPage() {
  const { user, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [step, setStep] = useState<'choice' | 'create' | 'join'>('choice');
  const [accountName, setAccountName] = useState('Minha Conta');
  const [monthlyBalance, setMonthlyBalance] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [loading, setLoading] = useState(false);

  const createAccount = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // Create account
      const { data: account, error: accError } = await supabase
        .from('shared_accounts')
        .insert({ name: accountName, monthly_balance: parseFloat(monthlyBalance) || 0 })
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

  const joinAccount = async () => {
    if (!user || !inviteCode) return;
    setLoading(true);
    try {
      const { data: account, error } = await supabase
        .from('shared_accounts')
        .select('id')
        .eq('invite_code', inviteCode.trim().toLowerCase())
        .single();
      if (error || !account) {
        toast({ title: 'Código inválido', description: 'Verifique o código de convite e tente novamente.', variant: 'destructive' });
        setLoading(false);
        return;
      }
      await supabase.from('profiles').update({ account_id: account.id }).eq('id', user.id);
      await refreshProfile();
    } catch (e: any) {
      toast({ title: 'Erro', description: e?.message, variant: 'destructive' });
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

        {step === 'choice' && (
          <div className="space-y-3">
            <Card
              className="p-4 cursor-pointer hover:border-primary transition-colors"
              onClick={() => setStep('create')}
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Plus className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm">Criar nova conta</p>
                  <p className="text-xs text-muted-foreground">Começar do zero</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </Card>
            <Card
              className="p-4 cursor-pointer hover:border-primary transition-colors"
              onClick={() => setStep('join')}
            >
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-economy-soft flex items-center justify-center">
                  <Users className="h-5 w-5 text-economy" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm">Entrar em conta existente</p>
                  <p className="text-xs text-muted-foreground">Usar código de convite</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </div>
            </Card>
          </div>
        )}

        {step === 'create' && (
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
                value={monthlyBalance}
                onChange={e => setMonthlyBalance(e.target.value)}
                className="mt-1"
              />
            </div>
            <Button onClick={createAccount} className="w-full" disabled={loading || !accountName}>
              {loading ? 'Criando...' : 'Criar conta'}
            </Button>
            <button onClick={() => setStep('choice')} className="w-full text-xs text-muted-foreground text-center">
              Voltar
            </button>
          </Card>
        )}

        {step === 'join' && (
          <Card className="p-5 space-y-4">
            <h2 className="font-semibold">Entrar em Conta</h2>
            <div>
              <Label className="text-xs text-muted-foreground">Código de convite</Label>
              <Input
                placeholder="ex: a1b2c3d4"
                value={inviteCode}
                onChange={e => setInviteCode(e.target.value)}
                className="mt-1 font-mono"
              />
              <p className="text-xs text-muted-foreground mt-1">Peça o código para quem criou a conta</p>
            </div>
            <Button onClick={joinAccount} className="w-full" disabled={loading || !inviteCode}>
              {loading ? 'Buscando...' : 'Entrar na conta'}
            </Button>
            <button onClick={() => setStep('choice')} className="w-full text-xs text-muted-foreground text-center">
              Voltar
            </button>
          </Card>
        )}
      </div>
    </div>
  );
}
