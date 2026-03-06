import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useFinance } from '@/contexts/FinanceContext';
import { ArrowLeft, DollarSign, CalendarIcon } from 'lucide-react';
import { ArrowLeft, DollarSign } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CalendarIcon } from 'lucide-react';
import { toast } from 'sonner';

const INCOME_TYPES = [
  { value: 'salary', label: 'Salário' },
  { value: 'commission', label: 'Comissão' },
  { value: 'service', label: 'Serviço prestado' },
  { value: 'extra', label: 'Extra' },
];

export default function AddIncomePage() {
  const { addIncome } = useFinance();
  const navigate = useNavigate();
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('extra');
  const [date, setDate] = useState<Date>(new Date());
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const val = parseFloat(amount.replace(',', '.'));
    if (!description.trim() || isNaN(val) || val <= 0) {
      toast.error('Preencha todos os campos corretamente');
      return;
    }
    setSaving(true);
    try {
      await addIncome({
        description: description.trim(),
        amount: val,
        type,
        month: date.getMonth() + 1,
        year: date.getFullYear(),
        day_of_month: date.getDate(),
      });
      toast.success('Entrada registrada!');
      navigate('/');
    } catch {
      toast.error('Erro ao registrar entrada');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="text-muted-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-bold">Registrar entrada</h1>
      </div>

      <Card className="p-5 space-y-4">
        <div>
          <label className="text-sm font-medium text-muted-foreground mb-1 block">Descrição</label>
          <Input
            placeholder="Ex: Freelance, Comissão..."
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
        </div>

        <div>
          <label className="text-sm font-medium text-muted-foreground mb-1 block">Valor</label>
          <Input
            placeholder="0,00"
            inputMode="decimal"
            value={amount}
            onChange={e => setAmount(e.target.value)}
          />
        </div>

        <div>
          <label className="text-sm font-medium text-muted-foreground mb-1 block">Tipo de entrada</label>
          <Select value={type} onValueChange={setType}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {INCOME_TYPES.map(t => (
                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-sm font-medium text-muted-foreground mb-1 block">Data</label>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className={cn("w-full justify-start text-left font-normal")}>
                <CalendarIcon className="mr-2 h-4 w-4" />
                {format(date, "dd 'de' MMMM, yyyy", { locale: ptBR })}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={date}
                onSelect={d => d && setDate(d)}
                initialFocus
                className={cn("p-3 pointer-events-auto")}
              />
            </PopoverContent>
          </Popover>
        </div>

        <Button onClick={handleSave} disabled={saving} className="w-full">
          <DollarSign className="h-4 w-4 mr-2" />
          {saving ? 'Salvando...' : 'Registrar entrada'}
        </Button>
      </Card>
    </div>
  );
}
