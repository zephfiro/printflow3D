import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

export type ActionDialogConfig =
  | {
      type: 'confirm';
      title: string;
      message: string;
      confirmLabel: string;
      danger?: boolean;
      onConfirm: () => void;
    }
  | {
      type: 'number';
      title: string;
      message: string;
      label: string;
      defaultValue: number;
      min?: number;
      confirmLabel: string;
      onSubmit: (value: number) => void;
    }
  | {
      type: 'textarea';
      title: string;
      message: string;
      label: string;
      placeholder?: string;
      defaultValue: string;
      confirmLabel: string;
      onSubmit: (value: string) => void;
    }
  | null;

interface ActionDialogProps {
  config: ActionDialogConfig;
  onClose: () => void;
}

export const ActionDialog: React.FC<ActionDialogProps> = ({ config, onClose }) => {
  const [inputValue, setInputValue] = useState<string>('');

  useEffect(() => {
    if (config?.type === 'number') {
      setInputValue(String(config.defaultValue));
    } else if (config?.type === 'textarea') {
      setInputValue(config.defaultValue);
    }
  }, [config]);

  if (!config) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (config.type === 'confirm') {
      config.onConfirm();
      onClose();
    } else if (config.type === 'textarea') {
      config.onSubmit(inputValue.trim());
      onClose();
    } else {
      const parsed = Number(inputValue);
      if (!Number.isNaN(parsed) && parsed >= (config.min ?? 0)) {
        config.onSubmit(parsed);
        onClose();
      }
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-base font-bold text-zinc-900">{config.title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-md p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-zinc-600">{config.message}</p>

          {config.type === 'number' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                {config.label}
              </label>
              <input
                type="number"
                autoFocus
                required
                min={config.min ?? 0}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="font-mono-num w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
          )}

          {config.type === 'textarea' && (
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                {config.label}
              </label>
              <textarea
                rows={4}
                autoFocus
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={config.placeholder}
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition ${
                config.type === 'confirm' && config.danger
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-zinc-900 hover:bg-zinc-800'
              }`}
            >
              {config.confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
