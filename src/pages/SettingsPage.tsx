import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFinance } from '@/contexts/FinanceContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, CreditCard, Tag, FileText, Plus, Trash2, X } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

export default function SettingsPage() {
  const { data, setMonthlyBalance, setUserName, addCard, deleteCard, addCategory, deleteCategory, addRecurringBill, deleteRecurringBill } = useFinance();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'general' | 'cards' | 'categories' | 'bills'>('general');

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/')} className="text-muted-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-bold">Configurações</h1>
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
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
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
  const { data, setMonthlyBalance, setUserName } = useFinance();
  const [name, setName] = useState(data.userName);
  const [balance, setBalance] = useState(String(data.monthlyBalance));

  return (
    <div className="space-y-4">
      <div>
        <Label className="text-xs text-muted-foreground">Seu nome</Label>
        <Input value={name} onChange={e => setName(e.target.value)} onBlur={() => setUserName(name)} className="mt-1" />
      </div>
      <div>
        <Label className="text-xs text-muted-foreground">Renda mensal (R$)</Label>
        <Input
          type="number"
          value={balance}
          onChange={e => setBalance(e.target.value)}
          onBlur={() => setMonthlyBalance(parseFloat(balance) || 0)}
          className="mt-1"
        />
      </div>
    </div>
  );
}

function CardsTab() {
  const { data, addCard, deleteCard } = useFinance();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [limit, setLimit] = useState('');
  const [dueDay, setDueDay] = useState('');

  const handleAdd = () => {
    if (!name) return;
    addCard({ name, limit: parseFloat(limit) || 0, dueDay: parseInt(dueDay) || 1 });
    setName(''); setLimit(''); setDueDay('');
    setOpen(false);
  };

  return (
    <div className="space-y-3">
      {data.cards.map(card => (
        <Card key={card.id} className="p-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CreditCard className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">{card.name}</p>
              <p className="text-xs text-muted-foreground">Vencimento: dia {card.dueDay}</p>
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
            <div><Label className="text-xs">Limite (R$)</Label><Input type="number" value={limit} onChange={e => setLimit(e.target.value)} className="mt-1" /></div>
            <div><Label className="text-xs">Dia do vencimento</Label><Input type="number" min={1} max={31} value={dueDay} onChange={e => setDueDay(e.target.value)} className="mt-1" /></div>
            <Button onClick={handleAdd} className="w-full">Salvar</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CategoriesTab() {
  const { data, addCategory, deleteCategory } = useFinance();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');

  const handleAdd = () => {
    if (!name) return;
    addCategory({ name, icon: 'Tag', color: 'primary' });
    setName('');
    setOpen(false);
  };

  return (
    <div className="space-y-3">
      {data.categories.map(cat => (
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
  const { data, addRecurringBill, deleteRecurringBill } = useFinance();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [dueDay, setDueDay] = useState('');

  const handleAdd = () => {
    if (!name || !amount) return;
    addRecurringBill({ name, amount: parseFloat(amount), dueDay: parseInt(dueDay) || 1, paid: false });
    setName(''); setAmount(''); setDueDay('');
    setOpen(false);
  };

  return (
    <div className="space-y-3">
      {data.recurringBills.map(bill => (
        <Card key={bill.id} className="p-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">{bill.name}</p>
              <p className="text-xs text-muted-foreground">R$ {bill.amount.toFixed(2)} • Dia {bill.dueDay}</p>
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
            <div><Label className="text-xs">Dia do vencimento</Label><Input type="number" min={1} max={31} value={dueDay} onChange={e => setDueDay(e.target.value)} className="mt-1" /></div>
            <Button onClick={handleAdd} className="w-full">Salvar</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
