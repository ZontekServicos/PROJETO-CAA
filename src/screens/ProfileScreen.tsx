import { useState } from 'react';
import { usePreferences } from '../hooks/usePreferences';
import { setPreference } from '../services/preferences';
import { Icon, type LucideIcon } from '../ui/icons';
import {
  BarChart3,
  Cake,
  FolderTree,
  KeyRound,
  MessageSquarePlus,
} from 'lucide-react';

interface SettingsItem {
  id: string;
  label: string;
  type: 'toggle' | 'select' | 'slider';
  options?: string[];
}

const settingsGroups: { title: string; icon: LucideIcon; items: SettingsItem[] }[] = [
  {
    title: 'Interface',
    icon: Icon.settings,
    items: [
      { id: 'card-size', label: 'Tamanho dos cartões', type: 'select', options: ['Pequeno', 'Normal', 'Grande'] },
      { id: 'text-size', label: 'Tamanho do texto', type: 'select', options: ['Pequeno', 'Normal', 'Grande', 'Muito grande'] },
      { id: 'cols', label: 'Cartões por linha', type: 'select', options: ['2', '3', '4'] },
      { id: 'dark-mode', label: 'Modo escuro', type: 'toggle' },
      { id: 'high-contrast', label: 'Alto contraste', type: 'toggle' },
    ],
  },
  {
    title: 'Comunicação',
    icon: Icon.sound,
    items: [
      { id: 'speak-on-tap', label: 'Falar ao tocar', type: 'toggle' },
      { id: 'auto-read', label: 'Leitura automática', type: 'toggle' },
      { id: 'voice-speed', label: 'Velocidade da voz', type: 'slider' },
      { id: 'volume', label: 'Volume', type: 'slider' },
    ],
  },
  {
    title: 'Interação',
    icon: Icon.interaction,
    items: [
      { id: 'confirm-select', label: 'Confirmar seleção', type: 'toggle' },
      { id: 'animations', label: 'Animações reduzidas', type: 'toggle' },
      { id: 'touch-time', label: 'Tempo de toque (ms)', type: 'select', options: ['100', '300', '500', '800'] },
    ],
  },
];

const caregiverActions: { icon: LucideIcon; label: string; tint: string; ink: string }[] = [
  { icon: Icon.add, label: 'Adicionar cartões', tint: '#DEF7EC', ink: '#065F46' },
  { icon: FolderTree, label: 'Reorganizar categorias', tint: '#DBEAFE', ink: '#1D4ED8' },
  { icon: MessageSquarePlus, label: 'Criar frases', tint: '#F3E8FF', ink: '#6B21A8' },
  { icon: BarChart3, label: 'Ver estatísticas de uso', tint: '#FEF3C7', ink: '#92400E' },
  { icon: Icon.settings, label: 'Configurar preferências', tint: '#EEF1FE', ink: '#4F6EF7' },
];

interface ToggleState { [key: string]: boolean; }
interface SliderState { [key: string]: number; }

export default function ProfileScreen() {
  const [toggles, setToggles] = useState<ToggleState>({
    'auto-read': false,
    'dark-mode': false,
    'high-contrast': false,
    'confirm-select': false,
    animations: false,
  });

  const [sliders, setSliders] = useState<SliderState>({
    'voice-speed': 70,
    volume: 80,
  });

  const [activeSection, setActiveSection] = useState<'profile' | 'settings' | 'caregiver'>('profile');

  const prefs = usePreferences();

  // Real, persisted preferences are read/written here; the remaining rows are
  // still local placeholders for the caregiver area to build on.
  const isToggleOn = (id: string) =>
    id === 'speak-on-tap' ? prefs.speakOnTap : Boolean(toggles[id]);

  const handleToggle = (id: string) => {
    if (id === 'speak-on-tap') {
      setPreference('speakOnTap', !prefs.speakOnTap);
      return;
    }
    setToggles((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--surface-sunken)' }}>
      <div className="bg-white" style={{ borderBottom: '1px solid var(--hairline)' }}>
        <div
          className="flex flex-col items-center py-7 px-6"
          style={{ background: 'linear-gradient(145deg, #4F6EF7 0%, #7C3AED 100%)' }}
        >
          <div
            className="flex items-center justify-center rounded-full border-4 border-white mb-3"
            style={{ width: 76, height: 76, background: '#EEF1FE', boxShadow: 'var(--shadow-raised)' }}
          >
            <span style={{ fontSize: 40 }}>🧑</span>
          </div>
          <h2 className="font-800 text-white text-xl">João Silva</h2>
          <p className="text-white text-sm font-500 mt-0.5" style={{ opacity: 0.85 }}>Usuário principal</p>
          <button
            type="button"
            disabled
            aria-label="Editar perfil (indisponível nesta versão)"
            className="mt-3 flex items-center gap-1.5 px-4 py-1.5 rounded-xl font-700 text-sm"
            style={{ background: 'rgba(255,255,255,0.18)', color: 'white', border: '1px solid rgba(255,255,255,0.3)' }}
          >
            <Icon.edit size={14} strokeWidth={2.2} aria-hidden="true" />
            Editar perfil
          </button>
        </div>

        <div className="flex" style={{ borderBottom: '1px solid var(--hairline)' }}>
          {([
            { id: 'profile', label: 'Perfil' },
            { id: 'settings', label: 'Acessibilidade' },
            { id: 'caregiver', label: 'Cuidador' },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id)}
              className="flex-1 py-3 text-sm font-700 transition-colors"
              style={{
                borderBottom: `2px solid ${activeSection === tab.id ? 'var(--color-primary)' : 'transparent'}`,
                color: activeSection === tab.id ? 'var(--color-primary)' : 'var(--ink-faint)',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        {activeSection === 'profile' && (
          <div className="flex flex-col gap-2.5">
            {[
              { icon: Icon.mail, label: 'E-mail', value: 'joao@email.com' },
              { icon: Cake, label: 'Idade', value: '12 anos' },
              { icon: Icon.profile, label: 'Responsável', value: 'Maria Silva' },
            ].map((item) => {
              const RowIcon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-3 bg-white rounded-2xl px-4 py-3.5"
                  style={{ border: '1px solid var(--hairline)' }}
                >
                  <div
                    className="flex items-center justify-center rounded-xl flex-shrink-0"
                    style={{ width: 42, height: 42, background: '#EEF1FE', color: 'var(--color-primary)' }}
                  >
                    <RowIcon size={19} strokeWidth={2.2} aria-hidden="true" />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs font-600" style={{ color: 'var(--ink-faint)' }}>{item.label}</p>
                    <p className="font-700 text-sm mt-0.5" style={{ color: 'var(--ink)' }}>{item.value}</p>
                  </div>
                  <Icon.next size={18} strokeWidth={2} style={{ color: '#CBD3E0' }} aria-hidden="true" />
                </div>
              );
            })}

            <button
              type="button"
              className="w-full flex items-center justify-center gap-2 rounded-2xl py-3.5 font-700 text-sm mt-1"
              style={{ background: '#FDECEC', color: '#B42318' }}
            >
              <Icon.logout size={17} strokeWidth={2.2} aria-hidden="true" />
              Sair da conta
            </button>
          </div>
        )}

        {activeSection === 'settings' && (
          <div className="flex flex-col gap-3.5">
            {settingsGroups.map((group) => {
              const GroupIcon = group.icon;
              return (
                <div
                  key={group.title}
                  className="bg-white rounded-2xl overflow-hidden"
                  style={{ border: '1px solid var(--hairline)' }}
                >
                  <div className="flex items-center gap-2 px-4 py-3" style={{ borderBottom: '1px solid var(--hairline)' }}>
                    <GroupIcon size={17} strokeWidth={2.2} style={{ color: 'var(--color-primary)' }} aria-hidden="true" />
                    <p className="font-800 text-sm" style={{ color: 'var(--ink)' }}>{group.title}</p>
                  </div>
                  <div className="flex flex-col">
                    {group.items.map((item, index) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 px-4 py-3.5"
                        style={{ borderTop: index === 0 ? 'none' : '1px solid var(--hairline)' }}
                      >
                        <span className="flex-1 font-600 text-sm" style={{ color: '#374151' }}>{item.label}</span>
                        {item.type === 'toggle' && (
                          <button
                            type="button"
                            onClick={() => handleToggle(item.id)}
                            className="relative flex-shrink-0 rounded-full transition-colors"
                            style={{
                              width: 46,
                              height: 27,
                              background: isToggleOn(item.id) ? 'var(--color-primary)' : '#D5DAE3',
                            }}
                            aria-checked={isToggleOn(item.id)}
                            role="switch"
                            aria-label={item.label}
                          >
                            <span
                              className="absolute rounded-full bg-white transition-all"
                              style={{
                                top: 3,
                                width: 21,
                                height: 21,
                                left: isToggleOn(item.id) ? 22 : 4,
                                boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
                              }}
                            />
                          </button>
                        )}
                        {item.type === 'select' && (
                          <span className="flex items-center gap-0.5 font-700 text-sm" style={{ color: 'var(--color-primary)' }}>
                            {item.options?.[1]}
                            <Icon.next size={15} strokeWidth={2.2} aria-hidden="true" />
                          </span>
                        )}
                        {item.type === 'slider' && (
                          <div className="flex items-center gap-2" style={{ width: 120 }}>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              value={sliders[item.id] ?? 70}
                              onChange={(e) => setSliders((prev) => ({ ...prev, [item.id]: Number(e.target.value) }))}
                              className="flex-1"
                              style={{ accentColor: 'var(--color-primary)' }}
                              aria-label={item.label}
                            />
                            <span className="text-xs font-700" style={{ color: 'var(--ink-faint)', minWidth: 28 }}>
                              {sliders[item.id] ?? 70}%
                            </span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeSection === 'caregiver' && (
          <div className="flex flex-col gap-2.5">
            <div
              className="flex items-center gap-3 rounded-2xl px-4 py-3.5"
              style={{ background: '#FFF8EC', border: '1px solid #FCE4B6' }}
            >
              <KeyRound size={22} strokeWidth={2.2} style={{ color: '#B45309' }} aria-hidden="true" />
              <div className="flex-1">
                <p className="font-700 text-sm" style={{ color: '#92400E' }}>Área protegida</p>
                <p className="text-xs font-500 mt-0.5" style={{ color: '#B45309' }}>
                  Requer PIN do cuidador para acessar
                </p>
              </div>
            </div>

            {caregiverActions.map((item) => {
              const RowIcon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  disabled
                  aria-label={`${item.label} (indisponível nesta versão)`}
                  className="flex items-center gap-3 bg-white rounded-2xl px-4 py-3.5 text-left"
                  style={{ border: '1px solid var(--hairline)' }}
                >
                  <div
                    className="flex items-center justify-center rounded-xl flex-shrink-0"
                    style={{ width: 42, height: 42, background: item.tint, color: item.ink }}
                  >
                    <RowIcon size={19} strokeWidth={2.2} aria-hidden="true" />
                  </div>
                  <span className="flex-1 font-700 text-sm" style={{ color: 'var(--ink)' }}>{item.label}</span>
                  <Icon.next size={18} strokeWidth={2} style={{ color: '#CBD3E0' }} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
