import { useEffect, useRef, useState } from 'react';
import { useStorageStatus } from '../hooks/useStorageStatus';

const MESSAGES = {
  unsaved: {
    title: 'Espaço insuficiente. As alterações não serão salvas ao fechar o app.',
    hint: 'Apague cartões com foto que não usa mais para liberar espaço: o app tenta salvar de novo sozinho.',
  },
  unavailable: {
    title: 'Este navegador não permite salvar. As alterações não serão salvas ao fechar o app.',
    hint: 'Saia do modo anônimo ou permita o armazenamento de dados do site.',
  },
} as const;

/**
 * Red alert shown while changes only live in memory (storage full or
 * unavailable). Renders nothing when everything is persisted.
 */
export default function StorageWarning({ compact = false }: { compact?: boolean }) {
  const { mode } = useStorageStatus();
  if (mode === 'persistent') return null;
  const message = MESSAGES[mode];

  return (
    <div
      role="alert"
      className="flex items-start gap-2.5 px-3 py-2.5"
      style={{ background: '#FEE2E2', borderBottom: '1px solid #FCA5A5', color: '#991B1B' }}
    >
      <span aria-hidden="true" style={{ fontSize: 16, lineHeight: 1.3 }}>⚠️</span>
      <div className="min-w-0">
        <p className="text-sm font-800 leading-snug">{message.title}</p>
        {!compact && <p className="text-xs font-600 mt-0.5 leading-snug">{message.hint}</p>}
      </div>
    </div>
  );
}

/**
 * Blocking alert, shown the moment saving starts to fail (and at startup if
 * the browser cannot save at all). It covers the app until an adult taps
 * "Entendi", so the failure can never go unnoticed; the red banner above
 * then stays until saving works again. A new failure after recovering opens
 * it again.
 */
export function StorageAlertDialog() {
  const { mode } = useStorageStatus();
  const [open, setOpen] = useState(mode !== 'persistent');
  const previous = useRef(mode);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (previous.current === 'persistent' && mode !== 'persistent') setOpen(true);
    if (mode === 'persistent') setOpen(false);
    previous.current = mode;
  }, [mode]);

  useEffect(() => {
    if (open) button.current?.focus();
  }, [open]);

  if (!open || mode === 'persistent') return null;
  const message = MESSAGES[mode];

  return (
    <div
      className="absolute inset-0 z-[70] flex items-center justify-center px-5"
      style={{ background: 'rgba(17, 20, 29, 0.72)' }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="storage-alert-title"
        aria-describedby="storage-alert-hint"
        className="w-full rounded-3xl px-5 py-5 flex flex-col gap-3"
        style={{ background: '#FFFFFF', border: '3px solid #DC2626', color: '#7F1D1D' }}
      >
        <span aria-hidden="true" style={{ fontSize: 36, lineHeight: 1 }}>⚠️</span>
        <h2 id="storage-alert-title" style={{ fontSize: 19, fontWeight: 900, lineHeight: 1.25 }}>
          {message.title}
        </h2>
        <p id="storage-alert-hint" className="text-sm font-600">
          {message.hint}
        </p>
        <button
          ref={button}
          type="button"
          onClick={() => setOpen(false)}
          className="press rounded-2xl text-white font-800"
          style={{ minHeight: 52, background: '#B91C1C', fontSize: 16 }}
        >
          Entendi
        </button>
      </div>
    </div>
  );
}
