export type OrderStatus =
  | 'quote'
  | 'queued'
  | 'printing'
  | 'post_processing'
  | 'ready'
  | 'delivered';

export type PrinterStatus = 'idle' | 'printing' | 'maintenance';

export type TabId =
  | 'orders'
  | 'filaments'
  | 'printers'
  | 'customers'
  | 'settings';

export interface Settings {
  kwhPrice: number;
  wastePercent: number;
  laborHourCost: number;
}

export interface Customer {
  id: number;
  name: string;
  whatsapp: string;
  notes: string;
}

export interface Printer {
  id: number;
  name: string;
  model: string;
  watts: number;
  depreciationPerHour: number;
  status: PrinterStatus;
}

export interface Filament {
  id: number;
  brand: string;
  material: string;
  colorName: string;
  hexColor: string;
  weightInitial: number;
  weightCurrent: number;
  pricePaid: number;
  active: boolean;
}

export interface Order {
  id: number;
  code: string;
  customerId: number;
  partName: string;
  quantity: number;
  filamentId: number;
  printerId: number;
  weightG: number;
  printMinutes: number;
  postMinutes: number;
  extrasCost: number;
  failedWeightG: number;
  filamentDeducted: boolean;
  salesChannel: string;
  channelFeePercent: number;
  totalCost: number;
  totalPrice: number;
  depositPaid: number;
  dueDate: string | null;
  status: OrderStatus;
  createdAt: string;
  closed_at?: string | null;
  source?: string | null;
  notes?: string | null;
}

export interface NextIds {
  customer: number;
  printer: number;
  filament: number;
  order: number;
  orderCodeNum: number;
}

export interface AppState {
  settings: Settings;
  customers: Customer[];
  printers: Printer[];
  filaments: Filament[];
  orders: Order[];
  nextIds: NextIds;
}

export interface StatusColumn {
  key: OrderStatus;
  label: string;
  accentText: string;
  dotColor: string;
}

export const STORAGE_KEY = 'printflow_erp_3d_v1';

export const STATUS_COLUMNS: StatusColumn[] = [
  {
    key: 'quote',
    label: 'Orçamento',
    accentText: 'text-zinc-700',
    dotColor: 'bg-zinc-400',
  },
  {
    key: 'queued',
    label: 'Na Fila',
    accentText: 'text-amber-700',
    dotColor: 'bg-amber-500',
  },
  {
    key: 'printing',
    label: 'Imprimindo',
    accentText: 'text-blue-700',
    dotColor: 'bg-blue-600',
  },
  {
    key: 'post_processing',
    label: 'Pós-Proc.',
    accentText: 'text-purple-700',
    dotColor: 'bg-purple-600',
  },
  {
    key: 'ready',
    label: 'Pronto',
    accentText: 'text-emerald-700',
    dotColor: 'bg-emerald-600',
  },
  {
    key: 'delivered',
    label: 'Entregue',
    accentText: 'text-teal-700',
    dotColor: 'bg-teal-600',
  },
];

export const SALES_CHANNELS = [
  { value: 'WhatsApp', label: 'WhatsApp / Pix (0%)', fee: 0 },
  { value: 'Cartão', label: 'Link / Cartão (5%)', fee: 5 },
  { value: 'Shopee', label: 'Shopee (20%)', fee: 20 },
  { value: 'Mercado Livre', label: 'Mercado Livre (18%)', fee: 18 },
] as const;
