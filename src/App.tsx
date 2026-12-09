import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Download,
  ExternalLink,
  FileText,
  GripVertical,
  Plus,
  Search,
  Settings as SettingsIcon,
  StickyNote,
  Table2,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  AppState,
  Order,
  OrderStatus,
  PrinterStatus,
  STATUS_COLUMNS,
  TabId,
} from './types';
import {
  formatBRL,
  formatDateTimeBR,
  getDefaultState,
  getSafeExternalUrl,
  loadState,
  persistState,
} from './utils/erp';
import { OrderModal } from './components/OrderModal';
import { QuoteModal } from './components/QuoteModal';
import {
  CustomerModal,
  FilamentModal,
  PrinterModal,
} from './components/EntityModals';
import { ActionDialog, ActionDialogConfig } from './components/ActionDialog';
import { DeliveredOrdersModal } from './components/DeliveredOrdersModal';

interface ToastItem {
  id: number;
  message: string;
  tone: 'default' | 'warn';
}

const TABS: { id: Exclude<TabId, 'settings'>; label: string }[] = [
  { id: 'orders', label: 'Pedidos' },
  { id: 'filaments', label: 'Filamentos' },
  { id: 'printers', label: 'Impressoras' },
  { id: 'customers', label: 'Clientes' },
];

type DeliveredPeriodFilter = '7d' | '30d' | 'all';

const DELIVERED_PERIOD_OPTIONS: { id: DeliveredPeriodFilter; label: string }[] = [
  { id: '7d', label: 'Últimos 7 dias' },
  { id: '30d', label: '30 dias' },
  { id: 'all', label: 'Todos' },
];

export default function App() {
  const [state, setState] = useState<AppState>(() => loadState());
  const [currentTab, setCurrentTab] = useState<TabId>('orders');
  const [lastMainTab, setLastMainTab] =
    useState<Exclude<TabId, 'settings'>>('orders');
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [deliveredPeriod, setDeliveredPeriod] =
    useState<DeliveredPeriodFilter>('7d');
  const [draggedOrderId, setDraggedOrderId] = useState<number | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<OrderStatus | null>(null);
  const touchStartRef = useRef<{
    x: number;
    y: number;
    ignore: boolean;
  } | null>(null);

  // Modals
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [filamentModalOpen, setFilamentModalOpen] = useState(false);
  const [printerModalOpen, setPrinterModalOpen] = useState(false);
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [deliveredModalOpen, setDeliveredModalOpen] = useState(false);
  const [quoteOrderId, setQuoteOrderId] = useState<number | null>(null);
  const [dialogConfig, setDialogConfig] = useState<ActionDialogConfig>(null);

  // Settings form state synced with state.settings
  const [kwhInput, setKwhInput] = useState<number>(state.settings.kwhPrice);
  const [wasteInput, setWasteInput] = useState<number>(
    state.settings.wastePercent,
  );
  const [laborInput, setLaborInput] = useState<number>(
    state.settings.laborHourCost,
  );

  useEffect(() => {
    persistState(state);
  }, [state]);

  useEffect(() => {
    setKwhInput(state.settings.kwhPrice);
    setWasteInput(state.settings.wastePercent);
    setLaborInput(state.settings.laborHourCost);
  }, [state.settings]);

  const selectTab = (tab: TabId) => {
    if (tab !== 'settings') {
      setLastMainTab(tab);
    }
    setCurrentTab(tab);
  };

  const handleToggleSettings = () => {
    if (currentTab === 'settings') {
      setCurrentTab(lastMainTab);
    } else {
      setCurrentTab('settings');
    }
  };

  const hasOpenModal =
    orderModalOpen ||
    filamentModalOpen ||
    printerModalOpen ||
    customerModalOpen ||
    deliveredModalOpen ||
    quoteOrderId !== null ||
    dialogConfig !== null;

  const handleMainTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    if (
      typeof window === 'undefined' ||
      window.innerWidth >= 768 ||
      e.touches.length !== 1 ||
      hasOpenModal
    ) {
      touchStartRef.current = null;
      return;
    }

    const target = e.target as HTMLElement | null;
    const isInteractive = Boolean(
      target?.closest('input, select, textarea, a'),
    );

    let hasHorizontalScroll = false;
    let node: HTMLElement | null = target;
    while (node && node !== e.currentTarget) {
      if (node.scrollWidth > node.clientWidth + 4) {
        hasHorizontalScroll = true;
        break;
      }
      node = node.parentElement;
    }

    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      ignore: isInteractive || hasHorizontalScroll,
    };
  };

  const handleMainTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || start.ignore || e.changedTouches.length !== 1) return;

    const dx = e.changedTouches[0].clientX - start.x;
    const dy = e.changedTouches[0].clientY - start.y;

    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.4) return;

    if (currentTab === 'settings') {
      if (dx > 0) {
        setCurrentTab(lastMainTab);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    const currentIdx = TABS.findIndex((t) => t.id === currentTab);
    if (currentIdx === -1) return;

    if (dx < 0 && currentIdx < TABS.length - 1) {
      selectTab(TABS[currentIdx + 1].id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (dx > 0 && currentIdx > 0) {
      selectTab(TABS[currentIdx - 1].id);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const showToast = (
    message: string,
    tone: 'default' | 'warn' = 'default',
  ) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  // KPI metrics
  const kpis = useMemo(() => {
    const confirmed = state.orders.filter((o) => o.status !== 'quote');
    const totalRevenue = confirmed.reduce(
      (acc, o) => acc + Number(o.totalPrice),
      0,
    );
    const totalNetProfit = confirmed.reduce((acc, o) => {
      const netAfterFee =
        Number(o.totalPrice) *
        (1 - Number(o.channelFeePercent || 0) / 100);
      return acc + (netAfterFee - Number(o.totalCost));
    }, 0);
    const inProd = state.orders.filter((o) =>
      ['queued', 'printing', 'post_processing'].includes(o.status),
    ).length;
    const lowStock = state.filaments.filter(
      (f) => f.active && f.weightCurrent <= 250,
    ).length;

    return { totalRevenue, totalNetProfit, inProd, lowStock };
  }, [state.orders, state.filaments]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const cutoffMs =
      deliveredPeriod === 'all'
        ? null
        : Date.now() - (deliveredPeriod === '7d' ? 7 : 30) * 86400000;

    return state.orders.filter((o) => {
      if (o.status === 'delivered' && cutoffMs !== null) {
        const refTs = new Date(o.closed_at || o.createdAt).getTime();
        if (!Number.isNaN(refTs) && refTs < cutoffMs) {
          return false;
        }
      }

      if (!q) return true;
      const cust = state.customers.find((c) => c.id === o.customerId);
      return (
        o.code.toLowerCase().includes(q) ||
        o.partName.toLowerCase().includes(q) ||
        (o.notes?.toLowerCase().includes(q) ?? false) ||
        (cust?.name.toLowerCase().includes(q) ?? false) ||
        o.salesChannel.toLowerCase().includes(q)
      );
    });
  }, [state.orders, state.customers, searchQuery, deliveredPeriod]);

  const hiddenDeliveredCount = useMemo(() => {
    if (deliveredPeriod === 'all') return 0;
    const totalDelivered = state.orders.filter(
      (o) => o.status === 'delivered',
    ).length;
    const visibleDelivered = filteredOrders.filter(
      (o) => o.status === 'delivered',
    ).length;
    return Math.max(0, totalDelivered - visibleDelivered);
  }, [state.orders, filteredOrders, deliveredPeriod]);

  // Order handlers
  const handleOpenNewOrder = () => {
    const activeFils = state.filaments.filter((f) => f.active);
    if (activeFils.length === 0) {
      showToast('Cadastre ao menos um filamento ativo antes!', 'warn');
      setCurrentTab('filaments');
      return;
    }
    if (state.printers.length === 0) {
      showToast('Cadastre ao menos uma impressora antes!', 'warn');
      setCurrentTab('printers');
      return;
    }
    setOrderModalOpen(true);
  };

  const handleCreateOrder = (payload: {
    customerId: number | null;
    newCustomerName: string;
    newCustomerWhatsapp: string;
    partName: string;
    quantity: number;
    filamentId: number;
    printerId: number;
    weightG: number;
    printMinutes: number;
    postMinutes: number;
    extrasCost: number;
    salesChannel: string;
    channelFeePercent: number;
    totalCost: number;
    totalPrice: number;
    depositPaid: number;
    dueDate: string | null;
    source: string | null;
    notes: string | null;
  }) => {
    setState((prev) => {
      let resolvedCustomerId = payload.customerId;
      let nextCustId = prev.nextIds.customer;
      const updatedCustomers = [...prev.customers];

      if (!resolvedCustomerId) {
        resolvedCustomerId = nextCustId++;
        updatedCustomers.push({
          id: resolvedCustomerId,
          name: payload.newCustomerName,
          whatsapp: payload.newCustomerWhatsapp,
          notes: '',
        });
      }

      const codeNum = prev.nextIds.orderCodeNum;
      const code = `PED-${String(codeNum).padStart(4, '0')}`;

      const newOrder: Order = {
        id: prev.nextIds.order,
        code,
        customerId: resolvedCustomerId,
        partName: payload.partName,
        quantity: payload.quantity,
        filamentId: payload.filamentId,
        printerId: payload.printerId,
        weightG: payload.weightG,
        printMinutes: payload.printMinutes,
        postMinutes: payload.postMinutes,
        extrasCost: payload.extrasCost,
        failedWeightG: 0,
        filamentDeducted: false,
        salesChannel: payload.salesChannel,
        channelFeePercent: payload.channelFeePercent,
        totalCost: payload.totalCost,
        totalPrice: payload.totalPrice,
        depositPaid: payload.depositPaid,
        dueDate: payload.dueDate,
        status: 'quote',
        createdAt: new Date().toISOString(),
        closed_at: null,
        source: payload.source,
        notes: payload.notes,
      };

      showToast(`Pedido ${code} criado!`);

      return {
        ...prev,
        customers: updatedCustomers,
        orders: [newOrder, ...prev.orders],
        nextIds: {
          ...prev.nextIds,
          customer: nextCustId,
          order: prev.nextIds.order + 1,
          orderCodeNum: codeNum + 1,
        },
      };
    });
    setOrderModalOpen(false);
  };

  const handleMoveOrder = (orderId: number, newStatus: OrderStatus) => {
    const targetOrder = state.orders.find((o) => o.id === orderId);
    if (!targetOrder) return;

    const shouldDeduct =
      ['printing', 'post_processing', 'ready', 'delivered'].includes(
        newStatus,
      ) && !targetOrder.filamentDeducted;

    const targetFilament = state.filaments.find(
      (f) => f.id === targetOrder.filamentId,
    );
    const usedGrams = targetOrder.weightG * targetOrder.quantity;

    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: newStatus,
              filamentDeducted: shouldDeduct ? true : o.filamentDeducted,
              closed_at:
                newStatus === 'delivered'
                  ? o.status === 'delivered'
                    ? o.closed_at
                    : new Date().toISOString()
                  : null,
            }
          : o,
      ),
      filaments: shouldDeduct
        ? prev.filaments.map((f) =>
            f.id === targetOrder.filamentId
              ? { ...f, weightCurrent: Math.max(0, f.weightCurrent - usedGrams) }
              : f,
          )
        : prev.filaments,
    }));

    if (shouldDeduct && targetFilament) {
      const remaining = Math.max(0, targetFilament.weightCurrent - usedGrams);
      showToast(
        `Baixa automática: -${usedGrams}g de ${targetFilament.material} ${targetFilament.colorName}`,
      );
      if (remaining <= 250) {
        showToast(
          `Atenção: restam apenas ${remaining}g de ${targetFilament.material} ${targetFilament.colorName}!`,
          'warn',
        );
      }
    }
  };

  const handleDragStart = (
    e: React.DragEvent<HTMLDivElement>,
    orderId: number,
  ) => {
    setDraggedOrderId(orderId);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', String(orderId));
  };

  const handleDragEnd = () => {
    setDraggedOrderId(null);
    setDragOverColumn(null);
  };

  const handleColumnDragOver = (
    e: React.DragEvent<HTMLDivElement>,
    colKey: OrderStatus,
  ) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== colKey) {
      setDragOverColumn(colKey);
    }
  };

  const handleColumnDragLeave = (
    e: React.DragEvent<HTMLDivElement>,
    colKey: OrderStatus,
  ) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      if (dragOverColumn === colKey) {
        setDragOverColumn(null);
      }
    }
  };

  const handleColumnDrop = (
    e: React.DragEvent<HTMLDivElement>,
    targetStatus: OrderStatus,
  ) => {
    e.preventDefault();
    const rawId = e.dataTransfer.getData('text/plain');
    const orderId = draggedOrderId ?? (rawId ? Number(rawId) : null);

    setDraggedOrderId(null);
    setDragOverColumn(null);

    if (!orderId) return;
    const order = state.orders.find((o) => o.id === orderId);
    if (!order || order.status === targetStatus) return;

    handleMoveOrder(orderId, targetStatus);
  };

  const handleReportFailure = (order: Order) => {
    setDialogConfig({
      type: 'number',
      title: `Registrar Falha (${order.code})`,
      message:
        'Informe a quantidade de material perdido para descontar do estoque e somar ao custo real.',
      label: 'Gramas perdidos (g)',
      defaultValue: 25,
      min: 1,
      confirmLabel: 'Descontar Perda',
      onSubmit: (grams) => {
        setState((prev) => {
          const fil = prev.filaments.find((f) => f.id === order.filamentId);
          const costPerG = fil
            ? fil.pricePaid / Math.max(1, fil.weightInitial)
            : 0;
          return {
            ...prev,
            orders: prev.orders.map((o) =>
              o.id === order.id
                ? {
                    ...o,
                    failedWeightG: (o.failedWeightG || 0) + grams,
                    totalCost: Number((o.totalCost + grams * costPerG).toFixed(2)),
                  }
                : o,
            ),
            filaments: prev.filaments.map((f) =>
              f.id === order.filamentId
                ? { ...f, weightCurrent: Math.max(0, f.weightCurrent - grams) }
                : f,
            ),
          };
        });
        showToast(
          `Falha registrada: -${grams}g descontados do estoque.`,
          'warn',
        );
      },
    });
  };

  const handleEditNotes = (order: Order) => {
    setDialogConfig({
      type: 'textarea',
      title: `Notas do Pedido (${order.code})`,
      message: `${order.partName}`,
      label: 'Observações',
      placeholder: 'Ex: Bico 0.4mm, suporte árvore, 20% infill...',
      defaultValue: order.notes ?? '',
      confirmLabel: 'Salvar Notas',
      onSubmit: (value) => {
        setState((prev) => ({
          ...prev,
          orders: prev.orders.map((o) =>
            o.id === order.id ? { ...o, notes: value || null } : o,
          ),
        }));
        showToast('Notas atualizadas!');
      },
    });
  };

  const handleDeleteOrder = (order: Order) => {
    setDialogConfig({
      type: 'confirm',
      title: 'Excluir Pedido',
      message: `Deseja excluir o pedido ${order.code} (${order.partName})?`,
      confirmLabel: 'Excluir',
      danger: true,
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          orders: prev.orders.filter((o) => o.id !== order.id),
        }));
      },
    });
  };

  // Filament handlers
  const handleSaveFilament = (data: {
    brand: string;
    material: string;
    colorName: string;
    hexColor: string;
    weightInitial: number;
    pricePaid: number;
  }) => {
    setState((prev) => ({
      ...prev,
      filaments: [
        {
          id: prev.nextIds.filament,
          brand: data.brand,
          material: data.material,
          colorName: data.colorName,
          hexColor: data.hexColor,
          weightInitial: data.weightInitial,
          weightCurrent: data.weightInitial,
          pricePaid: data.pricePaid,
          active: true,
        },
        ...prev.filaments,
      ],
      nextIds: { ...prev.nextIds, filament: prev.nextIds.filament + 1 },
    }));
    showToast('Material adicionado ao estoque!');
  };

  const handleCalibrateFilament = (
    filamentId: number,
    label: string,
    currentWeight: number,
  ) => {
    setDialogConfig({
      type: 'number',
      title: 'Ajustar Balança',
      message: `Atualize o peso líquido atual em estoque para ${label}.`,
      label: 'Peso líquido atual (g)',
      defaultValue: currentWeight,
      min: 0,
      confirmLabel: 'Atualizar Peso',
      onSubmit: (val) => {
        setState((prev) => ({
          ...prev,
          filaments: prev.filaments.map((f) =>
            f.id === filamentId ? { ...f, weightCurrent: val } : f,
          ),
        }));
      },
    });
  };

  const handleToggleFilamentActive = (filamentId: number) => {
    setState((prev) => ({
      ...prev,
      filaments: prev.filaments.map((f) =>
        f.id === filamentId ? { ...f, active: !f.active } : f,
      ),
    }));
  };

  const handleDeleteFilament = (filamentId: number, label: string) => {
    setDialogConfig({
      type: 'confirm',
      title: 'Excluir Filamento',
      message: `Deseja excluir "${label}" do estoque?`,
      confirmLabel: 'Excluir',
      danger: true,
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          filaments: prev.filaments.filter((f) => f.id !== filamentId),
        }));
        showToast('Filamento excluído!');
      },
    });
  };

  // Printer handlers
  const handleSavePrinter = (data: {
    name: string;
    model: string;
    watts: number;
    depreciationPerHour: number;
  }) => {
    setState((prev) => ({
      ...prev,
      printers: [
        ...prev.printers,
        {
          id: prev.nextIds.printer,
          name: data.name,
          model: data.model,
          watts: data.watts,
          depreciationPerHour: data.depreciationPerHour,
          status: 'idle',
        },
      ],
      nextIds: { ...prev.nextIds, printer: prev.nextIds.printer + 1 },
    }));
    showToast('Impressora cadastrada!');
  };

  const handleChangePrinterStatus = (
    printerId: number,
    status: PrinterStatus,
  ) => {
    setState((prev) => ({
      ...prev,
      printers: prev.printers.map((p) =>
        p.id === printerId ? { ...p, status } : p,
      ),
    }));
  };

  const handleDeletePrinter = (printerId: number, name: string) => {
    setDialogConfig({
      type: 'confirm',
      title: 'Remover Impressora',
      message: `Deseja remover "${name}" do parque de impressoras?`,
      confirmLabel: 'Remover',
      danger: true,
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          printers: prev.printers.filter((p) => p.id !== printerId),
        }));
      },
    });
  };

  // Customer handlers
  const handleSaveCustomer = (data: {
    name: string;
    whatsapp: string;
    notes: string;
  }) => {
    setState((prev) => ({
      ...prev,
      customers: [
        ...prev.customers,
        {
          id: prev.nextIds.customer,
          name: data.name,
          whatsapp: data.whatsapp,
          notes: data.notes,
        },
      ],
      nextIds: { ...prev.nextIds, customer: prev.nextIds.customer + 1 },
    }));
    showToast('Cliente cadastrado!');
  };

  const handleDeleteCustomer = (customerId: number, name: string) => {
    setDialogConfig({
      type: 'confirm',
      title: 'Excluir Cliente',
      message: `Deseja excluir o cliente "${name}"?`,
      confirmLabel: 'Excluir',
      danger: true,
      onConfirm: () => {
        setState((prev) => ({
          ...prev,
          customers: prev.customers.filter((c) => c.id !== customerId),
        }));
      },
    });
  };

  // Settings & Backup
  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setState((prev) => ({
      ...prev,
      settings: {
        kwhPrice: Number(kwhInput),
        wastePercent: Number(wasteInput),
        laborHourCost: Number(laborInput),
      },
    }));
    showToast('Configurações salvas!');
  };

  const handleResetDemoData = () => {
    setDialogConfig({
      type: 'confirm',
      title: 'Resetar Dados',
      message:
        'Isso apagará seus dados atuais e restaurará os exemplos iniciais. Deseja continuar?',
      confirmLabel: 'Restaurar Exemplos',
      danger: true,
      onConfirm: () => {
        setState(getDefaultState());
        showToast('Dados restaurados!');
      },
    });
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-erp-3d-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result)) as AppState;
        if (!parsed.orders || !parsed.filaments) {
          throw new Error('Formato inválido');
        }
        setState(parsed);
        showToast('Backup restaurado com sucesso!');
      } catch {
        showToast('Arquivo de backup inválido.', 'warn');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const quoteOrder = useMemo(
    () => state.orders.find((o) => o.id === quoteOrderId) ?? null,
    [state.orders, quoteOrderId],
  );

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      {/* Toasts */}
      <div className="no-print fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`rounded-lg px-4 py-2.5 text-xs font-medium shadow-lg ${
              t.tone === 'warn'
                ? 'bg-amber-600 text-white'
                : 'bg-zinc-900 text-white'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>

      {/* Top Navigation */}
      <header className="no-print sticky top-0 z-30 border-b border-zinc-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:gap-4 md:px-6">
          <div className="order-1 flex items-center gap-3 shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 text-xs font-bold text-white">
              3D
            </div>
            <span className="text-base font-bold tracking-tight text-zinc-900 whitespace-nowrap">
              PrintFlow 3D
            </span>
          </div>

          <nav className="order-3 grid w-full grid-cols-4 items-center gap-1 rounded-lg bg-zinc-100 p-1 md:order-2 md:flex md:w-auto">
            {TABS.map((tab) => {
              const active = currentTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => selectTab(tab.id)}
                  className={`rounded-md px-2 py-1.5 text-center text-xs font-medium transition whitespace-nowrap shrink-0 md:px-3 ${
                    active
                      ? 'bg-white text-zinc-900 shadow-sm'
                      : 'text-zinc-600 hover:text-zinc-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="order-2 flex items-center justify-end shrink-0 md:order-3">
            <button
              type="button"
              onClick={handleToggleSettings}
              title="Configurações"
              aria-label="Configurações"
              className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition ${
                currentTab === 'settings'
                  ? 'border-zinc-900 bg-zinc-900 text-white'
                  : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900'
              }`}
            >
              <SettingsIcon className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        onTouchStart={handleMainTouchStart}
        onTouchEnd={handleMainTouchEnd}
        className="mx-auto min-h-[calc(100vh-4.5rem)] max-w-[1440px] p-4 touch-pan-y md:p-6"
      >
        {/* TAB: ORDERS */}
        {currentTab === 'orders' && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
                  Produção &amp; Pedidos 3D
                </h1>
                <p className="text-sm text-zinc-500">
                  Orçamentos com custo real, fila de impressão e baixa
                  automática por gramas.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1 rounded-lg bg-zinc-100 p-1">
                  {DELIVERED_PERIOD_OPTIONS.map((opt) => {
                    const active = deliveredPeriod === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDeliveredPeriod(opt.id)}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-white text-zinc-900 shadow-sm'
                            : 'text-zinc-600 hover:text-zinc-900'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar peça, cliente ou código..."
                    className="w-56 rounded-lg border border-zinc-200 bg-white py-2 pl-8 pr-3 text-base text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none sm:w-64"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleOpenNewOrder}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-zinc-800 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  Novo Pedido / Orçamento
                </button>
              </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-zinc-200 bg-white p-4">
                <p className="text-xs font-medium text-zinc-500">
                  Pedidos Fechados (Total)
                </p>
                <p className="font-mono-num mt-1 text-2xl font-bold text-zinc-900">
                  {formatBRL(kpis.totalRevenue)}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white p-4">
                <p className="text-xs font-medium text-zinc-500">
                  Lucro Líquido Real Estimado
                </p>
                <p className="font-mono-num mt-1 text-2xl font-bold text-emerald-600">
                  {formatBRL(kpis.totalNetProfit)}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white p-4">
                <p className="text-xs font-medium text-zinc-500">
                  Na Produção Agora
                </p>
                <p className="font-mono-num mt-1 text-2xl font-bold text-blue-600">
                  {kpis.inProd} {kpis.inProd === 1 ? 'pedido' : 'pedidos'}
                </p>
              </div>
              <div className="rounded-xl border border-zinc-200 bg-white p-4">
                <p className="text-xs font-medium text-zinc-500">
                  Rolos Abaixo de 250g
                </p>
                <p
                  className={`font-mono-num mt-1 text-2xl font-bold ${
                    kpis.lowStock > 0 ? 'text-amber-600' : 'text-zinc-900'
                  }`}
                >
                  {kpis.lowStock}
                </p>
              </div>
            </div>

            {/* Kanban Board */}
            <div className="kanban-scroll grid grid-cols-1 gap-3 overflow-x-auto pb-4 md:grid-cols-3 xl:grid-cols-6">
              {STATUS_COLUMNS.map((col, idx) => {
                const items = filteredOrders.filter(
                  (o) => o.status === col.key,
                );
                const prevCol = STATUS_COLUMNS[idx - 1];
                const nextCol = STATUS_COLUMNS[idx + 1];
                const draggedOrder =
                  draggedOrderId !== null
                    ? state.orders.find((o) => o.id === draggedOrderId)
                    : undefined;
                const isDropTarget =
                  dragOverColumn === col.key &&
                  draggedOrder !== undefined &&
                  draggedOrder.status !== col.key;

                return (
                  <div
                    key={col.key}
                    onDragOver={(e) => handleColumnDragOver(e, col.key)}
                    onDragLeave={(e) => handleColumnDragLeave(e, col.key)}
                    onDrop={(e) => handleColumnDrop(e, col.key)}
                    className={`flex min-w-[210px] flex-col gap-3 rounded-xl border p-3 transition-colors ${
                      isDropTarget
                        ? 'border-zinc-900 bg-zinc-200/70'
                        : 'border-zinc-200 bg-zinc-100/70'
                    }`}
                  >
                    <div className="flex items-center justify-between px-1">
                      {col.key === 'delivered' ? (
                        <button
                          type="button"
                          onClick={() => setDeliveredModalOpen(true)}
                          title="Abrir tabela completa de pedidos entregues"
                          className={`inline-flex items-center gap-1.5 text-xs font-bold tracking-tight transition hover:underline ${col.accentText}`}
                        >
                          <span>
                            {col.label}
                            {deliveredPeriod !== 'all' && (
                              <span className="ml-1 font-normal text-zinc-400">
                                · {deliveredPeriod === '7d' ? '7d' : '30d'}
                              </span>
                            )}
                          </span>
                          <Table2 className="h-3.5 w-3.5 text-teal-600" />
                        </button>
                      ) : (
                        <span
                          className={`text-xs font-bold tracking-tight ${col.accentText}`}
                        >
                          {col.label}
                        </span>
                      )}
                      <span className="font-mono-num text-xs font-semibold text-zinc-500">
                        {items.length}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col gap-2.5">
                      {items.length === 0 ? (
                        <div
                          className={`rounded-lg border border-dashed py-8 text-center text-xs transition-colors ${
                            isDropTarget
                              ? 'border-zinc-500 bg-white/60 font-medium text-zinc-700'
                              : 'border-transparent text-zinc-400'
                          }`}
                        >
                          {isDropTarget ? (
                            'Soltar pedido aqui'
                          ) : col.key === 'delivered' &&
                            hiddenDeliveredCount > 0 ? (
                            <div className="space-y-1.5">
                              <p>
                                Nenhum entregue nos últimos{' '}
                                {deliveredPeriod === '7d' ? '7' : '30'} dias
                              </p>
                              <button
                                type="button"
                                onClick={() => setDeliveredModalOpen(true)}
                                className="font-medium text-teal-700 underline hover:text-teal-900"
                              >
                                Ver todos ({hiddenDeliveredCount})
                              </button>
                            </div>
                          ) : (
                            'Nenhum pedido'
                          )}
                        </div>
                      ) : (
                        items.map((o) => {
                          const cust = state.customers.find(
                            (c) => c.id === o.customerId,
                          );
                          const fil = state.filaments.find(
                            (f) => f.id === o.filamentId,
                          );
                          const pri = state.printers.find(
                            (p) => p.id === o.printerId,
                          );
                          const totalG = o.weightG * o.quantity;
                          const remainingPay = Math.max(
                            0,
                            o.totalPrice - (o.depositPaid || 0),
                          );
                          const isDragging = draggedOrderId === o.id;

                          return (
                            <div
                              key={o.id}
                              draggable
                              onDragStart={(e) => handleDragStart(e, o.id)}
                              onDragEnd={handleDragEnd}
                              className={`cursor-grab space-y-2.5 rounded-lg border border-zinc-200 bg-white p-3 transition active:cursor-grabbing ${
                                isDragging
                                  ? 'scale-[0.98] opacity-45 shadow-none'
                                  : 'hover:border-zinc-300'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-mono-num inline-flex items-center gap-1 font-semibold text-zinc-400">
                                  <GripVertical className="h-3.5 w-3.5 text-zinc-300" />
                                  {o.code} · {o.salesChannel}
                                </span>
                                <span className="font-mono-num font-bold text-emerald-600">
                                  {formatBRL(o.totalPrice)}
                                </span>
                              </div>

                              <div>
                                <p className="text-sm font-semibold leading-snug text-zinc-900">
                                  {o.partName}{' '}
                                  <span className="font-mono-num font-normal text-zinc-500">
                                    ({o.quantity}x)
                                  </span>
                                </p>
                                <p className="text-xs text-zinc-500">
                                  {cust ? cust.name : 'Cliente avulso'}
                                </p>
                                {getSafeExternalUrl(o.source) && (
                                  <a
                                    href={getSafeExternalUrl(o.source)!}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:underline"
                                  >
                                    <ExternalLink className="h-3 w-3 shrink-0" />
                                    Source do modelo
                                  </a>
                                )}
                              </div>

                              {fil && (
                                <div className="flex items-center gap-1.5 text-xs text-zinc-600">
                                  <span
                                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-zinc-300"
                                    style={{ backgroundColor: fil.hexColor }}
                                  />
                                  <span className="truncate">
                                    {fil.material} {fil.colorName} ·{' '}
                                    <span className="font-mono-num">
                                      {totalG}g
                                    </span>
                                  </span>
                                </div>
                              )}

                              <div className="flex items-center justify-between text-[11px] text-zinc-500">
                                <span className="truncate">
                                  {pri ? pri.name : ''}
                                </span>
                                <span className="font-mono-num shrink-0">
                                  {remainingPay > 0
                                    ? `Falta ${formatBRL(remainingPay)}`
                                    : 'Pago 100%'}
                                </span>
                              </div>

                              {o.failedWeightG > 0 && (
                                <div className="rounded bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700">
                                  Perda falha:{' '}
                                  <span className="font-mono-num">
                                    {o.failedWeightG}g
                                  </span>
                                </div>
                              )}

                              {o.closed_at && (
                                <div className="font-mono-num text-[11px] font-medium text-teal-700">
                                  Entregue em {formatDateTimeBR(o.closed_at)}
                                </div>
                              )}

                              {o.notes && (
                                <button
                                  type="button"
                                  onClick={() => handleEditNotes(o)}
                                  title="Editar observações do pedido"
                                  className="w-full rounded-md border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-left text-[11px] leading-relaxed text-zinc-600 transition hover:border-zinc-300 hover:bg-zinc-100/70"
                                >
                                  <span className="line-clamp-3 whitespace-pre-line">
                                    {o.notes}
                                  </span>
                                </button>
                              )}

                              <div className="flex flex-wrap items-center justify-between gap-1 border-t border-zinc-100 pt-2">
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => setQuoteOrderId(o.id)}
                                    title="Orçamento WhatsApp / PDF"
                                    className="inline-flex items-center gap-1 rounded border border-zinc-200 px-2 py-1 text-[11px] font-medium text-zinc-700 transition hover:bg-zinc-50"
                                  >
                                    <FileText className="h-3 w-3" />
                                    Orçamento
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleEditNotes(o)}
                                    title={o.notes ? 'Editar notas' : 'Adicionar notas'}
                                    className={`inline-flex items-center rounded border p-1 transition ${
                                      o.notes
                                        ? 'border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100'
                                        : 'border-zinc-200 text-zinc-500 hover:bg-zinc-50'
                                    }`}
                                  >
                                    <StickyNote className="h-3 w-3" />
                                  </button>
                                  {o.status === 'printing' && (
                                    <button
                                      type="button"
                                      onClick={() => handleReportFailure(o)}
                                      className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-50 px-2 py-1 text-[11px] font-medium text-red-600 transition hover:bg-red-100"
                                    >
                                      <AlertTriangle className="h-3 w-3" />
                                      Falha
                                    </button>
                                  )}
                                </div>

                                <div className="flex items-center gap-1">
                                  {prevCol && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleMoveOrder(o.id, prevCol.key)
                                      }
                                      title={`Voltar para ${prevCol.label}`}
                                      className="rounded border border-zinc-200 p-1 text-zinc-500 transition hover:bg-zinc-50"
                                    >
                                      <ArrowLeft className="h-3 w-3" />
                                    </button>
                                  )}
                                  {nextCol && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleMoveOrder(o.id, nextCol.key)
                                      }
                                      className="inline-flex items-center gap-1 rounded bg-zinc-900 px-2 py-1 text-[11px] font-medium text-white transition hover:bg-zinc-800 whitespace-nowrap"
                                    >
                                      Avançar
                                      <ArrowRight className="h-3 w-3" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteOrder(o)}
                                    title="Excluir pedido"
                                    className="rounded p-1 text-zinc-400 transition hover:text-red-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB: FILAMENTS */}
        {currentTab === 'filaments' && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
                  Estoque de Filamentos &amp; Resinas
                </h1>
                <p className="text-sm text-zinc-500">
                  Controle de rolos abertos e alerta automático abaixo de 250g.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFilamentModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                Novo Rolo / Frasco
              </button>
            </div>

            {state.filaments.length === 0 ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
                <p className="text-sm font-medium text-zinc-700">
                  Nenhum material cadastrado ainda.
                </p>
                <button
                  type="button"
                  onClick={() => setFilamentModalOpen(true)}
                  className="mt-3 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                >
                  Adicionar Primeiro Rolo
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3 lg:grid-cols-4">
                {state.filaments.map((f) => {
                  const pct = Math.max(
                    0,
                    Math.min(
                      100,
                      Math.round((f.weightCurrent / f.weightInitial) * 100),
                    ),
                  );
                  const isLow = f.active && f.weightCurrent <= 250;
                  const costG = (f.pricePaid / f.weightInitial).toFixed(3);

                  return (
                    <div
                      key={f.id}
                      className={`space-y-3 rounded-xl border border-zinc-200 bg-white p-4 ${
                        !f.active ? 'opacity-50' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-4 w-4 shrink-0 rounded-full border border-zinc-300"
                            style={{ backgroundColor: f.hexColor }}
                          />
                          <div>
                            <h3 className="text-sm font-bold leading-tight text-zinc-900">
                              {f.material} {f.colorName}
                            </h3>
                            <p className="text-xs text-zinc-500">
                              {f.brand} ·{' '}
                              <span className="font-mono-num">
                                R$ {costG}/g
                              </span>
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {isLow && (
                            <span className="text-xs font-semibold text-red-600">
                              Acabando
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              handleDeleteFilament(
                                f.id,
                                `${f.material} ${f.colorName}`,
                              )
                            }
                            title="Excluir filamento"
                            className="rounded p-1 text-zinc-400 transition hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="font-mono-num flex justify-between text-xs font-medium text-zinc-700">
                          <span>
                            {f.weightCurrent}g / {f.weightInitial}g
                          </span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-100">
                          <div
                            className={`h-full transition-all ${
                              isLow ? 'bg-red-500' : 'bg-zinc-900'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            handleCalibrateFilament(
                              f.id,
                              `${f.material} ${f.colorName}`,
                              f.weightCurrent,
                            )
                          }
                          className="flex-1 rounded-md border border-zinc-200 py-1.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50"
                        >
                          Ajustar Balança
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleFilamentActive(f.id)}
                          className="rounded-md border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-500 transition hover:bg-zinc-50"
                        >
                          {f.active ? 'Arquivar' : 'Reativar'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB: PRINTERS */}
        {currentTab === 'printers' && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
                  Parque de Impressoras
                </h1>
                <p className="text-sm text-zinc-500">
                  Consumo elétrico (Watts) e taxa de depreciação/manutenção por
                  hora.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPrinterModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                Nova Impressora
              </button>
            </div>

            {state.printers.length === 0 ? (
              <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
                <p className="text-sm font-medium text-zinc-700">
                  Nenhuma impressora cadastrada.
                </p>
                <button
                  type="button"
                  onClick={() => setPrinterModalOpen(true)}
                  className="mt-3 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                >
                  Cadastrar Impressora
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {state.printers.map((p) => (
                  <div
                    key={p.id}
                    className="space-y-3 rounded-xl border border-zinc-200 bg-white p-4"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-base font-bold text-zinc-900">
                          {p.name}
                        </h3>
                        <p className="text-xs text-zinc-500">{p.model}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeletePrinter(p.id, p.name)}
                        title="Remover impressora"
                        className="rounded p-1 text-zinc-400 transition hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="flex justify-between text-xs text-zinc-600">
                      <span>
                        Potência:{' '}
                        <strong className="font-mono-num text-zinc-900">
                          {p.watts}W
                        </strong>
                      </span>
                      <span>
                        Depreciação:{' '}
                        <strong className="font-mono-num text-zinc-900">
                          {formatBRL(p.depreciationPerHour)}/h
                        </strong>
                      </span>
                    </div>
                    <select
                      value={p.status}
                      onChange={(e) =>
                        handleChangePrinterStatus(
                          p.id,
                          e.target.value as PrinterStatus,
                        )
                      }
                      className="w-full rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-base font-medium text-zinc-800 focus:border-zinc-900 focus:outline-none"
                    >
                      <option value="idle">Livre / Disponível</option>
                      <option value="printing">Imprimindo</option>
                      <option value="maintenance">Em Manutenção</option>
                    </select>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* TAB: CUSTOMERS */}
        {currentTab === 'customers' && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
                  Clientes
                </h1>
                <p className="text-sm text-zinc-500">
                  Histórico de contatos e acesso rápido ao WhatsApp.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCustomerModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                Novo Cliente
              </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                  <tr>
                    <th className="px-4 py-3">Nome</th>
                    <th className="px-4 py-3">WhatsApp</th>
                    <th className="px-4 py-3">Cidade / Obs.</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {state.customers.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-8 text-center text-xs text-zinc-400"
                      >
                        Nenhum cliente cadastrado.
                      </td>
                    </tr>
                  ) : (
                    state.customers.map((c) => {
                      const cleanPhone = (c.whatsapp || '').replace(/\D/g, '');
                      return (
                        <tr key={c.id} className="hover:bg-zinc-50/60">
                          <td className="px-4 py-3 font-medium text-zinc-900">
                            {c.name}
                          </td>
                          <td className="font-mono-num px-4 py-3">
                            {cleanPhone ? (
                              <a
                                href={`https://wa.me/55${cleanPhone}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-emerald-600 hover:underline"
                              >
                                {c.whatsapp}
                              </a>
                            ) : (
                              <span className="text-zinc-400">-</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-zinc-500">
                            {c.notes || '-'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomer(c.id, c.name)}
                              className="text-xs text-zinc-400 transition hover:text-red-600"
                            >
                              Excluir
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB: SETTINGS */}
        {currentTab === 'settings' && (
          <section className="space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-zinc-900">
                Parâmetros de Cálculo
              </h1>
              <p className="text-sm text-zinc-500">
                Defina os valores base da sua região e oficina.
              </p>
            </div>

            <div className="max-w-xl rounded-xl border border-zinc-200 bg-white p-6">
              <form onSubmit={handleSaveSettings} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-700">
                      Tarifa Energia (R$/kWh)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      required
                      value={kwhInput}
                      onChange={(e) => setKwhInput(Number(e.target.value))}
                      className="font-mono-num w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-700">
                      Perda / Suporte (%)
                    </label>
                    <input
                      type="number"
                      step="1"
                      min={0}
                      required
                      value={wasteInput}
                      onChange={(e) => setWasteInput(Number(e.target.value))}
                      className="font-mono-num w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-700">
                      Hora Pós-Proc. (R$)
                    </label>
                    <input
                      type="number"
                      step="1"
                      min={0}
                      required
                      value={laborInput}
                      onChange={(e) => setLaborInput(Number(e.target.value))}
                      className="font-mono-num w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-800"
                  >
                    Salvar Configurações
                  </button>
                  <button
                    type="button"
                    onClick={handleResetDemoData}
                    className="text-xs font-medium text-red-600 hover:underline"
                  >
                    Resetar para dados de exemplo
                  </button>
                </div>
              </form>
            </div>

            <div className="max-w-xl rounded-xl border border-zinc-200 bg-white p-6">
              <h2 className="text-base font-bold text-zinc-900">
                Backup de Dados (JSON)
              </h2>
              <p className="mt-1 text-xs text-zinc-500">
                Exporte seus pedidos, filamentos, impressoras e clientes ou
                restaure um arquivo salvo anteriormente.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleExportBackup}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  Exportar Backup
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 whitespace-nowrap">
                  <Upload className="h-3.5 w-3.5" />
                  Importar Backup
                  <input
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={handleImportBackup}
                  />
                </label>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Modals */}
      <OrderModal
        open={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        customers={state.customers}
        filaments={state.filaments}
        printers={state.printers}
        settings={state.settings}
        onCreateOrder={handleCreateOrder}
        onWarn={(msg) => showToast(msg, 'warn')}
      />

      <FilamentModal
        open={filamentModalOpen}
        onClose={() => setFilamentModalOpen(false)}
        onSave={handleSaveFilament}
      />

      <PrinterModal
        open={printerModalOpen}
        onClose={() => setPrinterModalOpen(false)}
        onSave={handleSavePrinter}
      />

      <CustomerModal
        open={customerModalOpen}
        onClose={() => setCustomerModalOpen(false)}
        onSave={handleSaveCustomer}
      />

      <QuoteModal
        order={quoteOrder}
        customer={
          quoteOrder
            ? state.customers.find((c) => c.id === quoteOrder.customerId)
            : undefined
        }
        filament={
          quoteOrder
            ? state.filaments.find((f) => f.id === quoteOrder.filamentId)
            : undefined
        }
        onClose={() => setQuoteOrderId(null)}
        onCopySuccess={() => showToast('Mensagem copiada para o WhatsApp!')}
      />

      <ActionDialog
        config={dialogConfig}
        onClose={() => setDialogConfig(null)}
      />

      <DeliveredOrdersModal
        open={deliveredModalOpen}
        onClose={() => setDeliveredModalOpen(false)}
        orders={state.orders}
        customers={state.customers}
        filaments={state.filaments}
        onOpenQuote={(orderId) => setQuoteOrderId(orderId)}
        onEditNotes={(order) => handleEditNotes(order)}
        onReopenOrder={(orderId) => handleMoveOrder(orderId, 'ready')}
        onDeleteOrder={(order) => handleDeleteOrder(order)}
      />
    </div>
  );
}
