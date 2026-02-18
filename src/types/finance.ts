export interface CreditCard {
  id: string;
  name: string;
  limit: number;
  dueDay: number; // day of month
}

export interface Category {
  id: string;
  name: string;
  icon: string; // lucide icon name
  color: string; // HSL or tailwind token
}

export interface RecurringBill {
  id: string;
  name: string;
  amount: number;
  dueDay: number;
  paid: boolean; // for current month
  paidMonth?: string; // YYYY-MM
}

export type PaymentMethod = 'pix' | 'cash' | 'debit' | 'credit';

export interface Expense {
  id: string;
  date: string; // ISO date
  description: string;
  paymentMethod: PaymentMethod;
  cardId?: string;
  categoryId: string;
  amount: number;
  createdBy: string;
  createdAt: string;
}

export interface CaixinhaDeposit {
  id: string;
  date: string;
  amount: number;
  type: 'deposit' | 'yield';
}

export interface AppData {
  cards: CreditCard[];
  categories: Category[];
  recurringBills: RecurringBill[];
  expenses: Expense[];
  caixinhaDeposits: CaixinhaDeposit[];
  monthlyBalance: number; // user-set monthly income/budget
  userName: string;
}

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'mercado', name: 'Mercado', icon: 'ShoppingCart', color: 'primary' },
  { id: 'combustivel', name: 'Combustível', icon: 'Fuel', color: 'warning' },
  { id: 'casa', name: 'Casa', icon: 'Home', color: 'accent' },
  { id: 'lazer', name: 'Lazer', icon: 'Gamepad2', color: 'economy' },
  { id: 'alimentacao', name: 'Alimentação', icon: 'UtensilsCrossed', color: 'increase' },
  { id: 'transporte', name: 'Transporte', icon: 'Car', color: 'secondary' },
  { id: 'saude', name: 'Saúde', icon: 'Heart', color: 'destructive' },
  { id: 'outros', name: 'Outros', icon: 'MoreHorizontal', color: 'muted' },
];

export const PAYMENT_METHODS: { value: PaymentMethod; label: string; icon: string }[] = [
  { value: 'pix', label: 'Pix', icon: 'Zap' },
  { value: 'cash', label: 'Dinheiro', icon: 'Banknote' },
  { value: 'debit', label: 'Débito', icon: 'CreditCard' },
  { value: 'credit', label: 'Cartão', icon: 'CreditCard' },
];
