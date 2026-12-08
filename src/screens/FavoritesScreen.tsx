import { useMemo, useState } from 'react';
import type { CAACard } from '../types';
import { speak } from '../services/speechService';
import { mostUsedCardIds, phraseService } from '../services/phraseService';
import { usePhrases } from '../hooks/usePhrases';
import { useVocabulary } from '../hooks/useVocabulary';
import { vocabularyManager } from '../services/vocabularyManager';
import { Icon } from '../ui/icons';

const MOST_USED_LIMIT = 9;

/** Favorite phrases and the most used cards, both from this device's history. */
export default function FavoritesScreen() {
  const { history, favorites } = usePhrases();
  const vocabulary = useVocabulary();
  const [activeTab, setActiveTab] = useState<'favorites' | 'used'>('favorites');

  const mostUsed = useMemo(
    () =>
      mostUsedCardIds(history, MOST_USED_LIMIT)
        .map((id) => vocabularyManager.getCard(id)) // also resolves unified ids
        .filter((card): card is CAACard => Boolean(card)),
    [history, vocabulary],
  );

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--surface-sunken)' }}>
      <div className="px-4 pt-5 pb-3 bg-surface" style={{ borderBottom: '1px solid var(--hairline)' }}>
        <h2 className="font-800" style={{ color: 'var(--ink)', fontSize: 20 }}>Favoritos</h2>

        <div className="flex mt-3 rounded-xl p-1" style={{ background: 'var(--neutral-track)' }}>
          {([
            { id: 'favorites', label: 'Frases favoritas', icon: Icon.favorite },
            { id: 'used', label: 'Mais usados', icon: Icon.used },
          ] as const).map((tab) => {
            const isActive = activeTab === tab.id;
            const TabIcon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-700 press"
                style={{
                  background: isActive ? 'var(--surface)' : 'transparent',
                  color: isActive ? 'var(--color-primary)' : 'var(--ink-faint)',
                  boxShadow: isActive ? 'var(--shadow-soft)' : 'none',
                }}
                aria-pressed={isActive}
              >
                <TabIcon size={15} strokeWidth={2.2} aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3">
        {activeTab === 'favorites' ? (
          favorites.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-2" style={{ color: 'var(--ink-faint)' }}>
              <Icon.favorite size={40} strokeWidth={1.6} aria-hidden="true" />
              <p className="font-700 text-center">Nenhuma frase favorita</p>
              <p className="text-sm text-center font-500 px-6">
                No Histórico, toque em “Favoritar” para guardar uma frase aqui.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {favorites.map((favorite) => (
                <div
                  key={favorite.id}
                  className="flex items-center gap-3 bg-surface rounded-2xl px-3 py-3"
                  style={{ border: '1px solid var(--hairline)', boxShadow: 'var(--shadow-soft)' }}
                >
                  <button
                    type="button"
                    onClick={() => speak(favorite.text)}
                    className="press flex-1 flex items-center gap-3 text-left min-w-0"
                    aria-label={`Falar: ${favorite.text}`}
                  >
                    <span
                      className="flex items-center justify-center rounded-xl flex-shrink-0"
                      style={{ width: 48, height: 48, background: 'var(--color-primary-light)' }}
                      aria-hidden="true"
                    >
                      <span style={{ fontSize: 26 }}>{favorite.emoji}</span>
                    </span>
                    <span className="flex-1 font-800 text-base" style={{ color: 'var(--ink)' }}>{favorite.text}</span>
                    <span
                      className="flex items-center justify-center rounded-xl flex-shrink-0"
                      style={{ width: 44, height: 44, background: '#DEF7EC', color: 'var(--color-speak-dark)' }}
                      aria-hidden="true"
                    >
                      <Icon.speak size={20} strokeWidth={2.2} />
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => phraseService.removeFavorite(favorite.id)}
                    className="press flex items-center justify-center rounded-xl flex-shrink-0"
                    style={{ width: 44, height: 44, background: 'var(--neutral-soft)', color: 'var(--ink-soft)' }}
                    aria-label={`Remover dos favoritos: ${favorite.text}`}
                  >
                    <Icon.favoriteOff size={18} strokeWidth={2.2} aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          )
        ) : mostUsed.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-2" style={{ color: 'var(--ink-faint)' }}>
            <Icon.used size={40} strokeWidth={1.6} aria-hidden="true" />
            <p className="font-700 text-center">Ainda sem dados</p>
            <p className="text-sm text-center font-500 px-6">
              Os cartões das frases faladas com FALAR aparecem aqui, dos mais usados para os menos usados.
            </p>
          </div>
        ) : (
          <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(var(--card-cols), minmax(0, 1fr))' }}>
            {mostUsed.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => speak(card.word)}
                className="press flex flex-col items-center justify-center rounded-2xl gap-2 py-4"
                style={{ background: 'var(--surface)', border: '1px solid var(--hairline)', boxShadow: 'var(--shadow-soft)' }}
                aria-label={`Falar: ${card.word}`}
              >
                <span
                  className="flex items-center justify-center rounded-full overflow-hidden"
                  style={{ width: 50, height: 50, background: card.bgColor }}
                >
                  {card.image ? (
                    <img src={card.image} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span style={{ fontSize: 28 }}>{card.emoji}</span>
                  )}
                </span>
                <span className="font-700 text-sm text-center" style={{ color: 'var(--ink)' }}>{card.word}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
