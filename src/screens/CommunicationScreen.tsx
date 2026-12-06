import { useState, useCallback, useEffect, useMemo } from "react";
import type { CAACard } from "../types";
import { quickAnswers } from "../data/phrases";
import { getSuggestedIds } from "../data/suggestions";
import CommunicationCard from "../components/CommunicationCard";
import PhraseBar from "../components/PhraseBar";
import { speak, speakPhrase, stop } from "../services/speechService";
import { getPreferences } from "../services/preferences";
import { filterCards } from "../services/vocabularyManager";
import { HOME_CATEGORY_ID } from "../services/layoutService";
import { useCategoryCards, useFavoriteCards, useVocabulary } from "../hooks/useVocabulary";
import { flyToPhraseBar } from "../ui/flyToPhraseBar";
import { Icon, categoryIcon } from "../ui/icons";

const categoryFilters = [
  { id: "principais", label: "Principais" },
  { id: "pessoas", label: "Pessoas" },
  { id: "acoes", label: "Ações" },
  { id: "bebidas", label: "Bebidas" },
  { id: "comida", label: "Comida" },
  { id: "banheiro", label: "Banheiro" },
  { id: "lugares", label: "Lugares" },
  { id: "brinquedos", label: "Brinquedos" },
  { id: "emocoes", label: "Emoções" },
  { id: "saude", label: "Dor / Saúde" },
  { id: "escola", label: "Escola" },
  { id: "terapia", label: "Terapia" },
  { id: "alfabeto", label: "Alfabeto" },
  { id: "cores", label: "Cores" },
  { id: "numeros", label: "Números" },
];

export default function CommunicationScreen() {
  const [selectedCards, setSelectedCards] = useState<CAACard[]>([]);
  const [activeCategory, setActiveCategory] = useState("principais");
  const [activeSubcategory, setActiveSubcategory] = useState("todos");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isQuickAnswerSpeaking, setIsQuickAnswerSpeaking] = useState(false);
  const [speakingCardId, setSpeakingCardId] = useState<string | null>(null);
  const [speakError, setSpeakError] = useState(false);
  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [showQuickAnswers, setShowQuickAnswers] = useState(false);

  useEffect(() => stop, []);

  const vocabulary = useVocabulary();
  // Home ("principais") comes in the caregiver's saved order.
  const visibleCards = useCategoryCards(activeCategory);
  // Visual anchors: pinned by the caregiver, always at the top of the home.
  const anchorCards = useFavoriteCards();
  const showAnchors = activeCategory === HOME_CATEGORY_ID && !search && anchorCards.length > 0;

  const categoryData =
    vocabulary.categories.find((category) => category.id === activeCategory) ?? null;

  const subcategories = categoryData?.subcategories?.length
    ? [
        { id: "todos", name: "Todos" },
        ...categoryData.subcategories.map((subcategory) => ({
          id: subcategory.id,
          name: subcategory.name,
        })),
      ]
    : [];

  const filtered = useMemo(
    () => filterCards(visibleCards, { search, subcategoryId: activeSubcategory }),
    [visibleCards, search, activeSubcategory],
  );

  // Deterministic "next concept" hints. They only highlight — every category
  // stays reachable regardless of what is suggested.
  const suggestedCards = useMemo(() => {
    return getSuggestedIds(selectedCards)
      .map((id) => vocabulary.byId.get(id))
      .filter((card): card is CAACard => Boolean(card))
      .slice(0, 8);
  }, [selectedCards, vocabulary]);

  const suggestedIds = useMemo(
    () => new Set(suggestedCards.map((card) => card.id)),
    [suggestedCards],
  );

  const handleCategoryChange = (categoryId: string) => {
    setActiveCategory(categoryId);
    setActiveSubcategory("todos");
    setSearch("");
  };

  const handleCardSelect = useCallback((card: CAACard, element?: HTMLElement) => {
    // Cause → effect: the pictogram flies into the phrase bar.
    flyToPhraseBar(element, card);
    // Any new tap interrupts whatever is playing (no overlapping audio).
    stop();
    setIsSpeaking(false);
    setIsQuickAnswerSpeaking(false);
    setSpeakError(false);
    setSelectedCards((prev) => [...prev, card]);

    // "Falar ao tocar": speak this single word right away.
    if (getPreferences().speakOnTap) {
      setSpeakingCardId(card.id);
      const clear = () =>
        setSpeakingCardId((current) => (current === card.id ? null : current));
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

  // FALAR: speak the whole communication. Keep the cards visible while it plays
  // and only clear them once the audio finishes. On error, keep them for retry.
  const handleSpeak = useCallback(() => {
    if (selectedCards.length === 0 || isSpeaking) return;

    setSpeakError(false);
    setSpeakingCardId(null);
    setIsSpeaking(true);
    speakPhrase(selectedCards, {
      onEnd: () => {
        setIsSpeaking(false);
        setSelectedCards([]);
      },
      onError: () => {
        setIsSpeaking(false);
        setSpeakError(true);
      },
    });
  }, [selectedCards, isSpeaking]);

  const handleQuickAnswer = (text: string) => {
    stop();
    setIsSpeaking(false);
    setSpeakingCardId(null);
    setIsQuickAnswerSpeaking(true);
    speak(text, {
      onEnd: () => setIsQuickAnswerSpeaking(false),
      onError: () => setIsQuickAnswerSpeaking(false),
    });
  };

  const headerBtn = (active: boolean) => ({
    background: active ? "var(--color-primary)" : "#F1F3F8",
    color: active ? "#fff" : "var(--ink-soft)",
  });

  return (
    <div className="flex flex-col h-full" style={{ background: "var(--surface-sunken)" }}>
      {/* Header — kept quiet so it never competes with the communication */}
      <div
        className="flex items-center justify-between px-4 py-3 bg-white"
        style={{ borderBottom: "1px solid var(--hairline)" }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="flex items-center justify-center rounded-full"
            style={{ width: 36, height: 36, background: "#EEF1FE" }}
          >
            <span style={{ fontSize: 20 }}>🧑</span>
          </div>
          <p className="font-800" style={{ color: "var(--ink)", fontSize: 15 }}>
            Comunicação
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSearch((prev) => !prev)}
            className="press flex items-center justify-center rounded-xl"
            style={{ width: 40, height: 40, ...headerBtn(showSearch) }}
            aria-pressed={showSearch}
            aria-label="Buscar cartões"
          >
            <Icon.search size={19} strokeWidth={2} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setShowQuickAnswers((prev) => !prev)}
            className="press flex items-center gap-1.5 rounded-xl px-3"
            style={{ height: 40, fontSize: 13, fontWeight: 700, ...headerBtn(showQuickAnswers) }}
            aria-expanded={showQuickAnswers}
            aria-controls="quick-answers"
          >
            <Icon.quick size={16} strokeWidth={2.2} aria-hidden="true" />
            Rápido
          </button>
        </div>
      </div>

      <PhraseBar
        selectedCards={selectedCards}
        onRemove={handleRemove}
        onClear={handleClear}
        onSpeak={handleSpeak}
        isSpeaking={isSpeaking}
        error={speakError}
      />

      {showSearch && (
        <div
          className="px-3 py-2 bg-white"
          style={{ borderBottom: "1px solid var(--hairline)" }}
        >
          <div
            className="flex items-center gap-2 rounded-xl px-3"
            style={{ background: "var(--surface-sunken)", border: "1px solid var(--hairline)", height: 44 }}
          >
            <Icon.search size={17} strokeWidth={2} style={{ color: "var(--ink-faint)" }} aria-hidden="true" />
            <input
              type="text"
              value={search}
              autoFocus
              onChange={(event) => setSearch(event.target.value)}
              placeholder="O que você quer dizer?"
              className="flex-1 bg-transparent outline-none text-sm"
              style={{ color: "var(--ink)", fontWeight: 500 }}
              aria-label="Buscar cartões de comunicação"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="flex items-center justify-center"
                style={{ color: "var(--ink-faint)" }}
                aria-label="Limpar busca"
              >
                <Icon.close size={16} strokeWidth={2.4} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {suggestedCards.length > 0 && (
        <div
          className="bg-white px-3 py-2.5"
          style={{ borderBottom: "1px solid var(--hairline)" }}
        >
          <div className="flex items-center gap-1.5 mb-2" style={{ color: "var(--ink-faint)" }}>
            <Icon.suggestions size={13} strokeWidth={2.4} aria-hidden="true" />
            <span style={{ fontSize: 12, fontWeight: 700 }}>Sugestões</span>
          </div>
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {suggestedCards.map((card) => (
              <button
                key={`suggestion-${card.id}`}
                type="button"
                onClick={(event) => handleCardSelect(card, event.currentTarget)}
                className="press flex-shrink-0 flex items-center gap-1.5 rounded-xl px-2.5"
                style={{
                  background: "var(--surface)",
                  border: `1px solid ${card.borderColor}`,
                  color: "var(--ink)",
                  fontSize: 13,
                  fontWeight: 700,
                  minHeight: 40,
                }}
                aria-label={`Sugestão: ${card.word}`}
              >
                <span data-card-pictogram style={{ fontSize: 16 }}>{card.emoji}</span>
                <span>{card.word}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {showQuickAnswers && (
        <div
          id="quick-answers"
          className="bg-white px-3 py-3"
          style={{ borderBottom: "1px solid var(--hairline)" }}
        >
          <p className="mb-2" style={{ color: "var(--ink-faint)", fontSize: 12, fontWeight: 700 }}>
            Frases rápidas
          </p>
          <div className="flex flex-wrap gap-2">
            {quickAnswers.map((qa) => (
              <button
                key={qa.id}
                type="button"
                onClick={() => handleQuickAnswer(qa.text)}
                disabled={isQuickAnswerSpeaking}
                className="press flex items-center gap-1.5 rounded-xl px-3"
                style={{
                  background: "var(--surface)",
                  border: "1px solid var(--hairline)",
                  color: "var(--ink)",
                  fontSize: 13,
                  fontWeight: 700,
                  minHeight: 40,
                  opacity: isQuickAnswerSpeaking ? 0.65 : 1,
                }}
              >
                <span style={{ fontSize: 15 }}>{qa.emoji}</span>
                <span>{qa.text}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Secondary navigation: categories, then subcategories (lighter) */}
      <div
        className="flex gap-2 px-3 py-2 overflow-x-auto no-scrollbar bg-white"
        style={{ borderBottom: subcategories.length ? "none" : "1px solid var(--hairline)" }}
      >
        {categoryFilters.map((cat) => {
          const isActive = cat.id === activeCategory;
          const CatIcon = categoryIcon(cat.id);
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(cat.id)}
              className="press flex-shrink-0 flex items-center gap-1.5 rounded-xl px-3"
              style={{
                minHeight: 44,
                fontSize: 13,
                fontWeight: 700,
                background: isActive ? "var(--color-primary)" : "var(--surface)",
                color: isActive ? "#fff" : "var(--ink-soft)",
                border: isActive ? "1px solid var(--color-primary)" : "1px solid var(--hairline)",
              }}
              aria-pressed={isActive}
            >
              <CatIcon size={15} strokeWidth={2.2} aria-hidden="true" />
              {cat.label}
            </button>
          );
        })}
      </div>

      {subcategories.length > 0 && (
        <div
          className="flex gap-1.5 px-3 pb-2 pt-0.5 overflow-x-auto no-scrollbar bg-white"
          style={{ borderBottom: "1px solid var(--hairline)" }}
        >
          {subcategories.map((subcategory) => {
            const isActive = activeSubcategory === subcategory.id;
            return (
              <button
                key={subcategory.id}
                type="button"
                onClick={() => setActiveSubcategory(subcategory.id)}
                className="press flex-shrink-0 rounded-full px-3"
                style={{
                  minHeight: 40,
                  fontSize: 12.5,
                  fontWeight: 700,
                  background: isActive ? "var(--color-primary-light)" : "transparent",
                  color: isActive ? "var(--color-primary-dark)" : "var(--ink-faint)",
                }}
                aria-pressed={isActive}
              >
                {subcategory.name}
              </button>
            );
          })}
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3">
        {showAnchors && (
          <section className="anchor-zone p-2.5 mb-3" aria-label="Âncoras">
            <div className="flex items-center gap-1.5 px-1 pb-2" style={{ color: "#8A5A00" }}>
              <Icon.favorite size={15} strokeWidth={2.4} fill="#F5C451" aria-hidden="true" />
              <span style={{ fontSize: 13, fontWeight: 800 }}>Âncoras</span>
            </div>
            <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
              {anchorCards.map((card) => (
                <CommunicationCard
                  key={`anchor-${card.id}`}
                  card={card}
                  onSelect={handleCardSelect}
                  isAnchor
                  isSelected={selectedCards.some((selected) => selected.id === card.id)}
                  isSpeaking={speakingCardId === card.id}
                />
              ))}
            </div>
          </section>
        )}

        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3" style={{ color: "var(--ink-faint)" }}>
            <Icon.search size={40} strokeWidth={1.6} aria-hidden="true" />
            <p className="text-center" style={{ fontWeight: 600 }}>
              Nenhum cartão encontrado
            </p>
          </div>
        ) : (
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}
          >
            {filtered.map((card) => (
              <CommunicationCard
                key={card.id}
                card={card}
                onSelect={handleCardSelect}
                isSelected={selectedCards.some(
                  (selected) => selected.id === card.id,
                )}
                isSpeaking={speakingCardId === card.id}
                isSuggested={suggestedIds.has(card.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
