import type { CAACard } from '../types';

interface CommunicationCardProps {
  card: CAACard;
  onSelect: (card: CAACard) => void;
  isSelected?: boolean;
  /** The word on this card is being spoken right now. */
  isSpeaking?: boolean;
  /** This card is a suggested next concept (hint only, never a requirement). */
  isSuggested?: boolean;
  size?: 'normal' | 'small';
}

export default function CommunicationCard({
  card,
  onSelect,
  isSelected,
  isSpeaking,
  isSuggested,
  size = 'normal',
}: CommunicationCardProps) {
  const isSmall = size === 'small';
  const showSuggestedHint = Boolean(isSuggested) && !isSelected && !isSpeaking;

  return (
    <button
      onClick={() => onSelect(card)}
      type="button"
      aria-pressed={Boolean(isSelected)}
      aria-label={`${card.word}${isSpeaking ? ", falando" : ""}`}
      className={`card-press flex flex-col items-center justify-center rounded-2xl border-2 transition-all relative overflow-hidden${
        isSpeaking ? ' speaking-glow' : ''
      }${showSuggestedHint ? ' suggested-hint' : ''}`}
      style={{
        background: isSelected ? card.textColor : card.bgColor,
        borderColor: isSpeaking
          ? card.textColor
          : isSelected
            ? card.textColor
            : showSuggestedHint
              ? card.textColor
              : card.borderColor,
        boxShadow: isSelected
          ? `0 4px 12px ${card.textColor}40`
          : '0 2px 6px rgba(0,0,0,0.08)',
        minHeight: isSmall ? 80 : 100,
        gap: isSmall ? 4 : 6,
        padding: isSmall ? '8px 4px' : '10px 6px',
      }}
    >
      {isSelected && (
        <span
          className="absolute top-1 right-1 rounded-full flex items-center justify-center text-white"
          style={{ background: card.textColor, width: 16, height: 16, fontSize: 9 }}
        >
          ✓
        </span>
      )}
      {isSpeaking && (
        <span
          className="absolute top-1 right-1 rounded-full flex items-center justify-center"
          style={{ width: 16, height: 16, fontSize: 10 }}
          aria-hidden="true"
        >
          🔊
        </span>
      )}
      <span style={{ fontSize: isSmall ? 26 : 34, lineHeight: 1 }}>{card.emoji}</span>
      <span
        className="font-700 text-center leading-tight"
        style={{
          color: isSelected ? '#fff' : card.textColor,
          fontSize: isSmall ? 11 : 13,
          fontWeight: 700,
          maxWidth: '100%',
          wordBreak: 'break-word',
        }}
      >
        {card.word}
      </span>
    </button>
  );
}
