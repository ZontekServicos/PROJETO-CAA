import type { CAACard } from '../types';
import { buildPhrase } from '../utils/phrase';
import { Icon } from '../ui/icons';

interface PhraseBarProps {
  selectedCards: CAACard[];
  onRemove: (index: number) => void;
  onClear: () => void;
  onSpeak: () => void;
  isSpeaking: boolean;
  /** The last FALAR attempt failed; cards are kept so the user can retry. */
  error?: boolean;
}

export default function PhraseBar({
  selectedCards,
  onRemove,
  onClear,
  onSpeak,
  isSpeaking,
  error,
}: PhraseBarProps) {
  const phrase = buildPhrase(selectedCards);
  const hasCards = selectedCards.length > 0;

  return (
    <div
      className={`flex flex-col gap-2 px-3 pt-2.5 pb-2.5 bg-surface transition-colors${
        isSpeaking ? ' phrase-active' : ''
      }`}
      style={{ borderBottom: '1px solid var(--hairline)' }}
    >
      {/* Chips row — the communication being built is the visual priority.
          `data-phrase-target` is where tapped cards fly to (flyToPhraseBar). */}
      <div
        data-phrase-target
        className="flex items-center gap-2 overflow-x-auto no-scrollbar"
        style={{ minHeight: 46 }}
      >
        {hasCards ? (
          selectedCards.map((card, idx) => (
            <button
              key={`${card.id}-${idx}`}
              data-phrase-chip
              type="button"
              onClick={() => onRemove(idx)}
              className="chip-land press flex-shrink-0 flex items-center gap-1.5 rounded-xl pl-2 pr-1.5 py-1.5"
              style={{
                background: card.bgColor,
                border: `1px solid ${card.borderColor}`,
                minHeight: 44,
                animationDelay: isSpeaking ? `${idx * 120}ms` : undefined,
              }}
              aria-label={`Remover ${card.word}`}
            >
              {card.image ? (
                <img src={card.image} alt="" className="rounded-md object-cover" style={{ width: 22, height: 22 }} />
              ) : (
                <span style={{ fontSize: 18 }}>{card.emoji}</span>
              )}
              <span className="text-sm" style={{ color: 'var(--on-pastel)', fontWeight: 700 }}>
                {card.word}
              </span>
              <span
                className="flex items-center justify-center rounded-full"
                style={{ width: 18, height: 18, background: 'rgba(255,255,255,0.55)', color: card.textColor }}
                aria-hidden="true"
              >
                <Icon.close size={12} strokeWidth={3} />
              </span>
            </button>
          ))
        ) : (
          <p className="text-sm px-1" style={{ color: 'var(--ink-faint)', fontWeight: 600 }}>
            Escolha uma opção
          </p>
        )}
      </div>

      {error && hasCards && (
        <p role="alert" className="text-xs px-1" style={{ color: '#B42318', fontWeight: 700 }}>
          Não foi possível falar agora. Toque em FALAR para tentar de novo.
        </p>
      )}

      {/* Action row — FALAR sits right next to the phrase, large and obvious */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onRemove(selectedCards.length - 1)}
          disabled={!hasCards}
          className="press flex items-center justify-center rounded-xl"
          style={{
            width: 46,
            height: 46,
            background: 'var(--neutral-soft)',
            color: 'var(--ink-soft)',
            opacity: hasCards ? 1 : 0.4,
          }}
          aria-label="Apagar último cartão"
        >
          <Icon.erase size={20} strokeWidth={2} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onClear}
          disabled={!hasCards}
          className="press flex items-center justify-center rounded-xl"
          style={{
            width: 46,
            height: 46,
            background: 'var(--neutral-soft)',
            color: 'var(--ink-soft)',
            opacity: hasCards ? 1 : 0.4,
          }}
          aria-label="Limpar tudo"
        >
          <Icon.clear size={19} strokeWidth={2} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onSpeak}
          disabled={!hasCards || isSpeaking}
          className={`flex-1 flex items-center justify-center gap-2 rounded-xl font-800 text-white press ${
            isSpeaking ? 'speak-pulse' : ''
          }`}
          style={{
            minHeight: 46,
            background: hasCards ? (isSpeaking ? 'var(--color-speak-dark)' : 'var(--color-speak)') : 'var(--switch-off)',
            fontSize: 15,
            letterSpacing: 0.3,
            boxShadow: hasCards && !isSpeaking ? '0 4px 14px rgba(5,150,105,0.28)' : 'none',
            cursor: hasCards && !isSpeaking ? 'pointer' : 'not-allowed',
          }}
          aria-label={hasCards ? `Falar: ${phrase}` : 'Falar'}
          aria-live="polite"
        >
          <Icon.speak size={20} strokeWidth={2.4} aria-hidden="true" />
          {isSpeaking ? 'Falando…' : 'FALAR'}
        </button>
      </div>
    </div>
  );
}
