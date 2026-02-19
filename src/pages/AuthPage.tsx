import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { PiggyBank, Eye, EyeOff } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function AuthPage() {
  const { signIn, signUp } = useAuth();
  const { toast } = useToast();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email || !password || (mode === 'signup' && !name)) return;
    setLoading(true);
    let error: Error | null = null;
    if (mode === 'signup') {
      ({ error } = await signUp(email, password, name));
    } else {
      ({ error } = await signIn(email, password));
    }
    setLoading(false);
    if (error) {
      toast({
        title: 'Erro',
        description: error.message === 'Invalid login credentials'
          ? 'Email ou senha incorretos'
          : error.message,
        variant: 'destructive',
      });
    } else if (mode === 'signup') {
      toast({
        title: 'Conta criada!',
        description: 'Verifique seu e-mail para confirmar o cadastro.',
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4 py-8">
      <div className="w-full max-w-sm space-y-6">
        {/* Logo */}
        <div className="text-center">
          <div className="h-16 w-16 rounded-2xl bg-primary flex items-center justify-center mx-auto mb-3">
            <PiggyBank className="h-8 w-8 text-primary-foreground" />
          </div>
          <h1 className="text-2xl font-bold">FinançaFácil</h1>
          <p className="text-sm text-muted-foreground mt-1">Controle seus gastos com simplicidade</p>
        </div>

        <Card className="p-5 space-y-4">
          {/* Tab */}
          <div className="flex rounded-lg bg-muted p-1">
            <button
              className={`flex-1 py-1.5 rounded-md text-sm font-medium transition-all ${mode === 'login' ? 'bg-card shadow text-foreground' : 'text-muted-foreground'}`}
              onClick={() => setMode('login')}
            >
              Entrar
            </button>
            <button
              className={`flex-1 py-1.5 rounded-md text-sm font-medium transition-all ${mode === 'signup' ? 'bg-card shadow text-foreground' : 'text-muted-foreground'}`}
              onClick={() => setMode('signup')}
            >
              Criar conta
            </button>
          </div>

          {mode === 'signup' && (
            <div>
              <Label className="text-xs text-muted-foreground">Seu nome</Label>
              <Input
                placeholder="João Silva"
                value={name}
                onChange={e => setName(e.target.value)}
                className="mt-1"
              />
            </div>
          )}

          <div>
            <Label className="text-xs text-muted-foreground">E-mail</Label>
            <Input
              type="email"
              placeholder="seu@email.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="mt-1"
            />
          </div>

          <div>
            <Label className="text-xs text-muted-foreground">Senha</Label>
            <div className="relative mt-1">
              <Input
                type={showPass ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSubmit()}
              />
              <button
                type="button"
                onClick={() => setShowPass(s => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              >
                {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <Button
            onClick={handleSubmit}
            className="w-full"
            disabled={loading || !email || !password || (mode === 'signup' && !name)}
          >
            {loading ? 'Aguarde...' : mode === 'login' ? 'Entrar' : 'Criar conta'}
          </Button>
        </Card>
      </div>
    </div>
  );
}
