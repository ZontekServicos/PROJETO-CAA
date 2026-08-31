import { useEffect, useMemo, useState } from "react";
import type { CAACard } from "../types";
import { categories, categoryCards, basicCards } from "../data/cards";
import CommunicationCard from "../components/CommunicationCard";
import PhraseBar from "../components/PhraseBar";
import { speak, speakPhrase, stop } from "../services/speechService";
import { getPreferences } from "../services/preferences";
import { Icon, categoryIcon } from "../ui/icons";

export default function CategoriesScreen() {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [selectedCards, setSelectedCards] = useState<CAACard[]>([]);
  const [search, setSearch] = useState("");
  const [activeSubcategory, setActiveSubcategory] = useState<string>("todos");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speakingCardId, setSpeakingCardId] = useState<string | null>(null);
  const [speakError, setSpeakError] = useState(false);

  useEffect(() => stop, []);

  const currentCat = categories.find(
    (category) => category.id === activeCategory,
  );

  const currentCards = useMemo(() => {
    if (!activeCategory) return [];
    const cards =
      currentCat?.subcategories?.flatMap((subcategory) => subcategory.items) ??
      categoryCards[activeCategory] ??
      basicCards.filter((card) => card.category === activeCategory);

    return cards;
  }, [activeCategory, currentCat]);

  const subcategories = useMemo(() => {
    if (!currentCat?.subcategories || currentCat.subcategories.length === 0) {
      return [];
    }

    return [
      { id: "todos", name: "Todos" },
      ...currentCat.subcategories.map((subcategory) => ({
        id: subcategory.id,
        name: subcategory.name,
      })),
    ];
  }, [currentCat]);

  const filteredCards = useMemo(
    () =>
      currentCards.filter((card) => {
        const matchesSearch =
          !search || card.word.toLowerCase().includes(search.toLowerCase());
        const matchesSubcategory =
          activeSubcategory === "todos" ||
          card.subcategory === activeSubcategory;
        return matchesSearch && matchesSubcategory;
      }),
    [activeSubcategory, currentCards, search],
  );

  const handleCategorySelect = (categoryId: string) => {
    setActiveCategory(categoryId);
    setActiveSubcategory("todos");
    setSearch("");
  };

  const handleCardSelect = (card: CAACard) => {
    stop();
    setIsSpeaking(false);
    setSpeakError(false);
    setSelectedCards((prev) => [...prev, card]);
    if (getPreferences().speakOnTap) {
      setSpeakingCardId(card.id);
      const clear = () =>
        setSpeakingCardId((current) => (current === card.id ? null : current));
      speak(card.word, { onEnd: clear, onError: clear });
    } else {
      setSpeakingCardId(null);
    }
  };

  const handleRemove = (index: number) => {
    stop();
    setIsSpeaking(false);
    setSpeakingCardId(null);
    setSpeakError(false);
    setSelectedCards((prev) => prev.filter((_, cardIndex) => cardIndex !== index));
  };

  const handleClear = () => {
    stop();
    setIsSpeaking(false);
    setSpeakingCardId(null);
    setSpeakError(false);
    setSelectedCards([]);
  };

  const handleSpeak = () => {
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
  };

  if (activeCategory && currentCat) {
    const CatIcon = categoryIcon(currentCat.id);
    return (
      <div className="flex flex-col h-full" style={{ background: "var(--surface-sunken)" }}>
        {/* Context: back + title is enough on mobile — no breadcrumbs */}
        <div
          className="flex items-center gap-3 px-3 py-3 bg-white"
          style={{ borderBottom: "1px solid var(--hairline)" }}
        >
          <button
            type="button"
            onClick={() => {
              if (activeSubcategory !== "todos") {
                setActiveSubcategory("todos");
                return;
              }
              setActiveCategory(null);
              setSearch("");
              handleClear();
            }}
            className="press flex items-center justify-center rounded-xl flex-shrink-0"
            style={{ width: 40, height: 40, background: "#F1F3F8", color: "var(--ink-soft)" }}
            aria-label={activeSubcategory !== "todos" ? `Voltar para ${currentCat.name}` : "Voltar para categorias"}
          >
            <Icon.back size={20} strokeWidth={2.2} aria-hidden="true" />
          </button>

          <div
            className="flex items-center justify-center rounded-xl flex-shrink-0"
            style={{ width: 40, height: 40, background: currentCat.bgColor, color: currentCat.textColor }}
          >
            <CatIcon size={20} strokeWidth={2.2} aria-hidden="true" />
          </div>

          <div className="flex-1 min-w-0">
            <h2 className="font-800 truncate" style={{ color: "var(--ink)", fontSize: 16 }}>
              {currentCat.name}
            </h2>
            <p className="text-xs" style={{ color: "var(--ink-faint)", fontWeight: 500 }}>
              {filteredCards.length} cartões
            </p>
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

        <div className="px-3 py-2 bg-white" style={{ borderBottom: "1px solid var(--hairline)" }}>
          <div
            className="flex items-center gap-2 rounded-xl px-3"
            style={{ background: "var(--surface-sunken)", border: "1px solid var(--hairline)", height: 44 }}
          >
            <Icon.search size={17} strokeWidth={2} style={{ color: "var(--ink-faint)" }} aria-hidden="true" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Buscar em ${currentCat.name}`}
              className="flex-1 bg-transparent outline-none text-sm"
              style={{ color: "var(--ink)", fontWeight: 500 }}
              aria-label={`Buscar cartões em ${currentCat.name}`}
            />
          </div>
        </div>

        {subcategories.length > 0 && (
          <div
            className="flex gap-1.5 px-3 py-2 overflow-x-auto no-scrollbar bg-white"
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
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}
          >
            {filteredCards.map((card) => (
              <CommunicationCard
                key={card.id}
                card={card}
                onSelect={handleCardSelect}
                isSelected={selectedCards.some(
                  (selected) => selected.id === card.id,
                )}
                isSpeaking={speakingCardId === card.id}
              />
            ))}

            <button
              type="button"
              disabled
              aria-label="Adicionar cartão (indisponível nesta versão)"
              className="flex flex-col items-center justify-center rounded-2xl gap-1.5"
              style={{
                minHeight: 108,
                border: "1px dashed #CBD3E0",
                color: "var(--ink-faint)",
              }}
            >
              <Icon.add size={22} strokeWidth={2} aria-hidden="true" />
              <span className="font-700 text-xs">Adicionar</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full" style={{ background: "var(--surface-sunken)" }}>
      <div className="px-4 pt-5 pb-3 bg-white" style={{ borderBottom: "1px solid var(--hairline)" }}>
        <h2 className="font-800" style={{ color: "var(--ink)", fontSize: 20 }}>
          Categorias
        </h2>
        <p className="text-sm mt-0.5" style={{ color: "var(--ink-faint)", fontWeight: 500 }}>
          Toque para ver os cartões
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <div
          className="grid gap-2.5"
          style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}
        >
          {categories.map((cat) => {
            const CatIcon = categoryIcon(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategorySelect(cat.id)}
                className="press flex flex-col items-start gap-3 rounded-2xl p-4 text-left bg-white"
                style={{ border: "1px solid var(--hairline)", boxShadow: "var(--shadow-soft)" }}
              >
                <span
                  className="flex items-center justify-center rounded-xl"
                  style={{ width: 44, height: 44, background: cat.bgColor, color: cat.textColor }}
                >
                  <CatIcon size={22} strokeWidth={2.2} aria-hidden="true" />
                </span>
                <div>
                  <p className="font-800" style={{ color: "var(--ink)", fontSize: 15 }}>
                    {cat.name}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--ink-faint)", fontWeight: 600 }}>
                    {cat.cardCount} cartões
                  </p>
                </div>
              </button>
            );
          })}

          <button
            type="button"
            disabled
            aria-label="Nova categoria (indisponível nesta versão)"
            className="flex flex-col items-center justify-center rounded-2xl gap-2 py-6"
            style={{ border: "1px dashed #CBD3E0", color: "var(--ink-faint)" }}
          >
            <Icon.add size={28} strokeWidth={2} aria-hidden="true" />
            <p className="font-700 text-sm">Nova categoria</p>
          </button>
        </div>
      </div>
    </div>
  );
}
