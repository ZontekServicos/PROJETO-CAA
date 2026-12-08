import { useState } from 'react';
import ReorderPanel from './caregiver/ReorderPanel';
import AnchorsPanel from './caregiver/AnchorsPanel';
import CardCreatorPanel from './caregiver/CardCreatorPanel';
import StorageWarning from '../components/StorageWarning';
import { useStorageStatus } from '../hooks/useStorageStatus';
import { Icon, type LucideIcon } from '../ui/icons';

type Section = 'order' | 'anchors' | 'create';

const SECTIONS: { id: Section; label: string; icon: LucideIcon }[] = [
  { id: 'anchors', label: 'Acesso rápido', icon: Icon.favorite },
  { id: 'order', label: 'Organizar', icon: Icon.drag },
  { id: 'create', label: 'Criar', icon: Icon.add },
];

interface CaregiverScreenProps {
  onClose: () => void;
}

/**
 * Caregiver control panel: the "architect" of the child's environment.
 * Opens over the whole app (covers the bottom navigation) after the
 * hold-to-unlock gate in Profile → Cuidador.
 */
export default function CaregiverScreen({ onClose }: CaregiverScreenProps) {
  const [section, setSection] = useState<Section>('anchors');
  const saved = useStorageStatus().mode === 'persistent';

  return (
    <div
      className="slide-up absolute inset-0 z-40 flex flex-col"
      style={{ background: 'var(--surface-sunken)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Área do cuidador"
    >
      <StorageWarning />
      <div className="bg-surface" style={{ borderBottom: '1px solid var(--hairline)' }}>
        <div className="flex items-center gap-3 px-3 pt-4 pb-3">
          <button
            type="button"
            onClick={onClose}
            className="press flex items-center justify-center rounded-xl flex-shrink-0"
            style={{ width: 42, height: 42, background: 'var(--neutral-soft)', color: 'var(--ink-soft)' }}
            aria-label="Fechar área do cuidador"
          >
            <Icon.back size={20} strokeWidth={2.2} aria-hidden="true" />
          </button>
          <div className="flex-1">
            <h2 className="font-800" style={{ color: 'var(--ink)', fontSize: 19 }}>Área do Cuidador</h2>
            <p className="text-xs font-700" style={{ color: saved ? 'var(--ink-faint)' : '#B91C1C' }}>
              {saved ? 'Mudanças salvas automaticamente' : 'Mudanças NÃO estão sendo salvas'}
            </p>
          </div>
          <span
            className="flex items-center justify-center rounded-xl"
            style={{ width: 42, height: 42, background: '#FFF1D6', color: 'var(--warn-ink)' }}
            aria-hidden="true"
          >
            <Icon.caregiver size={21} strokeWidth={2.2} />
          </span>
        </div>

        <div className="flex mx-3 mb-3 rounded-xl p-1" style={{ background: 'var(--neutral-track)' }} role="tablist">
          {SECTIONS.map((item) => {
            const active = item.id === section;
            const SectionIcon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSection(item.id)}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-700 press"
                style={{
                  background: active ? 'var(--surface)' : 'transparent',
                  color: active ? 'var(--color-primary)' : 'var(--ink-faint)',
                  boxShadow: active ? 'var(--shadow-soft)' : 'none',
                }}
              >
                <SectionIcon size={15} strokeWidth={2.3} aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3" role="tabpanel">
        <div key={section} className="fade-in">
          {section === 'order' && <ReorderPanel />}
          {section === 'anchors' && <AnchorsPanel />}
          {section === 'create' && <CardCreatorPanel />}
        </div>
      </div>
    </div>
  );
}
