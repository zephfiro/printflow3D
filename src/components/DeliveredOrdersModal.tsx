import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  RotateCcw,
  Search,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { Customer, Filament, Order } from '../types';
import { formatBRL, formatDateTimeBR, getSafeExternalUrl } from '../utils/erp';

interface DeliveredOrdersModalProps {
  open: boolean;
  onClose: () => void;
  orders: Order[];
  customers: Customer[];
  filaments: Filament[];
  onOpenQuote: (orderId: number) => void;
  onEditNotes: (order: Order) => void;
  onReopenOrder: (orderId: number) => void;
  onDeleteOrder: (order: Order) => void;
}

const PAGE_SIZE = 10;

export const DeliveredOrdersModal: React.FC<DeliveredOrdersModalProps> = ({
  open,
  onClose,
  orders,
  customers,
  filaments,
  onOpenQuote,
  onEditNotes,
  onReopenOrder,
  onDeleteOrder,
}) => {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (open) {
      setPage(1);
    }
  }, [open]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  const deliveredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders
      .filter((o) => o.status === 'delivered')
      .filter((o) => {
        if (!q) return true;
        const cust = customers.find((c) => c.id === o.customerId);
        return (
          o.code.toLowerCase().includes(q) ||
          o.partName.toLowerCase().includes(q) ||
          (o.notes?.toLowerCase().includes(q) ?? false) ||
          (cust?.name.toLowerCase().includes(q) ?? false) ||
          o.salesChannel.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const ta = new Date(a.closed_at || a.createdAt).getTime();
        const tb = new Date(b.closed_at || b.createdAt).getTime();
        return tb - ta;
      });
  }, [orders, customers, search]);

  const totalPages = Math.max(1, Math.ceil(deliveredOrders.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const paginatedOrders = deliveredOrders.slice(startIdx, startIdx + PAGE_SIZE);

  const totalDeliveredValue = useMemo(
    () =>
      deliveredOrders.reduce((acc, o) => acc + Number(o.totalPrice || 0), 0),
    [deliveredOrders],
  );

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-zinc-900">
              Todos os Pedidos Entregues
            </h3>
            <p className="text-xs text-zinc-500">
              <span className="font-mono-num font-semibold text-zinc-700">
                {deliveredOrders.length}
              </span>{' '}
              {deliveredOrders.length === 1 ? 'pedido' : 'pedidos'} · Total:{' '}
              <span className="font-mono-num font-semibold text-emerald-700">
                {formatBRL(totalDeliveredValue)}
              </span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filtrar por código, peça, cliente..."
                className="w-56 rounded-lg border border-zinc-200 bg-white py-1.5 pl-8 pr-3 text-base text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none sm:w-64"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="rounded-md p-1.5 text-zinc-400 transition hover:bg-zinc-100 hover:text-zinc-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Table Body */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Código</th>
                <th className="px-4 py-3">Peça / Qtd.</th>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Material</th>
                <th className="px-4 py-3 whitespace-nowrap">Canal</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">
                  Valor
                </th>
                <th className="px-4 py-3 whitespace-nowrap">Entregue em</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">
                  Ações
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {paginatedOrders.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center text-xs text-zinc-400"
                  >
                    Nenhum pedido entregue encontrado.
                  </td>
                </tr>
              ) : (
                paginatedOrders.map((o) => {
                  const cust = customers.find((c) => c.id === o.customerId);
                  const fil = filaments.find((f) => f.id === o.filamentId);
                  const totalG = o.weightG * o.quantity;
                  const deliveredAt = formatDateTimeBR(
                    o.closed_at || o.createdAt,
                  );

                  return (
                    <tr key={o.id} className="hover:bg-zinc-50/70">
                      <td className="font-mono-num px-4 py-2.5 text-xs font-semibold text-zinc-500 whitespace-nowrap">
                        {o.code}
                      </td>
                      <td className="px-4 py-2.5">
                        <div>
                          <span className="font-medium text-zinc-900">
                            {o.partName}
                          </span>{' '}
                          <span className="font-mono-num text-xs text-zinc-500">
                            ({o.quantity}x)
                          </span>
                        </div>
                        {o.notes && (
                          <p className="mt-0.5 max-w-[260px] truncate text-xs text-zinc-500" title={o.notes}>
                            {o.notes}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-zinc-700">
                        {cust ? cust.name : 'Cliente avulso'}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-zinc-600">
                        {fil ? (
                          <div className="flex items-center gap-1.5">
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full border border-zinc-300"
                              style={{ backgroundColor: fil.hexColor }}
                            />
                            <span className="truncate max-w-[140px]">
                              {fil.material} {fil.colorName}
                            </span>
                            <span className="font-mono-num text-zinc-400">
                              · {totalG}g
                            </span>
                          </div>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-zinc-600 whitespace-nowrap">
                        {o.salesChannel}
                      </td>
                      <td className="font-mono-num px-4 py-2.5 text-right text-xs font-bold text-emerald-600 whitespace-nowrap">
                        {formatBRL(o.totalPrice)}
                      </td>
                      <td className="font-mono-num px-4 py-2.5 text-xs text-teal-700 whitespace-nowrap">
                        {deliveredAt || '-'}
                      </td>
                      <td className="px-4 py-2.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {getSafeExternalUrl(o.source) && (
                            <a
                              href={getSafeExternalUrl(o.source)!}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Abrir link do modelo (Source)"
                              className="rounded border border-zinc-200 p-1.5 text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => onEditNotes(o)}
                            title={o.notes ? 'Editar notas' : 'Adicionar notas'}
                            className={`rounded border p-1.5 transition hover:bg-zinc-100 ${
                              o.notes
                                ? 'border-amber-200 bg-amber-50 text-amber-700'
                                : 'border-zinc-200 text-zinc-600'
                            }`}
                          >
                            <StickyNote className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenQuote(o.id)}
                            title="Ver Orçamento / Resumo"
                            className="rounded border border-zinc-200 p-1.5 text-zinc-600 transition hover:bg-zinc-100"
                          >
                            <FileText className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onReopenOrder(o.id)}
                            title="Retornar para Pronto"
                            className="rounded border border-zinc-200 p-1.5 text-zinc-600 transition hover:bg-zinc-100"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteOrder(o)}
                            title="Excluir pedido"
                            className="rounded p-1.5 text-zinc-400 transition hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 bg-zinc-50 px-6 py-3 text-xs text-zinc-600">
          <span className="font-mono-num">
            {deliveredOrders.length === 0
              ? '0 registros'
              : `Mostrando ${startIdx + 1}–${Math.min(
                  startIdx + PAGE_SIZE,
                  deliveredOrders.length,
                )} de ${deliveredOrders.length}`}
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 font-medium text-zinc-700 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Anterior
            </button>

            <span className="font-mono-num px-2 font-medium text-zinc-700">
              Página {safePage} de {totalPages}
            </span>

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 font-medium text-zinc-700 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Próxima
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
