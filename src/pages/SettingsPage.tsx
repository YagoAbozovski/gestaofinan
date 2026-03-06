import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFinance } from '@/contexts/FinanceContext';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, CreditCard, Tag, FileText, Plus, Trash2, LogOut } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
export default function SettingsPage() {
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'general' | 'cards' | 'categories' | 'bills'>('general');

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('/dashboard')} className="text-muted-foreground">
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
  const { account, updateMonthlyIncome } = useFinance();
  const { profile } = useAuth();
  const [income, setIncome] = useState(String(account?.monthly_income ?? ''));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setIncome(String(account?.monthly_income ?? ''));
  }, [account?.monthly_income]);

  const handleConfirmSalary = async () => {
    const value = parseFloat(income);
    if (isNaN(value) || value < 0) {
      toast.error('Informe um salário válido');
      return;
    }

    setSaving(true);
    try {
      await updateMonthlyIncome(value);
      toast.success('Salário atualizado com sucesso');
    } catch (error: any) {
      toast.error(error?.message || 'Não foi possível atualizar o salário');
    } finally {
      setSaving(false);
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
        <Label className="text-xs text-muted-foreground">Renda mensal (R$)</Label>
        <Input
          type="number"
          value={income}
          onChange={e => setIncome(e.target.value)}
          className="mt-1"
        />
      </div>
      <Button onClick={handleConfirmSalary} disabled={saving} className="w-full">
        {saving ? 'Salvando...' : 'Confirmar salário'}
      </Button>
    </div>
  );
}

function CardsTab() {
  const { cards, addCard, deleteCard } = useFinance();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [card_limit, setCardLimit] = useState('');
  const [due_day, setDueDay] = useState('');
  const [closing_day, setClosingDay] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAdd = async () => {
    if (!name.trim()) {
      toast.error('Informe o nome do cartão');
      return;
    }

    const limit = parseFloat(card_limit) || 0;
    setSaving(true);
    try {
      await addCard({
        name: name.trim(),
        card_limit: limit,
        credit_limit: limit,
        closing_day: parseInt(closing_day) || 25,
        due_day: parseInt(due_day) || 1,
      });
      setName('');
      setCardLimit('');
      setDueDay('');
      setClosingDay('');
      setOpen(false);
      toast.success('Cartão cadastrado com sucesso');
    } catch (error: any) {
      toast.error(error?.message || 'Não foi possível cadastrar o cartão');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteCard(id);
      toast.success('Cartão removido');
    } catch (error: any) {
      toast.error(error?.message || 'Não foi possível remover o cartão');
    }
  };

  return (
    <div className="space-y-3">
      {cards.map(card => (
        <Card key={card.id} className="p-3 flex items-center justify-between cursor-pointer hover:bg-accent/50 transition-colors" onClick={() => navigate(`/card/${card.id}`)}>
          <div className="flex items-center gap-3">
            <CreditCard className="h-4 w-4 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">{card.name}</p>
              <p className="text-xs text-muted-foreground">Fecha dia {card.closing_day ?? '-'} • Vence dia {card.due_day}</p>
            </div>
          </div>
          <button onClick={(e) => { e.stopPropagation(); handleDelete(card.id); }} className="text-muted-foreground hover:text-destructive">
            <Trash2 className="h-4 w-4" />
          </button>
        </Card>
      ))}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" className="w-full"><Plus className="h-4 w-4 mr-2" />Adicionar cartão</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo Cartão</DialogTitle>
            <DialogDescription>Preencha os dados para cadastrar um cartão.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div><Label className="text-xs">Nome</Label><Input value={name} onChange={e => setName(e.target.value)} className="mt-1" /></div>
            <div><Label className="text-xs">Limite (R$)</Label><Input type="number" value={card_limit} onChange={e => setCardLimit(e.target.value)} className="mt-1" /></div>
            <div><Label className="text-xs">Dia de fechamento</Label><Input type="number" min={1} max={31} value={closing_day} onChange={e => setClosingDay(e.target.value)} placeholder="25" className="mt-1" /></div>
            <div><Label className="text-xs">Dia do vencimento</Label><Input type="number" min={1} max={31} value={due_day} onChange={e => setDueDay(e.target.value)} className="mt-1" /></div>
            <Button onClick={handleAdd} disabled={saving} className="w-full">{saving ? 'Salvando...' : 'Salvar'}</Button>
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
  const [saving, setSaving] = useState(false);

  const handleAdd = async () => {
    if (!name.trim()) {
      toast.error('Informe o nome da categoria');
      return;
    }

    setSaving(true);
    try {
      await addCategory({ name: name.trim(), icon: 'Tag', color: 'primary' });
      setName('');
      setOpen(false);
      toast.success('Categoria criada com sucesso');
    } catch (error: any) {
      toast.error(error?.message || 'Não foi possível criar a categoria');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteCategory(id);
      toast.success('Categoria removida');
    } catch (error: any) {
      toast.error(error?.message || 'Não foi possível remover a categoria');
    }
  };

  return (
    <div className="space-y-3">
      {categories.map(cat => (
        <Card key={cat.id} className="p-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Tag className="h-4 w-4 text-muted-foreground" />
            <p className="text-sm font-medium">{cat.name}</p>
          </div>
          <button onClick={() => handleDelete(cat.id)} className="text-muted-foreground hover:text-destructive">
            <Trash2 className="h-4 w-4" />
          </button>
        </Card>
      ))}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" className="w-full"><Plus className="h-4 w-4 mr-2" />Adicionar categoria</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova Categoria</DialogTitle>
            <DialogDescription>Crie uma nova categoria para organizar seus gastos.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div><Label className="text-xs">Nome</Label><Input value={name} onChange={e => setName(e.target.value)} className="mt-1" /></div>
            <Button onClick={handleAdd} disabled={saving} className="w-full">{saving ? 'Salvando...' : 'Salvar'}</Button>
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
  const [saving, setSaving] = useState(false);

  const handleAdd = async () => {
    const parsedAmount = parseFloat(amount);
    if (!name.trim() || isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error('Preencha nome e valor corretamente');
      return;
    }

    setSaving(true);
    try {
      await addRecurringBill({
        name: name.trim(),
        amount: parsedAmount,
        due_day: parseInt(due_day) || 1,
      });
      setName('');
      setAmount('');
      setDueDay('');
      setOpen(false);
      toast.success('Conta fixa cadastrada com sucesso');
    } catch (error: any) {
      toast.error(error?.message || 'Não foi possível cadastrar a conta fixa');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteRecurringBill(id);
      toast.success('Conta fixa removida');
    } catch (error: any) {
      toast.error(error?.message || 'Não foi possível remover a conta fixa');
    }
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
          <button onClick={() => handleDelete(bill.id)} className="text-muted-foreground hover:text-destructive">
            <Trash2 className="h-4 w-4" />
          </button>
        </Card>
      ))}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" className="w-full"><Plus className="h-4 w-4 mr-2" />Adicionar conta</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova Conta Recorrente</DialogTitle>
            <DialogDescription>Cadastre uma despesa fixa mensal.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div><Label className="text-xs">Nome</Label><Input value={name} onChange={e => setName(e.target.value)} className="mt-1" /></div>
            <div><Label className="text-xs">Valor (R$)</Label><Input type="number" value={amount} onChange={e => setAmount(e.target.value)} className="mt-1" /></div>
            <div><Label className="text-xs">Dia do vencimento</Label><Input type="number" min={1} max={31} value={due_day} onChange={e => setDueDay(e.target.value)} className="mt-1" /></div>
            <Button onClick={handleAdd} disabled={saving} className="w-full">{saving ? 'Salvando...' : 'Salvar'}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
