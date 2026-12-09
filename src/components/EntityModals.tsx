import React, { useState } from 'react';
import { X } from 'lucide-react';

interface FilamentModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: {
    brand: string;
    material: string;
    colorName: string;
    hexColor: string;
    weightInitial: number;
    pricePaid: number;
  }) => void;
}

export const FilamentModal: React.FC<FilamentModalProps> = ({
  open,
  onClose,
  onSave,
}) => {
  const [brand, setBrand] = useState('');
  const [material, setMaterial] = useState('PLA');
  const [colorName, setColorName] = useState('');
  const [hexColor, setHexColor] = useState('#18181b');
  const [weightInitial, setWeightInitial] = useState(1000);
  const [pricePaid, setPricePaid] = useState(115);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      brand: brand.trim(),
      material: material.trim(),
      colorName: colorName.trim(),
      hexColor,
      weightInitial,
      pricePaid,
    });
    setBrand('');
    setMaterial('PLA');
    setColorName('');
    setHexColor('#18181b');
    setWeightInitial(1000);
    setPricePaid(115);
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-zinc-900">
            Novo Filamento / Resina
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Marca *
              </label>
              <input
                type="text"
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Ex: 3D Lab, Voolt"
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Material *
              </label>
              <select
                required
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              >
                <option value="PLA">PLA</option>
                <option value="PETG">PETG</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Cor *
              </label>
              <input
                type="text"
                required
                value={colorName}
                onChange={(e) => setColorName(e.target.value)}
                placeholder="Ex: Preto Fosco"
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Amostra
              </label>
              <input
                type="color"
                value={hexColor}
                onChange={(e) => setHexColor(e.target.value)}
                className="h-10 w-full cursor-pointer rounded-md border border-zinc-300 p-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Peso Inicial (g/ml)
              </label>
              <input
                type="number"
                min={50}
                required
                value={weightInitial}
                onChange={(e) => setWeightInitial(Number(e.target.value))}
                className="font-mono-num w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Valor Pago (R$)
              </label>
              <input
                type="number"
                step="0.01"
                min={1}
                required
                value={pricePaid}
                onChange={(e) => setPricePaid(Number(e.target.value))}
                className="font-mono-num w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-zinc-900 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800"
          >
            Adicionar ao Estoque
          </button>
        </form>
      </div>
    </div>
  );
};

interface PrinterModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: {
    name: string;
    model: string;
    watts: number;
    depreciationPerHour: number;
  }) => void;
}

export const PrinterModal: React.FC<PrinterModalProps> = ({
  open,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [model, setModel] = useState('');
  const [watts, setWatts] = useState(150);
  const [depreciationPerHour, setDepreciationPerHour] = useState(1.5);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name: name.trim(),
      model: model.trim(),
      watts,
      depreciationPerHour,
    });
    setName('');
    setModel('');
    setWatts(150);
    setDepreciationPerHour(1.5);
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-zinc-900">Nova Impressora 3D</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700">
              Apelido *
            </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ex: Bambu A1 #02"
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-700">
                Modelo *
              </label>
              <input
                type="text"
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="Ex: Bambu Lab A1 Combo"
                className="w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">
                  Consumo Médio (W)
                </label>
                <input
                  type="number"
                  min={10}
                  required
                  value={watts}
                  onChange={(e) => setWatts(Number(e.target.value))}
                  className="font-mono-num w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700">
                  Depreciação/hora (R$)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  required
                  value={depreciationPerHour}
                  onChange={(e) => setDepreciationPerHour(Number(e.target.value))}
                  className="font-mono-num w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
                />
              </div>
            </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-zinc-900 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800"
          >
            Salvar Impressora
          </button>
        </form>
      </div>
    </div>
  );
};

interface CustomerModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: { name: string; whatsapp: string; notes: string }) => void;
}

export const CustomerModal: React.FC<CustomerModalProps> = ({
  open,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [notes, setNotes] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name: name.trim(),
      whatsapp: whatsapp.trim(),
      notes: notes.trim(),
    });
    setName('');
    setWhatsapp('');
    setNotes('');
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-zinc-200 bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-zinc-900">Novo Cliente</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-md p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700">
              Nome *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700">
              WhatsApp (somente números)
            </label>
            <input
              type="text"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="11999999999"
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-zinc-700">
              Cidade / Observações
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="São Paulo - SP"
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-base focus:border-zinc-900 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-zinc-900 py-2.5 text-sm font-semibold text-white transition hover:bg-zinc-800"
          >
            Cadastrar Cliente
          </button>
        </form>
      </div>
    </div>
  );
};
