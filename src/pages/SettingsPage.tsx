import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFinance } from '@/contexts/FinanceContext';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, CreditCard, Tag, FileText, Plus, Trash2, Copy, Check, LogOut } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';

export default function SettingsPage() {
  const { account, updateMonthlyBalance } = useFinance();
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'general' | 'cards' | 'categories' | 'bills'>('general');

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/')} className="text-muted-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-bold">Configurações</h1>
        <button onClick={signOut} className="ml-auto text-muted-foreground hover:text-destructive">
          <LogOut className="h-5 w-5" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { key: 'general', label: 'Geral' },
          { key: 'cards', label: 'Cartões' },
          { key: 'categories', label: 'Categorias' },
          { key: 'bills', label: 'Contas' },
        ].map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap ${
              tab === t.key ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'general' && <GeneralTab />}
      {tab === 'cards' && <CardsTab />}
      {tab === 'categories' && <CategoriesTab />}
      {tab === 'bills' && <BillsTab />}
    </div>
  );
}

function GeneralTab() {
  const { account, updateMonthlyBalance } = useFinance();
  const { profile } = useAuth();
  const { toast } = useToast();
  const [balance, setBalance] = useState(String(account?.monthly_balance ?? ''));
  const [copied, setCopied] = useState(false);

  const copyInviteCode = () => {
    if (account?.invite_code) {
      navigator.clipboard.writeText(account.invite_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({ title: 'Código copiado!', description: 'Compartilhe com seu parceiro para dar acesso à conta.' });
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <Label className="text-xs text-muted-foreground">Nome</Label>
        <p className="mt-1 text-sm font-medium">{profile?.name}</p>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">E-mail</Label>
        <p className="mt-1 text-sm text-muted-foreground">{profile?.email}</p>
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Renda mensal da conta (R$)</Label>
        <Input
          type="number"
          value={balance}
          onChange={e => setBalance(e.target.value)}
          onBlur={() => updateMonthlyBalance(parseFloat(balance) || 0)}
          className="mt-1"
        />
      </div>
      {account?.invite_code && (
        <div>
          <Label className="text-xs text-muted-foreground">Código de convite da conta</Label>
          <div className="flex items-center gap-2 mt-1">
            <code className="flex-1 bg-muted rounded-md px-3 py-2 text-sm font-mono">{account.invite_code}</code>
            <Button variant="outline" size="icon" onClick={copyInviteCode}>
              {copied ? <Check className="h-4 w-4 text-economy" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-1">Compartilhe para dar acesso à conta compartilhada</p>
        </div>
      )}
    </div>
  );
}

function CardsTab() {
  const { cards, addCard, deleteCard } = useFinance();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [card_limit, setCardLimit] = useState('');
  const [due_day, setDueDay] = useState('');

  const handleAdd = async () => {
    if (!name) return;
    await addCard({ name, card_limit: parseFloat(card_limit) || 0, due_day: parseInt(due_day) || 1 });
    setName(''); setCardLimit(''); setDueDay('');
    setOpen(false);
  };

  return (
    <div className="space-y-3">
      {cards.map(card => (
        <Card key={card.id} className="p-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CreditCard className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">{card.name}</p>
              <p className="text-xs text-muted-foreground">Vencimento: dia {card.due_day}</p>
            </div>
          </div>
          <button onClick={() => deleteCard(card.id)} className="text-muted-foreground hover:text-destructive">
            <Trash2 className="h-4 w-4" />
          </button>
        </Card>
      ))}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" className="w-full"><Plus className="h-4 w-4 mr-2" />Adicionar cartão</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader><DialogTitle>Novo Cartão</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label className="text-xs">Nome</Label><Input value={name} onChange={e => setName(e.target.value)} className="mt-1" /></div>
            <div><Label className="text-xs">Limite (R$)</Label><Input type="number" value={card_limit} onChange={e => setCardLimit(e.target.value)} className="mt-1" /></div>
            <div><Label className="text-xs">Dia do vencimento</Label><Input type="number" min={1} max={31} value={due_day} onChange={e => setDueDay(e.target.value)} className="mt-1" /></div>
            <Button onClick={handleAdd} className="w-full">Salvar</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CategoriesTab() {
  const { categories, addCategory, deleteCategory } = useFinance();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');

  const handleAdd = async () => {
    if (!name) return;
    await addCategory({ name, icon: 'Tag', color: 'primary' });
    setName('');
    setOpen(false);
  };

  return (
    <div className="space-y-3">
      {categories.map(cat => (
        <Card key={cat.id} className="p-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Tag className="h-4 w-4 text-muted-foreground" />
            <p className="text-sm font-medium">{cat.name}</p>
          </div>
          <button onClick={() => deleteCategory(cat.id)} className="text-muted-foreground hover:text-destructive">
            <Trash2 className="h-4 w-4" />
          </button>
        </Card>
      ))}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" className="w-full"><Plus className="h-4 w-4 mr-2" />Adicionar categoria</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader><DialogTitle>Nova Categoria</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label className="text-xs">Nome</Label><Input value={name} onChange={e => setName(e.target.value)} className="mt-1" /></div>
            <Button onClick={handleAdd} className="w-full">Salvar</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function BillsTab() {
  const { recurringBills, addRecurringBill, deleteRecurringBill } = useFinance();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [due_day, setDueDay] = useState('');

  const handleAdd = async () => {
    if (!name || !amount) return;
    await addRecurringBill({ name, amount: parseFloat(amount), due_day: parseInt(due_day) || 1 });
    setName(''); setAmount(''); setDueDay('');
    setOpen(false);
  };

  return (
    <div className="space-y-3">
      {recurringBills.map(bill => (
        <Card key={bill.id} className="p-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">{bill.name}</p>
              <p className="text-xs text-muted-foreground">R$ {bill.amount.toFixed(2)} • Dia {bill.due_day}</p>
            </div>
          </div>
          <button onClick={() => deleteRecurringBill(bill.id)} className="text-muted-foreground hover:text-destructive">
            <Trash2 className="h-4 w-4" />
          </button>
        </Card>
      ))}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" className="w-full"><Plus className="h-4 w-4 mr-2" />Adicionar conta</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader><DialogTitle>Nova Conta Recorrente</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label className="text-xs">Nome</Label><Input value={name} onChange={e => setName(e.target.value)} className="mt-1" /></div>
            <div><Label className="text-xs">Valor (R$)</Label><Input type="number" value={amount} onChange={e => setAmount(e.target.value)} className="mt-1" /></div>
            <div><Label className="text-xs">Dia do vencimento</Label><Input type="number" min={1} max={31} value={due_day} onChange={e => setDueDay(e.target.value)} className="mt-1" /></div>
            <Button onClick={handleAdd} className="w-full">Salvar</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
