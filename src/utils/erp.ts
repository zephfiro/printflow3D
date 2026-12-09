import { AppState, Filament, Printer, Settings, STORAGE_KEY } from '../types';

export function getDefaultState(): AppState {
  return {
    settings: { kwhPrice: 0.95, wastePercent: 5, laborHourCost: 35 },
    customers: [
      { id: 1, name: 'Lucas Mendes', whatsapp: '11988887777', notes: 'São Paulo - SP' },
      { id: 2, name: 'Marina Costa', whatsapp: '21977776666', notes: 'Rio de Janeiro - RJ' },
    ],
    printers: [
      {
        id: 1,
        name: 'Bambu A1 #01',
        model: 'Bambu Lab A1',
        watts: 150,
        depreciationPerHour: 1.5,
        status: 'printing',
      },
      {
        id: 2,
        name: 'Ender 3 V3 #02',
        model: 'Creality Ender 3 V3',
        watts: 180,
        depreciationPerHour: 1.0,
        status: 'idle',
      },
    ],
    filaments: [
      {
        id: 1,
        brand: '3D Lab',
        material: 'PLA',
        colorName: 'Preto Fosco',
        hexColor: '#18181b',
        weightInitial: 1000,
        weightCurrent: 760,
        pricePaid: 115.0,
        active: true,
      },
      {
        id: 2,
        brand: 'Voolt3D',
        material: 'PETG',
        colorName: 'Branco Neve',
        hexColor: '#f4f4f5',
        weightInitial: 1000,
        weightCurrent: 210,
        pricePaid: 129.9,
        active: true,
      },
      {
        id: 3,
        brand: 'Elegoo',
        material: 'PLA+',
        colorName: 'Azul Royal',
        hexColor: '#2563eb',
        weightInitial: 1000,
        weightCurrent: 920,
        pricePaid: 109.9,
        active: true,
      },
    ],
    orders: [
      {
        id: 101,
        code: 'PED-0001',
        customerId: 1,
        partName: 'Suporte Controle PS5 + Headset',
        quantity: 2,
        filamentId: 1,
        printerId: 1,
        weightG: 120,
        printMinutes: 210,
        postMinutes: 15,
        extrasCost: 4.0,
        failedWeightG: 0,
        filamentDeducted: true,
        salesChannel: 'WhatsApp',
        channelFeePercent: 0,
        totalCost: 47.48,
        totalPrice: 110.0,
        depositPaid: 55.0,
        dueDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
        status: 'printing',
        createdAt: new Date().toISOString(),
      },
      {
        id: 102,
        code: 'PED-0002',
        customerId: 2,
        partName: 'Kit Organizadores Gaveta (6 pçs)',
        quantity: 1,
        filamentId: 3,
        printerId: 2,
        weightG: 180,
        printMinutes: 300,
        postMinutes: 0,
        extrasCost: 0,
        failedWeightG: 0,
        filamentDeducted: false,
        salesChannel: 'Shopee',
        channelFeePercent: 20,
        totalCost: 26.2,
        totalPrice: 75.0,
        depositPaid: 0,
        dueDate: new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0],
        status: 'quote',
        createdAt: new Date().toISOString(),
      },
    ],
    nextIds: { customer: 3, printer: 3, filament: 4, order: 103, orderCodeNum: 3 },
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && Array.isArray(parsed.orders) && Array.isArray(parsed.filaments)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to default state
  }
  const def = getDefaultState();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(def));
  } catch {
    // Ignore storage errors
  }
  return def;
}

export function persistState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}

export function formatBRL(val: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number(val) || 0);
}

export function formatDateTimeBR(iso?: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(date);
}

export function getSafeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^[a-z]+:/i.test(trimmed)
      ? null
      : `https://${trimmed}`;
  if (!withProtocol) return null;
  try {
    const parsed = new URL(withProtocol);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export interface OrderCalculationInput {
  filament?: Filament;
  printer?: Printer;
  settings: Settings;
  quantity: number;
  weightG: number;
  printMinutes: number;
  postMinutes: number;
  extrasCost: number;
  marginPercent: number;
  channelFeePercent: number;
  customPrice?: number | null;
}

export interface OrderCalculationResult {
  cost: number;
  price: number;
  profit: number;
  matCost: number;
  energyMachine: number;
  laborExtras: number;
}

export function calculateOrderPricing(input: OrderCalculationInput): OrderCalculationResult {
  const { filament, printer, settings } = input;
  if (!filament || !printer) {
    return {
      cost: 0,
      price: 0,
      profit: 0,
      matCost: 0,
      energyMachine: 0,
      laborExtras: 0,
    };
  }

  const qty = Math.max(1, Number(input.quantity) || 1);
  const weightG = Math.max(1, Number(input.weightG) || 1);
  const minutes = Math.max(1, Number(input.printMinutes) || 1);
  const postMin = Math.max(0, Number(input.postMinutes) || 0);
  const extras = Math.max(0, Number(input.extrasCost) || 0);
  const margin = Math.max(0, Number(input.marginPercent) || 0);
  const fee = Math.max(0, Number(input.channelFeePercent) || 0);

  const wasteFactor = 1 + settings.wastePercent / 100;
  const costPerG = filament.pricePaid / Math.max(1, filament.weightInitial);
  const matCost = weightG * qty * wasteFactor * costPerG;

  const hours = minutes / 60;
  const energyCost = (printer.watts / 1000) * hours * settings.kwhPrice;
  const machineCost = hours * printer.depreciationPerHour;
  const energyMachine = energyCost + machineCost;

  const laborExtras = (postMin / 60) * settings.laborHourCost + extras;
  const totalCost = matCost + energyMachine + laborExtras;

  const basePrice = totalCost * (1 + margin / 100);
  const feeFactor = Math.max(0.05, 1 - fee / 100);
  const suggestedPrice = basePrice / feeFactor;

  const finalPrice =
    input.customPrice !== undefined && input.customPrice !== null && input.customPrice > 0
      ? Number(input.customPrice)
      : suggestedPrice;

  const netRevenue = finalPrice * (1 - fee / 100);
  const netProfit = netRevenue - totalCost;

  return {
    cost: totalCost,
    price: finalPrice,
    profit: netProfit,
    matCost,
    energyMachine,
    laborExtras,
  };
}
