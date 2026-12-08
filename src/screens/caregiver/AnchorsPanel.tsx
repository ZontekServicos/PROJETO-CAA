import { memo, useMemo, useState } from 'react';
import type { CAACard } from '../../types';
import { layoutService, MAX_QUICK_ACCESS } from '../../services/layoutService';
import { filterCards } from '../../services/vocabularyManager';
import { useFavoriteCards, useVocabulary } from '../../hooks/useVocabulary';
import { Icon } from '../../ui/icons';

/** Below this, the urgent needs are probably not all there. */
const RECOMMENDED_MIN = 6;

/** One tile of the picker. Memoized: toggling a star re-renders only that tile. */
const AnchorTile = memo(function AnchorTile({
  card,
  isAnchor,
  disabled,
}: {
  card: CAACard;
  isAnchor: boolean;
  /** Acesso rápido is full: only removing is allowed. */
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      onClick={() => layoutService.toggleFavorite(card.id)}
      disabled={disabled}
      aria-pressed={isAnchor}
      aria-label={`${card.word}: ${isAnchor ? 'tirar do acesso rápido' : 'colocar no acesso rápido'}`}
      className={`press relative flex flex-col items-center gap-1.5 rounded-2xl py-3 px-1.5${isAnchor ? ' anchor-card' : ''}`}
      style={{
        background: isAnchor ? 'var(--anchor-bg)' : 'var(--surface)',
        border: '1px solid var(--hairline)',
        opacity: disabled ? 0.45 : 1,
      }}
    >
      <span className="absolute" style={{ top: 6, right: 6, color: isAnchor ? '#E9A800' : '#C3CAD6' }} aria-hidden="true">
        <Icon.favorite size={16} strokeWidth={2.4} fill={isAnchor ? '#F5C451' : 'none'} />
      </span>
      <span
        className="flex items-center justify-center rounded-full overflow-hidden"
        style={{ width: 42, height: 42, background: card.bgColor }}
      >
        {card.image ? (
          <img src={card.image} alt="" className="w-full h-full object-cover" />
        ) : (
          <span style={{ fontSize: 24 }}>{card.emoji}</span>
        )}
      </span>
      <span className="text-xs font-700 text-center leading-tight" style={{ color: 'var(--ink)' }}>
        {card.word}
      </span>
    </button>
  );
});

/** Chooses the home "Acesso rápido" cards (layoutService.toggleFavorite). */
export default function AnchorsPanel() {
  const vocabulary = useVocabulary();
  const anchors = useFavoriteCards();
  const [categoryId, setCategoryId] = useState('principais');
  const [search, setSearch] = useState('');

  const anchorIds = useMemo(() => new Set(anchors.map((card) => card.id)), [anchors]);
  const full = anchors.length >= MAX_QUICK_ACCESS;

  const cards = useMemo(() => {
    const source = search
      ? vocabulary.cards
      : vocabulary.categories.find((category) => category.id === categoryId)?.subcategories?.flatMap((s) => s.items) ?? [];
    return filterCards(source, { search });
  }, [vocabulary, categoryId, search]);

  return (
    <div className="flex flex-col gap-3">
      <section className="anchor-zone px-3 py-3" aria-label="Acesso rápido atual">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <p className="text-sm font-800" style={{ color: 'var(--amber-ink)' }}>
            ⚡ Acesso rápido ({anchors.length}/{MAX_QUICK_ACCESS})
          </p>
          {full ? (
            <span className="text-xs font-700" style={{ color: 'var(--warn-ink)' }}>Cheio: remova um para trocar</span>
          ) : anchors.length < RECOMMENDED_MIN ? (
            <span className="text-xs font-700" style={{ color: 'var(--warn-ink)' }}>Recomendado: de {RECOMMENDED_MIN} a {MAX_QUICK_ACCESS}</span>
          ) : null}
        </div>
        {anchors.length === 0 ? (
          <p className="text-xs font-600 mt-1.5 px-0.5" style={{ color: 'var(--amber-ink)' }}>
            Vazio. Toque na estrela de um cartão abaixo: ele aparece no topo do início, sempre no mesmo lugar. Comece pelas necessidades urgentes (água, banheiro, dor...).
          </p>
        ) : (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {anchors.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => layoutService.toggleFavorite(card.id)}
                className="press chip-pop flex items-center gap-1.5 rounded-xl pl-2 pr-1.5 bg-surface"
                style={{ minHeight: 40, border: '1.5px solid #F5C451' }}
                aria-label={`Tirar do acesso rápido: ${card.word}`}
              >
                <span style={{ fontSize: 17 }}>{card.image ? '🖼️' : card.emoji}</span>
                <span className="text-sm font-700" style={{ color: 'var(--ink)' }}>{card.word}</span>
                <Icon.close size={14} strokeWidth={2.6} style={{ color: 'var(--warn-ink)' }} aria-hidden="true" />
              </button>
            ))}
          </div>
        )}
      </section>

      <div
        className="flex items-center gap-2 rounded-xl px-3 bg-surface"
        style={{ border: '1px solid var(--hairline)', height: 44 }}
      >
        <Icon.search size={16} strokeWidth={2} style={{ color: 'var(--ink-faint)' }} aria-hidden="true" />
        <input
          type="text"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar em todos os cartões"
          className="flex-1 bg-transparent outline-none text-sm font-500"
          style={{ color: 'var(--ink)' }}
          aria-label="Buscar cartões"
        />
      </div>

      {!search && (
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {vocabulary.categories.map((category) => {
            const active = category.id === categoryId;
            return (
              <button
                key={category.id}
                type="button"
                onClick={() => setCategoryId(category.id)}
                className="press flex-shrink-0 rounded-full px-3 text-xs font-700"
                style={{
                  minHeight: 36,
                  background: active ? 'var(--color-primary)' : 'var(--surface)',
                  color: active ? '#fff' : 'var(--ink-soft)',
                  border: active ? '1px solid var(--color-primary)' : '1px solid var(--hairline)',
                }}
                aria-pressed={active}
              >
                {category.emoji} {category.name}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
        {cards.map((card) => (
          <AnchorTile
            key={card.id}
            card={card}
            isAnchor={anchorIds.has(card.id)}
            disabled={full && !anchorIds.has(card.id)}
          />
        ))}
      </div>
      {cards.length === 0 && (
        <p className="text-sm font-600 text-center py-6" style={{ color: 'var(--ink-faint)' }}>
          Nenhum cartão encontrado
        </p>
      )}
    </div>
  );
}
