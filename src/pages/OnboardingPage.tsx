import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';

import { PiggyBank } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function OnboardingPage() {
  const { user, refreshProfile } = useAuth();
  const { toast } = useToast();
  const [accountName, setAccountName] = useState('Minha Conta');
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  // Check if account already exists to prevent false onboarding
  useEffect(() => {
    if (!user) { setChecking(false); return; }
    const check = async () => {
      try {
        const { data } = await supabase
          .from('accounts')
          .select('id')
          .eq('user_id', user.id)
          .maybeSingle();
        if (data) {
          // Account exists — update profile and redirect
          await supabase.from('profiles').update({ account_id: data.id }).eq('id', user.id);
          await refreshProfile();
          return; // profile refresh will route to Dashboard
        }
      } catch (e) {
        console.error('Account check error:', e);
      }
      setChecking(false);
    };
    check();
  }, [user, refreshProfile]);

  const createAccount = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // Double-check: account may have been created in another tab
      const { data: existing } = await supabase
        .from('accounts')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();
      if (existing) {
        await supabase.from('profiles').update({ account_id: existing.id }).eq('id', user.id);
        await refreshProfile();
        setLoading(false);
        return;
      }

      const { data: account, error: accError } = await supabase
        .from('accounts')
        .insert({ user_id: user.id, name: accountName })
        .select()
        .single();
      if (accError || !account) throw accError;

      const { error: profError } = await supabase
        .from('profiles')
        .update({ account_id: account.id })
        .eq('id', user.id);
      if (profError) throw profError;

      await refreshProfile();
    } catch (e: any) {
      toast({ title: 'Erro', description: e?.message || 'Erro ao criar conta', variant: 'destructive' });
    }
    setLoading(false);
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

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
          <Button onClick={createAccount} className="w-full" disabled={loading || !accountName}>
            {loading ? 'Criando...' : 'Criar conta'}
          </Button>
        </Card>
      </div>
    </div>
  );
}
