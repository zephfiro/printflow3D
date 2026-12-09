import React from 'react';
import { Copy, Printer as PrinterIcon, X } from 'lucide-react';
import { Customer, Filament, Order, STATUS_COLUMNS } from '../types';
import { formatBRL, formatDateTimeBR } from '../utils/erp';

interface QuoteModalProps {
  order: Order | null;
  customer?: Customer;
  filament?: Filament;
  onClose: () => void;
  onCopySuccess: () => void;
}

export const QuoteModal: React.FC<QuoteModalProps> = ({
  order,
  customer,
  filament,
  onClose,
  onCopySuccess,
}) => {
  if (!order) return null;

  const statusLabel =
    STATUS_COLUMNS.find((s) => s.key === order.status)?.label || order.status;
  const remaining = Math.max(0, order.totalPrice - (order.depositPaid || 0));

  const copyWhatsAppQuote = () => {
    const msg = [
      `*Resumo do Pedido ${order.code}*`,
      `Cliente: ${customer ? customer.name : '-'}`,
      `Status: *${statusLabel}*`,
      `--------------------------`,
      `Peça: ${order.quantity}x ${order.partName}`,
      `Material: ${filament ? `${filament.material} ${filament.colorName}` : '-'}`,
      order.dueDate
        ? `Previsão: ${order.dueDate.split('-').reverse().join('/')}`
        : null,
      order.closed_at
        ? `Entregue em: ${formatDateTimeBR(order.closed_at)}`
        : null,
      `--------------------------`,
      `Valor Total: *${formatBRL(order.totalPrice)}*`,
      order.depositPaid > 0 ? `Sinal pago: ${formatBRL(order.depositPaid)}` : null,
      `Restante a pagar: *${formatBRL(remaining)}*`,
    ]
      .filter(Boolean)
      .join('\n');

    navigator.clipboard.writeText(msg).then(onCopySuccess);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-zinc-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="no-print mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-zinc-900">
            Resumo / Orçamento para Cliente
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-md p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 rounded-lg border border-zinc-200 p-4 text-sm">
          <div className="flex items-center justify-between border-b border-zinc-100 pb-2.5">
            <div>
              <p className="text-base font-bold text-zinc-900">
                Orçamento / Pedido {order.code}
              </p>
              <p className="text-xs text-zinc-500">
                Cliente: {customer ? customer.name : '-'}
              </p>
            </div>
            <span className="text-xs font-semibold text-zinc-700">{statusLabel}</span>
          </div>

          <div className="space-y-1">
            <p className="font-medium text-zinc-900">
              {order.quantity}x {order.partName}
            </p>
            <p className="text-xs text-zinc-500">
              Material:{' '}
              {filament ? `${filament.material} ${filament.colorName}` : '-'}
            </p>
            {order.dueDate && (
              <p className="text-xs text-zinc-500">
                Previsão de entrega:{' '}
                {order.dueDate.split('-').reverse().join('/')}
              </p>
            )}
            {order.closed_at && (
              <p className="font-mono-num text-xs text-teal-700">
                Entregue em: {formatDateTimeBR(order.closed_at)}
              </p>
            )}
          </div>

          <div className="space-y-1.5 border-t border-zinc-100 pt-2.5">
            <div className="flex justify-between">
              <span className="text-zinc-600">Valor Total</span>
              <span className="font-mono-num font-semibold text-zinc-900">
                {formatBRL(order.totalPrice)}
              </span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>Sinal / Pago</span>
              <span className="font-mono-num">
                - {formatBRL(order.depositPaid || 0)}
              </span>
            </div>
            <div className="flex justify-between border-t border-zinc-100 pt-1.5 text-base font-bold text-zinc-900">
              <span>Restante</span>
              <span className="font-mono-num">{formatBRL(remaining)}</span>
            </div>
          </div>
        </div>

        <div className="no-print mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={copyWhatsAppQuote}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 whitespace-nowrap"
          >
            <Copy className="h-3.5 w-3.5" />
            Copiar p/ WhatsApp
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-zinc-300 px-3 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-50 whitespace-nowrap"
          >
            <PrinterIcon className="h-3.5 w-3.5" />
            Imprimir / Salvar PDF
          </button>
        </div>
      </div>
    </div>
  );
};
