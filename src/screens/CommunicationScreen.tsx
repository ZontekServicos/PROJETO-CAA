import { useState, useCallback, useEffect, useMemo } from "react";
import type { CAACard } from "../types";
import {
  basicCards,
  categories,
  categoryCards,
  quickAnswers,
} from "../data/cards";
import { getSuggestedIds } from "../data/suggestions";
import CommunicationCard from "../components/CommunicationCard";
import PhraseBar from "../components/PhraseBar";
import { speak, speakPhrase, stop } from "../services/speechService";
import { getPreferences } from "../services/preferences";

const communicationCards = Array.from(
  new Map(
    [...basicCards, ...Object.values(categoryCards).flat()].map((card) => [
      card.id,
      card,
    ]),
  ).values(),
);

const cardsById = new Map(communicationCards.map((card) => [card.id, card]));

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
  const [speakingCardId, setSpeakingCardId] = useState<string | null>(null);
  const [speakError, setSpeakError] = useState(false);
  const [search, setSearch] = useState("");
  const [showQuickAnswers, setShowQuickAnswers] = useState(false);

  useEffect(() => stop, []);

  const categoryData =
    categories.find((category) => category.id === activeCategory) ?? null;

  const subcategories = categoryData?.subcategories?.length
    ? [
        { id: "todos", name: "Todos", emoji: "📚" },
        ...categoryData.subcategories.map((subcategory) => ({
          id: subcategory.id,
          name: subcategory.name,
          emoji: subcategory.emoji,
        })),
      ]
    : [{ id: "todos", name: "Todos", emoji: "📚" }];

  const visibleCards =
    categoryData?.subcategories?.flatMap((subcategory) => subcategory.items) ??
    communicationCards.filter((card) => card.category === activeCategory);

  const filtered = visibleCards.filter((card) => {
    const matchesSearch =
      !search || card.word.toLowerCase().includes(search.toLowerCase());
    const matchesSubcategory =
      activeSubcategory === "todos" || card.subcategory === activeSubcategory;
    return matchesSearch && matchesSubcategory;
  });

  // Deterministic "next concept" hints. They only highlight — every category
  // stays reachable regardless of what is suggested.
  const suggestedCards = useMemo(() => {
    return getSuggestedIds(selectedCards)
      .map((id) => cardsById.get(id))
      .filter((card): card is CAACard => Boolean(card))
      .slice(0, 8);
  }, [selectedCards]);

  const suggestedIds = useMemo(
    () => new Set(suggestedCards.map((card) => card.id)),
    [suggestedCards],
  );

  const handleCategoryChange = (categoryId: string) => {
    setActiveCategory(categoryId);
    setActiveSubcategory("todos");
    setSearch("");
  };

  const handleCardSelect = useCallback((card: CAACard) => {
    // Any new tap interrupts whatever is playing (no overlapping audio).
    stop();
    setIsSpeaking(false);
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
    setIsSpeaking(true);
    speak(text, {
      onEnd: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  return (
    <div className="flex flex-col h-full" style={{ background: "#F5F7FF" }}>
      <div className="flex items-center justify-between px-4 pt-4 pb-2 bg-white border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div
            className="flex items-center justify-center rounded-full"
            style={{ width: 40, height: 40, background: "#EEF1FE" }}
          >
            <span style={{ fontSize: 22 }}>🧑</span>
          </div>
          <div>
            <p className="text-xs font-600" style={{ color: "#9CA3AF" }}>
              Olá!
            </p>
            <p className="font-800 text-sm" style={{ color: "#1E1E2E" }}>
              Comunicação
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowQuickAnswers((prev) => !prev)}
          className="flex items-center justify-center rounded-xl text-sm font-700 px-3 py-2 transition-colors"
          style={{
            background: showQuickAnswers ? "#4F6EF7" : "#EEF1FE",
            color: showQuickAnswers ? "white" : "#4F6EF7",
          }}
          aria-expanded={showQuickAnswers}
          aria-controls="quick-answers"
        >
          ⚡ Rápido
        </button>
      </div>

      <PhraseBar
        selectedCards={selectedCards}
        onRemove={handleRemove}
        onClear={handleClear}
        onSpeak={handleSpeak}
        isSpeaking={isSpeaking}
        error={speakError}
      />

      {suggestedCards.length > 0 && (
        <div className="bg-white border-b border-gray-100 px-3 py-2.5">
          <p className="text-xs font-700 mb-2" style={{ color: "#9CA3AF" }}>
            SUGESTÕES
          </p>
          <div
            className="flex gap-2 overflow-x-auto pb-1"
            style={{ scrollbarWidth: "none" }}
          >
            {suggestedCards.map((card) => (
              <button
                key={`suggestion-${card.id}`}
                onClick={() => handleCardSelect(card)}
                className="card-press flex-shrink-0 flex items-center gap-1.5 rounded-xl px-3 py-2 border-2 font-700 text-sm"
                style={{
                  background: card.bgColor,
                  color: card.textColor,
                  borderColor: card.textColor,
                  minHeight: 44,
                }}
                aria-label={`Sugestão: ${card.word}`}
              >
                <span style={{ fontSize: 18 }}>{card.emoji}</span>
                <span>{card.word}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {showQuickAnswers && (
        <div
          id="quick-answers"
          className="bg-white border-b border-gray-100 px-3 py-3"
        >
          <p className="text-xs font-700 mb-2" style={{ color: "#9CA3AF" }}>
            FRASES RÁPIDAS
          </p>
          <div className="flex flex-wrap gap-2">
            {quickAnswers.map((qa) => (
              <button
                key={qa.id}
                onClick={() => handleQuickAnswer(qa.text)}
                className="card-press flex items-center gap-1.5 rounded-xl px-3 py-2 font-700 text-sm border"
                style={{
                  background: qa.bg,
                  color: qa.color,
                  borderColor: qa.bg,
                }}
              >
                <span>{qa.emoji}</span>
                <span>{qa.text}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="px-3 py-2 bg-white border-b border-gray-100">
        <div
          className="flex items-center gap-2 rounded-xl px-3 py-2.5 border"
          style={{ background: "#F5F7FF", borderColor: "#E2E8F0" }}
        >
          <span style={{ fontSize: 18, opacity: 0.5 }}>🔍</span>
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="O que você quer dizer?"
            className="flex-1 bg-transparent outline-none font-500 text-sm"
            style={{ color: "#1E1E2E" }}
            aria-label="Buscar cartões de comunicação"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="text-gray-400 font-700"
              aria-label="Limpar busca"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      <div
        className="flex gap-2 px-3 py-2 overflow-x-auto bg-white border-b border-gray-100"
        style={{ scrollbarWidth: "none" }}
      >
        {categoryFilters.map((cat) => {
          const isActive = cat.id === activeCategory;
          return (
            <button
              key={cat.id}
              onClick={() => handleCategoryChange(cat.id)}
              className="flex-shrink-0 rounded-xl px-3 py-1.5 text-sm font-700 transition-colors"
              style={{
                background: isActive ? "#4F6EF7" : "#EEF1FE",
                color: isActive ? "white" : "#4F6EF7",
                minHeight: 44,
              }}
              aria-pressed={isActive}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {categoryData && (
        <div className="bg-white border-b border-gray-100 px-3 py-3">
          <div className="flex items-center gap-2 mb-3">
            <span style={{ fontSize: 24 }}>{categoryData.emoji}</span>
            <div>
              <p className="text-xs font-700" style={{ color: "#9CA3AF" }}>
                Categoria
              </p>
              <p className="font-800 text-sm" style={{ color: "#1E1E2E" }}>
                {categoryData.name}
              </p>
            </div>
          </div>

          <div
            className="flex gap-2 overflow-x-auto pb-1"
            style={{ scrollbarWidth: "none" }}
          >
            {subcategories.map((subcategory) => {
              const isActive = activeSubcategory === subcategory.id;
              return (
                <button
                  key={subcategory.id}
                  onClick={() => setActiveSubcategory(subcategory.id)}
                  className="flex-shrink-0 rounded-xl px-3 py-1.5 text-xs font-700"
                  style={{
                    background: isActive ? "#4F6EF7" : "#EEF1FE",
                    color: isActive ? "white" : "#4F6EF7",
                    minHeight: 44,
                  }}
                  aria-pressed={isActive}
                >
                  {subcategory.emoji} {subcategory.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <span style={{ fontSize: 48 }}>🔍</span>
            <p className="font-600 text-center" style={{ color: "#9CA3AF" }}>
              Nenhum cartão encontrado nesta categoria
            </p>
          </div>
        ) : (
          <div
            className="grid gap-2.5"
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
