import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Customer, Filament, Printer, SALES_CHANNELS, Settings } from '../types';
import { calculateOrderPricing, formatBRL } from '../utils/erp';

interface OrderModalProps {
  open: boolean;
  onClose: () => void;
  customers: Customer[];
  filaments: Filament[];
  printers: Printer[];
  settings: Settings;
  onCreateOrder: (payload: {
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
  }) => void;
  onWarn: (msg: string) => void;
}

export const OrderModal: React.FC<OrderModalProps> = ({
  open,
  onClose,
  customers,
  filaments,
  printers,
  settings,
  onCreateOrder,
  onWarn,
}) => {
  const activeFilaments = filaments.filter((f) => f.active);

  const [customerId, setCustomerId] = useState<string>('');
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [partName, setPartName] = useState('');
  const [quantity, setQuantity] = useState<number>(1);
  const [filamentId, setFilamentId] = useState<number>(activeFilaments[0]?.id ?? 0);
  const [printerId, setPrinterId] = useState<number>(printers[0]?.id ?? 0);
  const [weightG, setWeightG] = useState<number>(65);
  const [printMinutes, setPrintMinutes] = useState<number>(140);
  const [postMinutes, setPostMinutes] = useState<number>(10);
  const [extrasCost, setExtrasCost] = useState<number>(0);
  const [salesChannel, setSalesChannel] = useState<string>('WhatsApp');
  const [channelFeePercent, setChannelFeePercent] = useState<number>(0);
  const [marginPercent, setMarginPercent] = useState<number>(120);
  const [customPrice, setCustomPrice] = useState<string>('');
  const [depositPaid, setDepositPaid] = useState<number>(0);
  const [dueDate, setDueDate] = useState<string>('');
  const [source, setSource] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  useEffect(() => {
    if (open) {
      setFilamentId((prev) =>
        activeFilaments.some((f) => f.id === prev) ? prev : activeFilaments[0]?.id ?? 0,
      );
      setPrinterId((prev) =>
        printers.some((p) => p.id === prev) ? prev : printers[0]?.id ?? 0,
      );
    }
  }, [open, activeFilaments, printers]);

  if (!open) return null;

  const selectedFilament = filaments.find((f) => f.id === filamentId);
  const selectedPrinter = printers.find((p) => p.id === printerId);

  const calc = calculateOrderPricing({
    filament: selectedFilament,
    printer: selectedPrinter,
    settings,
    quantity,
    weightG,
    printMinutes,
    postMinutes,
    extrasCost,
    marginPercent,
    channelFeePercent,
    customPrice: customPrice ? Number(customPrice) : null,
  });

  const handleChannelChange = (value: string) => {
    setSalesChannel(value);
    const ch = SALES_CHANNELS.find((c) => c.value === value);
    if (ch) {
      setChannelFeePercent(ch.fee);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedCustomerId = customerId ? Number(customerId) : null;
    if (!parsedCustomerId && !newCustomerName.trim()) {
      onWarn('Selecione um cliente ou digite o nome do novo cliente.');
      return;
    }

    onCreateOrder({
      customerId: parsedCustomerId,
      newCustomerName: newCustomerName.trim(),
      newCustomerWhatsapp: newCustomerPhone.trim(),
      partName: partName.trim(),
      quantity: Math.max(1, quantity),
      filamentId,
      printerId,
      weightG: Math.max(1, weightG),
      printMinutes: Math.max(1, printMinutes),
      postMinutes: Math.max(0, postMinutes),
      extrasCost: Math.max(0, extrasCost),
      salesChannel,
      channelFeePercent: Math.max(0, channelFeePercent),
      totalCost: Number(calc.cost.toFixed(2)),
      totalPrice: Number(calc.price.toFixed(2)),
      depositPaid: Math.max(0, depositPaid),
      dueDate: dueDate || null,
      source: source.trim() || null,
      notes: notes.trim() || null,
    });

    setCustomerId('');
    setNewCustomerName('');
    setNewCustomerPhone('');
    setPartName('');
    setQuantity(1);
    setWeightG(65);
    setPrintMinutes(140);
    setPostMinutes(10);
    setExtrasCost(0);
    setSalesChannel('WhatsApp');
    setChannelFeePercent(0);
    setMarginPercent(120);
    setCustomPrice('');
    setDepositPaid(0);
    setDueDate('');
    setSource('');
    setNotes('');
  };

  return (
    <div
      className="no-print fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-zinc-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-zinc-900">Novo Pedido + Calculadora 3D</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-md p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Cliente Cadastrado
              </label>
              <select
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
              >
                <option value="">-- Cadastrar novo ao lado --</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div
              className={`grid grid-cols-2 gap-2 transition-opacity ${
                customerId ? 'pointer-events-none opacity-40' : 'opacity-100'
              }`}
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">
                  Novo Cliente
                </label>
                <input
                  type="text"
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  placeholder="Nome"
                  className="w-full rounded-md border border-zinc-300 px-2.5 py-2 text-base focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">
                  WhatsApp
                </label>
                <input
                  type="text"
                  value={newCustomerPhone}
                  onChange={(e) => setNewCustomerPhone(e.target.value)}
                  placeholder="11999999999"
                  className="w-full rounded-md border border-zinc-300 px-2.5 py-2 text-base focus:border-zinc-900 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Nome da Peça / Projeto *
              </label>
              <input
                type="text"
                required
                value={partName}
                onChange={(e) => setPartName(e.target.value)}
                placeholder="Ex: Organizador Gridfinity 4x4"
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Quantidade *
              </label>
              <input
                type="number"
                min={1}
                required
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="font-mono-num w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700">
              Source (link do modelo 3D)
            </label>
            <input
              type="text"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              placeholder="https://makerworld.com/... ou Printables / Drive"
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700">
              Notas / Observações do Pedido
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Bico 0.4mm, suporte árvore, 20% infill, embalagem para presente..."
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Filamento / Resina *
              </label>
              <select
                required
                value={filamentId}
                onChange={(e) => setFilamentId(Number(e.target.value))}
                className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              >
                {activeFilaments.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.material} {f.colorName} ({f.weightCurrent}g)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Impressora *
              </label>
              <select
                required
                value={printerId}
                onChange={(e) => setPrinterId(Number(e.target.value))}
                className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              >
                {printers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.watts}W)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Peso un. (g) *
              </label>
              <input
                type="number"
                min={1}
                required
                value={weightG}
                onChange={(e) => setWeightG(Number(e.target.value))}
                className="font-mono-num w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Tempo Impr. (min) *
              </label>
              <input
                type="number"
                min={1}
                required
                value={printMinutes}
                onChange={(e) => setPrintMinutes(Number(e.target.value))}
                className="font-mono-num w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Pós-Proc. (min)
              </label>
              <input
                type="number"
                min={0}
                value={postMinutes}
                onChange={(e) => setPostMinutes(Number(e.target.value))}
                className="font-mono-num w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Extras (R$)
              </label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={extrasCost}
                onChange={(e) => setExtrasCost(Number(e.target.value))}
                className="font-mono-num w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Canal de Venda
              </label>
              <select
                value={salesChannel}
                onChange={(e) => handleChannelChange(e.target.value)}
                className="w-full rounded-md border border-zinc-300 bg-white px-2.5 py-2 text-base focus:border-zinc-900 focus:outline-none"
              >
                {SALES_CHANNELS.map((ch) => (
                  <option key={ch.value} value={ch.value}>
                    {ch.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Taxa Canal (%)
              </label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={60}
                value={channelFeePercent}
                onChange={(e) => setChannelFeePercent(Number(e.target.value))}
                className="font-mono-num w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Margem Lucro (%)
              </label>
              <input
                type="number"
                min={0}
                value={marginPercent}
                onChange={(e) => setMarginPercent(Number(e.target.value))}
                className="font-mono-num w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Preço Fechado (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={customPrice}
                onChange={(e) => setCustomPrice(e.target.value)}
                placeholder="Automático"
                className="font-mono-num w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Sinal já pago (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={depositPaid}
                onChange={(e) => setDepositPaid(Number(e.target.value))}
                className="font-mono-num w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Prazo de Entrega
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-3.5">
            <div className="mb-2 flex flex-wrap justify-between gap-2 text-xs text-zinc-500">
              <span className="font-mono-num">Material: {formatBRL(calc.matCost)}</span>
              <span className="font-mono-num">
                Energia + Máq.: {formatBRL(calc.energyMachine)}
              </span>
              <span className="font-mono-num">
                Pós + Extras: {formatBRL(calc.laborExtras)}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 border-t border-zinc-200 pt-2.5 text-center">
              <div>
                <p className="text-xs font-medium text-zinc-500">Custo Real</p>
                <p className="font-mono-num text-base font-bold text-zinc-900">
                  {formatBRL(calc.cost)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-500">Preço Venda</p>
                <p className="font-mono-num text-base font-bold text-blue-600">
                  {formatBRL(calc.price)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-zinc-500">Lucro Líquido</p>
                <p
                  className={`font-mono-num text-base font-bold ${
                    calc.profit >= 0 ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  {formatBRL(calc.profit)}
                </p>
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-zinc-900 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800"
          >
            Criar Pedido no Kanban
          </button>
        </form>
      </div>
    </div>
  );
};
