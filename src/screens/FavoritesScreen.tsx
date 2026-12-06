import { useState } from 'react';
import { sampleFavorites } from '../data/phrases';
import { speak } from '../services/speechService';
import { vocabularyManager } from '../services/vocabularyManager';
import { Icon } from '../ui/icons';

// No usage statistics yet: show the first core cards.
const mostUsed = vocabularyManager.getCoreCards().slice(0, 6);

export default function FavoritesScreen() {
  const [favorites, setFavorites] = useState(sampleFavorites);
  const [activeTab, setActiveTab] = useState<'favorites' | 'used'>('favorites');

  const removeFavorite = (id: string) => {
    setFavorites((prev) => prev.filter((f) => f.id !== id));
  };

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--surface-sunken)' }}>
      <div className="px-4 pt-5 pb-3 bg-white" style={{ borderBottom: '1px solid var(--hairline)' }}>
        <h2 className="font-800" style={{ color: 'var(--ink)', fontSize: 20 }}>Favoritos</h2>

        {/* Segmented control */}
        <div className="flex mt-3 rounded-xl p-1" style={{ background: '#EEF1F6' }}>
          {([
            { id: 'favorites', label: 'Meus favoritos', icon: Icon.favorite },
            { id: 'used', label: 'Mais usados', icon: Icon.used },
          ] as const).map((tab) => {
            const isActive = activeTab === tab.id;
            const TabIcon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-700 press"
                style={{
                  background: isActive ? 'var(--surface)' : 'transparent',
                  color: isActive ? 'var(--color-primary)' : 'var(--ink-faint)',
                  boxShadow: isActive ? 'var(--shadow-soft)' : 'none',
                }}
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
          <div className="flex flex-col gap-2.5">
            {favorites.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-2" style={{ color: 'var(--ink-faint)' }}>
                <Icon.favorite size={40} strokeWidth={1.6} aria-hidden="true" />
                <p className="font-700 text-center">Nenhum favorito ainda</p>
                <p className="text-sm text-center font-500">Salve frases do histórico ou da comunicação</p>
              </div>
            ) : (
              favorites.map((fav) => (
                <div
                  key={fav.id}
                  className="flex items-center gap-3 bg-white rounded-2xl px-3 py-3"
                  style={{ border: '1px solid var(--hairline)', boxShadow: 'var(--shadow-soft)' }}
                >
                  <div
                    className="flex items-center justify-center rounded-xl flex-shrink-0"
                    style={{ width: 46, height: 46, background: '#EEF1FE' }}
                  >
                    <span style={{ fontSize: 24 }}>{fav.emoji}</span>
                  </div>
                  <p className="flex-1 font-700 text-sm" style={{ color: 'var(--ink)' }}>{fav.phrase}</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => speak(fav.phrase)}
                      className="press flex items-center justify-center rounded-xl"
                      style={{ width: 40, height: 40, background: '#DEF7EC', color: 'var(--color-speak-dark)' }}
                      aria-label={`Falar: ${fav.phrase}`}
                    >
                      <Icon.speak size={18} strokeWidth={2.2} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFavorite(fav.id)}
                      className="press flex items-center justify-center rounded-xl"
                      style={{ width: 40, height: 40, background: '#F1F3F8', color: 'var(--ink-soft)' }}
                      aria-label={`Remover favorito: ${fav.phrase}`}
                    >
                      <Icon.favoriteOff size={18} strokeWidth={2.2} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))
            )}

            <button
              type="button"
              disabled
              aria-label="Adicionar frase favorita (indisponível nesta versão)"
              className="flex items-center justify-center gap-2 w-full rounded-2xl py-4 font-700 text-sm"
              style={{ border: '1px dashed #CBD3E0', color: 'var(--ink-faint)' }}
            >
              <Icon.add size={18} strokeWidth={2} aria-hidden="true" />
              Adicionar frase favorita
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-xs font-700 px-1" style={{ color: 'var(--ink-faint)' }}>Cartões mais utilizados</p>
            <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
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
                    className="flex items-center justify-center rounded-full"
                    style={{ width: 46, height: 46, background: card.bgColor }}
                  >
                    <span style={{ fontSize: 26 }}>{card.emoji}</span>
                  </span>
                  <span className="font-700 text-sm" style={{ color: 'var(--ink)' }}>{card.word}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
