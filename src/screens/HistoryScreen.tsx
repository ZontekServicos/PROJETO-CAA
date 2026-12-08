import { useMemo } from 'react';
import type { SpokenPhrase } from '../types/storage';
import { speak } from '../services/speechService';
import { phraseService } from '../services/phraseService';
import { usePhrases } from '../hooks/usePhrases';
import { dayLabel, timeLabel } from '../utils/dates';
import { Icon } from '../ui/icons';

/** Phrases spoken with FALAR on this device, newest first, grouped by day. */
export default function HistoryScreen() {
  const { history, favorites } = usePhrases();

  const favoriteTexts = useMemo(
    () => new Set(favorites.map((item) => item.text.toLocaleLowerCase('pt-BR'))),
    [favorites],
  );

  const groups = useMemo(() => {
    const byDay = new Map<string, SpokenPhrase[]>();
    for (const entry of history) {
      const label = dayLabel(new Date(entry.spokenAt));
      byDay.set(label, [...(byDay.get(label) ?? []), entry]);
    }
    return Array.from(byDay);
  }, [history]);

  const clearAll = () => {
    if (window.confirm('Apagar todo o histórico deste aparelho?')) phraseService.clearHistory();
  };

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--surface-sunken)' }}>
      <div
        className="flex items-center justify-between px-4 pt-5 pb-3 bg-surface"
        style={{ borderBottom: '1px solid var(--hairline)' }}
      >
        <div>
          <h2 className="font-800" style={{ color: 'var(--ink)', fontSize: 20 }}>Histórico</h2>
          <p className="text-sm mt-0.5" style={{ color: 'var(--ink-faint)', fontWeight: 500 }}>
            Frases faladas neste aparelho
          </p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="press flex items-center gap-1.5 text-xs font-700 px-3 rounded-xl"
            style={{ height: 40, background: 'var(--neutral-soft)', color: 'var(--ink-soft)' }}
          >
            <Icon.clear size={15} strokeWidth={2.2} aria-hidden="true" />
            Limpar
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-2" style={{ color: 'var(--ink-faint)' }}>
            <Icon.history size={44} strokeWidth={1.6} aria-hidden="true" />
            <p className="font-700 text-center">Nenhuma frase ainda</p>
            <p className="text-sm text-center font-500 px-6">
              Cada frase falada com o botão FALAR aparece aqui.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {groups.map(([day, entries]) => (
              <section key={day} aria-label={day}>
                <p className="text-xs font-800 mb-2 px-1" style={{ color: 'var(--ink-faint)', letterSpacing: 0.4 }}>
                  {day.toUpperCase()}
                </p>
                <div className="flex flex-col gap-2">
                  {entries.map((entry) => {
                    const isFavorite = favoriteTexts.has(entry.text.toLocaleLowerCase('pt-BR'));
                    return (
                      <div
                        key={entry.id}
                        className="bg-surface rounded-2xl overflow-hidden"
                        style={{ border: '1px solid var(--hairline)', boxShadow: 'var(--shadow-soft)' }}
                      >
                        <div className="flex items-center gap-3 px-3.5 pt-3 pb-2.5">
                          <span style={{ fontSize: 24 }} aria-hidden="true">{entry.emoji}</span>
                          <div className="flex-1 min-w-0">
                            <p className="font-700 text-sm leading-snug" style={{ color: 'var(--ink)' }}>
                              “{entry.text}”
                            </p>
                            <p className="text-xs font-500 mt-0.5" style={{ color: 'var(--ink-faint)' }}>
                              {timeLabel(new Date(entry.spokenAt))}
                            </p>
                          </div>
                        </div>

                        <div className="flex" style={{ borderTop: '1px solid var(--hairline)' }}>
                          <button
                            type="button"
                            onClick={() => speak(entry.text)}
                            className="flex-1 flex items-center justify-center gap-1.5 py-3 font-700 text-xs press"
                            style={{ color: 'var(--color-speak-dark)' }}
                            aria-label={`Falar: ${entry.text}`}
                          >
                            <Icon.speak size={15} strokeWidth={2.2} aria-hidden="true" />
                            Falar
                          </button>
                          <div style={{ width: 1, background: 'var(--hairline)' }} />
                          <button
                            type="button"
                            onClick={() => phraseService.toggleFavorite(entry)}
                            className="flex-1 flex items-center justify-center gap-1.5 py-3 font-700 text-xs press"
                            style={{ color: isFavorite ? '#D97706' : 'var(--ink-faint)' }}
                            aria-pressed={isFavorite}
                          >
                            <Icon.favorite
                              size={15}
                              strokeWidth={2.2}
                              fill={isFavorite ? '#F5C451' : 'none'}
                              aria-hidden="true"
                            />
                            {isFavorite ? 'Favorita' : 'Favoritar'}
                          </button>
                          <div style={{ width: 1, background: 'var(--hairline)' }} />
                          <button
                            type="button"
                            onClick={() => phraseService.removeFromHistory(entry.id)}
                            className="flex-1 flex items-center justify-center gap-1.5 py-3 font-700 text-xs press"
                            style={{ color: 'var(--ink-faint)' }}
                            aria-label={`Apagar do histórico: ${entry.text}`}
                          >
                            <Icon.clear size={15} strokeWidth={2.2} aria-hidden="true" />
                            Apagar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
