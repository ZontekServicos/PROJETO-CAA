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
