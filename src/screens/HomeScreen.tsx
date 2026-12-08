import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import type { CAACard, Category } from '../types';
import { getSuggestedIds } from '../data/suggestions';
import CommunicationCard from '../components/CommunicationCard';
import PhraseBar from '../components/PhraseBar';
import { speak, speakPhrase, stop } from '../services/speechService';
import { getPreferences } from '../services/preferences';
import { phraseService } from '../services/phraseService';
import { filterCards } from '../services/vocabularyManager';
import { MAX_QUICK_ACCESS } from '../services/layoutService';
import { useCategoryCards, useFavoriteCards, useVocabulary } from '../hooks/useVocabulary';
import { flyToPhraseBar } from '../ui/flyToPhraseBar';
import { Icon } from '../ui/icons';

/**
 * Direct-access home, in layers of depth:
 *
 *   Layer 0 — Acesso rápido: the urgent needs, one tap away, no navigation.
 *   Layer 1 — Categorias:    big colorful tiles ("what do I want?").
 *   Layer 2 — Vocabulário:   the cards of the chosen category.
 *
 * The phrase bar (the child's voice) stays on top in every layer. Opening a
 * category swaps the content instantly (no transition screen), and the home
 * stays mounted underneath, so going back keeps its scroll position.
 */

/** Columns follow Ajustes → Tamanho dos cartões (CSS variables, no re-render). */
const CARD_GRID = { gridTemplateColumns: 'repeat(var(--card-cols), minmax(0, 1fr))' } as const;
const TILE_GRID = { gridTemplateColumns: 'repeat(var(--tile-cols), minmax(0, 1fr))' } as const;

/** Lets the phone's back button close the open category instead of the app. */
const HISTORY_KEY = 'caaCategory';

// ---- Layer 1 tile -----------------------------------------------------------

const CategoryTile = memo(function CategoryTile({
  category,
  onOpen,
}: {
  category: Category;
  onOpen: (categoryId: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onOpen(category.id)}
      data-category-tile
      className="press flex flex-col items-center justify-center gap-2 rounded-3xl px-1.5 py-3.5 dark:brightness-90"
      style={{
        background: category.bgColor,
        border: `2px solid ${category.borderColor}`,
        boxShadow: `0 3px 0 ${category.borderColor}`,
        minHeight: 118,
      }}
      aria-label={`${category.name}, ${category.cardCount} cartões`}
    >
      <span
        className="flex items-center justify-center rounded-full bg-white"
        style={{ width: 58, height: 58, boxShadow: '0 2px 6px rgba(16,24,40,0.08)' }}
        aria-hidden="true"
      >
        <span style={{ fontSize: 34, lineHeight: 1 }}>{category.emoji}</span>
      </span>
      <span
        data-tile-label
        className="text-center leading-tight"
        style={{ color: category.textColor, fontSize: 14.5, fontWeight: 800, wordBreak: 'break-word' }}
      >
        {category.name}
      </span>
    </button>
  );
});

// ---- Layer 2 ----------------------------------------------------------------

interface CategoryViewProps {
  category: Category;
  selectedIds: ReadonlySet<string>;
  speakingCardId: string | null;
  suggestedIds: ReadonlySet<string>;
  onSelect: (card: CAACard, element: HTMLElement) => void;
  onBack: () => void;
}

function CategoryView({ category, selectedIds, speakingCardId, suggestedIds, onSelect, onBack }: CategoryViewProps) {
  const cards = useCategoryCards(category.id);
  const [subcategoryId, setSubcategoryId] = useState('todos');
  const visible = useMemo(() => filterCards(cards, { subcategoryId }), [cards, subcategoryId]);
  const subcategories = category.subcategories ?? [];

  return (
    <div className="flex flex-col h-full">
      <div
        className="flex items-center gap-3 px-3 py-2.5"
        style={{ background: category.bgColor, borderBottom: `2px solid ${category.borderColor}` }}
      >
        <button
          type="button"
          onClick={onBack}
          className="press flex items-center justify-center rounded-2xl bg-white flex-shrink-0"
          style={{ width: 52, height: 52, color: category.textColor, border: `2px solid ${category.borderColor}` }}
          aria-label="Voltar para o início"
        >
          <Icon.back size={26} strokeWidth={2.6} aria-hidden="true" />
        </button>
        <span
          className="flex items-center justify-center rounded-full bg-white flex-shrink-0"
          style={{ width: 46, height: 46 }}
          aria-hidden="true"
        >
          <span style={{ fontSize: 28, lineHeight: 1 }}>{category.emoji}</span>
        </span>
        <h2 className="flex-1 min-w-0 truncate" style={{ color: category.textColor, fontSize: 20, fontWeight: 900 }}>
          {category.name}
        </h2>
      </div>

      {subcategories.length > 1 && (
        <div
          className="flex gap-1.5 px-3 py-2 overflow-x-auto no-scrollbar bg-surface"
          style={{ borderBottom: '1px solid var(--hairline)' }}
        >
          {[{ id: 'todos', name: 'Todos', emoji: '' }, ...subcategories].map((subcategory) => {
            const active = subcategory.id === subcategoryId;
            return (
              <button
                key={subcategory.id}
                type="button"
                onClick={() => setSubcategoryId(subcategory.id)}
                className="press flex-shrink-0 rounded-full px-3.5"
                style={{
                  minHeight: 42,
                  fontSize: 13,
                  fontWeight: 800,
                  background: active ? category.textColor : 'var(--surface)',
                  color: active ? '#fff' : 'var(--ink-soft)',
                  border: `1.5px solid ${active ? category.textColor : 'var(--hairline)'}`,
                }}
                aria-pressed={active}
              >
                {subcategory.name}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3">
        <div className="grid gap-2" style={CARD_GRID}>
          {visible.map((card) => (
            <CommunicationCard
              key={card.id}
              card={card}
              onSelect={onSelect}
              isSelected={selectedIds.has(card.id)}
              isSpeaking={speakingCardId === card.id}
              isSuggested={suggestedIds.has(card.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ---- Screen -----------------------------------------------------------------

export default function HomeScreen() {
  const [selectedCards, setSelectedCards] = useState<CAACard[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingCardId, setSpeakingCardId] = useState<string | null>(null);
  const [speakError, setSpeakError] = useState(false);
  const [openCategoryId, setOpenCategoryId] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => stop, []);

  const vocabulary = useVocabulary();
  const quickAccess = useFavoriteCards();
  const quickCards = useMemo(() => quickAccess.slice(0, MAX_QUICK_ACCESS), [quickAccess]);
  const openCategory = vocabulary.categories.find((category) => category.id === openCategoryId) ?? null;

  const selectedIds = useMemo(() => new Set(selectedCards.map((card) => card.id)), [selectedCards]);

  // Deterministic "next concept" hints: they only highlight, never restrict.
  // Hidden while the phrase is empty: Acesso rápido already covers the start.
  const suggestedCards = useMemo(
    () =>
      selectedCards.length === 0
        ? []
        : getSuggestedIds(selectedCards)
        .map((id) => vocabulary.byId.get(id))
        .filter((card): card is CAACard => Boolean(card))
        .slice(0, 8),
    [selectedCards, vocabulary],
  );
  const suggestedIds = useMemo(() => new Set(suggestedCards.map((card) => card.id)), [suggestedCards]);

  const searchResults = useMemo(
    () => (search.trim() ? filterCards(vocabulary.cards, { search }) : []),
    [vocabulary, search],
  );

  // ---- Layer navigation (with the phone's back button) ----------------------

  useEffect(() => {
    const onPopState = () => setOpenCategoryId(window.history.state?.[HISTORY_KEY] ?? null);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openCategoryLayer = useCallback((categoryId: string) => {
    window.history.pushState({ [HISTORY_KEY]: categoryId }, '');
    setOpenCategoryId(categoryId);
  }, []);

  const closeCategoryLayer = useCallback(() => {
    if (window.history.state?.[HISTORY_KEY]) window.history.back();
    else setOpenCategoryId(null);
  }, []);

  // ---- Phrase ---------------------------------------------------------------

  const handleCardSelect = useCallback((card: CAACard, element?: HTMLElement) => {
    flyToPhraseBar(element, card);
    stop(); // a new tap interrupts whatever is playing
    setIsSpeaking(false);
    setSpeakError(false);
    setSelectedCards((prev) => [...prev, card]);

    if (getPreferences().speakOnTap) {
      setSpeakingCardId(card.id);
      const clear = () => setSpeakingCardId((current) => (current === card.id ? null : current));
      speak(card.word, { onEnd: clear, onError: clear });
    } else {
      setSpeakingCardId(null);
    }
  }, []);

  const handleRemove = useCallback((index: number) => {
    stop();
    setIsSpeaking(false);
    setSpeakingCardId(null);
    setSpeakError(false);
    setSelectedCards((prev) => prev.filter((_, cardIndex) => cardIndex !== index));
  }, []);

  const handleClear = useCallback(() => {
    stop();
    setIsSpeaking(false);
    setSpeakingCardId(null);
    setSpeakError(false);
    setSelectedCards([]);
  }, []);

  // FALAR: speak the whole phrase; once it finishes, save it to the history
  // and clear the bar. On error the cards stay for a retry.
  const handleSpeak = useCallback(() => {
    if (selectedCards.length === 0 || isSpeaking) return;
    const spoken = selectedCards;
    setSpeakError(false);
    setSpeakingCardId(null);
    setIsSpeaking(true);
    speakPhrase(spoken, {
      onEnd: () => {
        phraseService.recordPhrase(spoken);
        setIsSpeaking(false);
        setSelectedCards([]);
      },
      onError: () => {
        setIsSpeaking(false);
        setSpeakError(true);
      },
    });
  }, [selectedCards, isSpeaking]);

  const closeSearch = () => {
    setSearching(false);
    setSearch('');
  };

  return (
    <div className="flex flex-col h-full" style={{ background: 'var(--surface-sunken)' }}>
      <PhraseBar
        selectedCards={selectedCards}
        onRemove={handleRemove}
        onClear={handleClear}
        onSpeak={handleSpeak}
        isSpeaking={isSpeaking}
        error={speakError}
      />

      {suggestedCards.length > 0 && (
        <div
          className="flex gap-2 overflow-x-auto no-scrollbar bg-surface px-3 py-2"
          style={{ borderBottom: '1px solid var(--hairline)' }}
          aria-label="Sugestões"
        >
          {suggestedCards.map((card) => (
            <button
              key={`suggestion-${card.id}`}
              type="button"
              onClick={(event) => handleCardSelect(card, event.currentTarget)}
              className="press flex-shrink-0 flex items-center gap-1.5 rounded-xl px-2.5"
              style={{
                background: card.bgColor,
                border: `1.5px solid ${card.borderColor}`,
                color: 'var(--on-pastel)',
                fontSize: 13.5,
                fontWeight: 800,
                minHeight: 42,
              }}
              aria-label={`Sugestão: ${card.word}`}
            >
              <span data-card-pictogram style={{ fontSize: 18 }}>{card.emoji}</span>
              <span>{card.word}</span>
            </button>
          ))}
        </div>
      )}

      <div className="flex-1 min-h-0 relative">
        {/* Layers 0 + 1. Kept mounted while a category is open (keeps scroll). */}
        <div className="h-full overflow-y-auto px-3 pt-3 pb-5" style={{ display: openCategory ? 'none' : 'block' }}>
          {!searching && (
            <section className="anchor-zone p-2.5 mb-4" aria-labelledby="quick-access-title">
              <h2
                id="quick-access-title"
                className="flex items-center gap-1.5 px-1 pb-2"
                style={{ color: 'var(--amber-ink)', fontSize: 15, fontWeight: 900 }}
              >
                <span aria-hidden="true">⚡</span> Acesso rápido
              </h2>
              {quickCards.length > 0 ? (
                <div className="grid gap-2" style={CARD_GRID}>
                  {quickCards.map((card) => (
                    <CommunicationCard
                      key={`quick-${card.id}`}
                      card={card}
                      onSelect={handleCardSelect}
                      isAnchor
                      isSelected={selectedIds.has(card.id)}
                      isSpeaking={speakingCardId === card.id}
                    />
                  ))}
                </div>
              ) : (
                <p className="px-1 pb-1 text-sm font-700" style={{ color: 'var(--amber-ink)' }}>
                  Um adulto pode escolher os cartões daqui em Ajustes → Cuidador.
                </p>
              )}
            </section>
          )}

          <div className="flex items-center gap-2 px-1 mb-2.5">
            <h2 className="flex-1" style={{ color: 'var(--ink)', fontSize: 17, fontWeight: 900 }}>
              {searching ? 'Buscar' : 'O que você quer?'}
            </h2>
            <button
              type="button"
              onClick={() => (searching ? closeSearch() : setSearching(true))}
              className="press flex items-center justify-center rounded-xl"
              style={{
                width: 44,
                height: 44,
                background: searching ? 'var(--color-primary)' : 'var(--surface)',
                color: searching ? '#fff' : 'var(--ink-soft)',
                border: '1px solid var(--hairline)',
              }}
              aria-pressed={searching}
              aria-label={searching ? 'Fechar busca' : 'Buscar cartões'}
            >
              {searching ? (
                <Icon.close size={20} strokeWidth={2.4} aria-hidden="true" />
              ) : (
                <Icon.search size={20} strokeWidth={2.2} aria-hidden="true" />
              )}
            </button>
          </div>

          {searching ? (
            <>
              <input
                type="text"
                value={search}
                autoFocus
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Digite uma palavra"
                className="w-full rounded-2xl px-4 mb-3 bg-surface outline-none text-base"
                style={{ height: 50, border: '1.5px solid var(--hairline)', color: 'var(--ink)', fontWeight: 600 }}
                aria-label="Buscar cartões"
              />
              {search.trim() && searchResults.length === 0 && (
                <p className="text-center py-8 font-700" style={{ color: 'var(--ink-faint)' }}>
                  Nenhum cartão encontrado
                </p>
              )}
              <div className="grid gap-2" style={CARD_GRID}>
                {searchResults.map((card) => (
                  <CommunicationCard
                    key={`search-${card.id}`}
                    card={card}
                    onSelect={handleCardSelect}
                    isSelected={selectedIds.has(card.id)}
                    isSpeaking={speakingCardId === card.id}
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="grid gap-2.5" style={TILE_GRID}>
              {vocabulary.categories.map((category) => (
                <CategoryTile key={category.id} category={category} onOpen={openCategoryLayer} />
              ))}
            </div>
          )}
        </div>

        {/* Layer 2 */}
        {openCategory && (
          <div className="absolute inset-0">
            <CategoryView
              key={openCategory.id}
              category={openCategory}
              selectedIds={selectedIds}
              speakingCardId={speakingCardId}
              suggestedIds={suggestedIds}
              onSelect={handleCardSelect}
              onBack={closeCategoryLayer}
            />
          </div>
        )}
      </div>
    </div>
  );
}
