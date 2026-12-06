import { useState } from 'react';
import { sampleHistory } from '../data/phrases';
import type { HistoryEntry } from '../types';
import { speak } from '../services/speechService';
import { Icon } from '../ui/icons';

export default function HistoryScreen() {
  const [history, setHistory] = useState<HistoryEntry[]>(sampleHistory);

  const toggleFavorite = (id: string) => {
    setHistory((prev) =>
      prev.map((h) => (h.id === id ? { ...h, isFavorited: !h.isFavorited } : h))
    );
  };

  const grouped = history.reduce<Record<string, HistoryEntry[]>>((acc, entry) => {
    if (!acc[entry.date]) acc[entry.date] = [];
    acc[entry.date].push(entry);
    return acc;
  }, {});

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--surface-sunken)' }}>
      <div
        className="flex items-center justify-between px-4 pt-5 pb-3 bg-white"
        style={{ borderBottom: '1px solid var(--hairline)' }}
      >
        <div>
          <h2 className="font-800" style={{ color: 'var(--ink)', fontSize: 20 }}>Histórico</h2>
          <p className="text-sm mt-0.5" style={{ color: 'var(--ink-faint)', fontWeight: 500 }}>
            Frases utilizadas recentemente
          </p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={() => setHistory([])}
            className="press flex items-center gap-1.5 text-xs font-700 px-3 rounded-xl"
            style={{ height: 38, background: '#F1F3F8', color: 'var(--ink-soft)' }}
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
            <p className="text-sm text-center font-500">
              Comece a se comunicar e as frases aparecerão aqui
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {Object.entries(grouped).map(([date, entries]) => (
              <div key={date}>
                <p className="text-xs font-800 mb-2 px-1" style={{ color: 'var(--ink-faint)', letterSpacing: 0.4 }}>
                  {date.toUpperCase()}
                </p>
                <div className="flex flex-col gap-2">
                  {entries.map((entry) => (
                    <div
                      key={entry.id}
                      className="bg-white rounded-2xl overflow-hidden"
                      style={{ border: '1px solid var(--hairline)', boxShadow: 'var(--shadow-soft)' }}
                    >
                      <div className="px-4 pt-3.5 pb-3">
                        <p className="font-700 text-sm leading-relaxed" style={{ color: 'var(--ink)' }}>
                          “{entry.phrase}”
                        </p>
                        <p className="text-xs font-500 mt-1" style={{ color: 'var(--ink-faint)' }}>
                          {entry.time}
                        </p>
                      </div>

                      <div className="flex" style={{ borderTop: '1px solid var(--hairline)' }}>
                        <button
                          type="button"
                          onClick={() => speak(entry.phrase)}
                          className="flex-1 flex items-center justify-center gap-1.5 py-3 font-700 text-xs press"
                          style={{ color: 'var(--color-speak-dark)' }}
                        >
                          <Icon.speak size={15} strokeWidth={2.2} aria-hidden="true" />
                          Falar
                        </button>
                        <div style={{ width: 1, background: 'var(--hairline)' }} />
                        <button
                          type="button"
                          onClick={() => toggleFavorite(entry.id)}
                          className="flex-1 flex items-center justify-center gap-1.5 py-3 font-700 text-xs press"
                          style={{ color: entry.isFavorited ? '#D97706' : 'var(--ink-faint)' }}
                          aria-pressed={entry.isFavorited}
                        >
                          {entry.isFavorited
                            ? <Icon.favorite size={15} strokeWidth={2.2} aria-hidden="true" />
                            : <Icon.favoriteOff size={15} strokeWidth={2.2} aria-hidden="true" />}
                          {entry.isFavorited ? 'Favoritado' : 'Favoritar'}
                        </button>
                        <div style={{ width: 1, background: 'var(--hairline)' }} />
                        <button
                          type="button"
                          onClick={() => speak(entry.phrase)}
                          className="flex-1 flex items-center justify-center gap-1.5 py-3 font-700 text-xs press"
                          style={{ color: 'var(--color-primary)' }}
                        >
                          <Icon.reuse size={15} strokeWidth={2.2} aria-hidden="true" />
                          Reutilizar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
