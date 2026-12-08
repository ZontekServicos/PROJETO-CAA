import { useState } from 'react';
import { usePreferences } from '../hooks/usePreferences';
import { setPreference } from '../services/preferences';
import { setVoicePitch, setVoiceRate, setVoiceVolume, voiceLimits } from '../services/speechConfigurationService';
import { setCardSize, setDarkMode, setHighContrast } from '../services/appearanceService';
import type { CardSize } from '../types/storage';
import { Icon, type LucideIcon } from '../ui/icons';
import HoldToUnlock from '../components/HoldToUnlock';
import CaregiverScreen from './CaregiverScreen';

interface SettingsItem {
  id: string;
  label: string;
  type: 'toggle' | 'select' | 'slider' | 'card-size';
  options?: string[];
  /** Slider range; defaults to 0–100 step 1. */
  range?: { min: number; max: number; step: number };
}

const settingsGroups: { title: string; icon: LucideIcon; items: SettingsItem[] }[] = [
  {
    title: 'Interface',
    icon: Icon.settings,
    items: [
      { id: 'card-size', label: 'Tamanho dos cartões', type: 'card-size' },
      { id: 'text-size', label: 'Tamanho do texto', type: 'select', options: ['Pequeno', 'Normal', 'Grande', 'Muito grande'] },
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
      { id: 'voice-speed', label: 'Velocidade da voz', type: 'slider', range: voiceLimits.rate },
      { id: 'voice-pitch', label: 'Tom da voz', type: 'slider', range: voiceLimits.pitch },
      { id: 'volume', label: 'Volume', type: 'slider', range: voiceLimits.volume },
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

/** Each size also sets the cards per row (see index.css). */
const CARD_SIZE_OPTIONS: { value: CardSize; label: string; detail: string }[] = [
  { value: 'small', label: 'Pequeno', detail: '4 por linha' },
  { value: 'medium', label: 'Médio', detail: '3 por linha' },
  { value: 'large', label: 'Grande', detail: '2 por linha' },
];

const caregiverFeatures: { icon: LucideIcon; label: string; detail: string }[] = [
  { icon: Icon.favorite, label: 'Acesso rápido', detail: 'Escolha de 6 a 12 cartões urgentes do início' },
  { icon: Icon.drag, label: 'Organizar Principais', detail: 'Defina onde cada cartão fica' },
  { icon: Icon.add, label: 'Criar cartões', detail: 'Com emoji ou foto, em qualquer categoria' },
];

interface ToggleState { [key: string]: boolean; }

/** Device settings (accessibility, voice) and the caregiver area entry. */
export default function SettingsScreen() {
  const [toggles, setToggles] = useState<ToggleState>({
    'auto-read': false,
    'confirm-select': false,
    animations: false,
  });

  const [activeSection, setActiveSection] = useState<'settings' | 'caregiver'>('settings');
  const [caregiverOpen, setCaregiverOpen] = useState(false);

  const prefs = usePreferences();

  // Persisted preferences (applied by appearanceService / speechConfigurationService
  // the moment they change). Rows not listed here are still local placeholders.
  const isToggleOn = (id: string) => {
    if (id === 'speak-on-tap') return prefs.speakOnTap;
    if (id === 'dark-mode') return prefs.darkMode;
    if (id === 'high-contrast') return prefs.highContrast;
    return Boolean(toggles[id]);
  };

  const handleToggle = (id: string) => {
    if (id === 'speak-on-tap') return setPreference('speakOnTap', !prefs.speakOnTap);
    if (id === 'dark-mode') return setDarkMode(!prefs.darkMode);
    if (id === 'high-contrast') return setHighContrast(!prefs.highContrast);
    setToggles((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const sliderValue = (id: string) => {
    if (id === 'voice-speed') return prefs.voiceRate;
    if (id === 'voice-pitch') return prefs.voicePitch;
    return prefs.voiceVolume;
  };

  const sliderLabel = (id: string) => `${Math.round(sliderValue(id) * 100)}%`;

  const handleSlider = (id: string, value: number) => {
    if (id === 'voice-speed') return setVoiceRate(value);
    if (id === 'voice-pitch') return setVoicePitch(value);
    return setVoiceVolume(value);
  };

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--surface-sunken)' }}>
      <div className="bg-surface" style={{ borderBottom: '1px solid var(--hairline)' }}>
        <div className="px-4 pt-5 pb-3">
          <h2 className="font-800" style={{ color: 'var(--ink)', fontSize: 20 }}>Ajustes</h2>
          <p className="text-sm mt-0.5" style={{ color: 'var(--ink-faint)', fontWeight: 500 }}>
            Tudo fica salvo só neste aparelho
          </p>
        </div>

        <div className="flex" style={{ borderBottom: '1px solid var(--hairline)' }}>
          {([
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
              aria-pressed={activeSection === tab.id}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        {activeSection === 'settings' && (
          <div className="flex flex-col gap-3.5">
            {settingsGroups.map((group) => {
              const GroupIcon = group.icon;
              return (
                <div
                  key={group.title}
                  className="bg-surface rounded-2xl overflow-hidden"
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
                        className="flex flex-wrap items-center gap-3 px-4 py-3.5"
                        style={{ borderTop: index === 0 ? 'none' : '1px solid var(--hairline)' }}
                      >
                        <span className="flex-1 font-600 text-sm" style={{ color: 'var(--ink-soft)' }}>{item.label}</span>
                        {item.type === 'toggle' && (
                          <button
                            type="button"
                            onClick={() => handleToggle(item.id)}
                            className="relative flex-shrink-0 rounded-full transition-colors"
                            style={{
                              width: 46,
                              height: 27,
                              background: isToggleOn(item.id) ? 'var(--color-primary)' : 'var(--switch-off)',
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
                        {item.type === 'card-size' && (
                          <div className="basis-full grid grid-cols-3 gap-1.5" role="radiogroup" aria-label={item.label}>
                            {CARD_SIZE_OPTIONS.map((option) => {
                              const active = prefs.cardSize === option.value;
                              return (
                                <button
                                  key={option.value}
                                  type="button"
                                  role="radio"
                                  aria-checked={active}
                                  onClick={() => setCardSize(option.value)}
                                  className="press flex flex-col items-center justify-center rounded-xl py-2"
                                  style={{
                                    minHeight: 52,
                                    background: active ? 'var(--color-primary)' : 'var(--neutral-soft)',
                                    color: active ? '#fff' : 'var(--ink-soft)',
                                  }}
                                >
                                  <span className="text-sm font-800">{option.label}</span>
                                  <span className="text-xs font-600" style={{ opacity: 0.85 }}>{option.detail}</span>
                                </button>
                              );
                            })}
                          </div>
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
                              min={item.range?.min ?? 0}
                              max={item.range?.max ?? 100}
                              step={item.range?.step ?? 1}
                              value={sliderValue(item.id)}
                              onChange={(e) => handleSlider(item.id, Number(e.target.value))}
                              className="flex-1"
                              style={{ accentColor: 'var(--color-primary)' }}
                              aria-label={item.label}
                              aria-valuetext={sliderLabel(item.id)}
                            />
                            <span className="text-xs font-700" style={{ color: 'var(--ink-faint)', minWidth: 34 }}>
                              {sliderLabel(item.id)}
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
              <Icon.caregiver size={22} strokeWidth={2.2} style={{ color: 'var(--warn-ink)' }} aria-hidden="true" />
              <div className="flex-1">
                <p className="font-700 text-sm" style={{ color: '#92400E' }}>Área protegida</p>
                <p className="text-xs font-500 mt-0.5" style={{ color: 'var(--warn-ink)' }}>
                  Segure o botão por 2 segundos. Um toque rápido não abre, evitando mudanças acidentais.
                </p>
              </div>
            </div>

            {caregiverFeatures.map((item) => {
              const RowIcon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center gap-3 bg-surface rounded-2xl px-4 py-3"
                  style={{ border: '1px solid var(--hairline)' }}
                >
                  <div
                    className="flex items-center justify-center rounded-xl flex-shrink-0"
                    style={{ width: 40, height: 40, background: 'var(--color-primary-light)', color: 'var(--color-primary)' }}
                  >
                    <RowIcon size={18} strokeWidth={2.2} aria-hidden="true" />
                  </div>
                  <div className="flex-1">
                    <p className="font-700 text-sm" style={{ color: 'var(--ink)' }}>{item.label}</p>
                    <p className="text-xs font-500" style={{ color: 'var(--ink-faint)' }}>{item.detail}</p>
                  </div>
                </div>
              );
            })}

            <HoldToUnlock label="Entrar na área do cuidador" holdMs={2000} onUnlock={() => setCaregiverOpen(true)} />
          </div>
        )}
      </div>

      {caregiverOpen && <CaregiverScreen onClose={() => setCaregiverOpen(false)} />}
    </div>
  );
}
