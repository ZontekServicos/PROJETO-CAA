import type { CAACard } from '../types';
import { Icon } from '../ui/icons';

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

/**
 * A single CAA card: concept pictogram + written word, always together.
 *
 * Visual states are deliberately quiet and clearly distinct:
 *   normal    → clean white surface, hairline border
 *   pressed   → small scale-down (.press)
 *   selected  → soft color tint + accent ring + check badge
 *   suggested → tiny dot hint, nothing more
 *   speaking  → gentle ring pulse + small audio badge
 */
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

  const discSize = isSmall ? 40 : 52;
  const emojiSize = isSmall ? 24 : 30;

  const borderColor = isSelected || isSpeaking ? card.textColor : 'var(--hairline)';
  const borderWidth = isSelected || isSpeaking ? 2 : 1;

  return (
    <button
      onClick={() => onSelect(card)}
      type="button"
      aria-pressed={Boolean(isSelected)}
      aria-label={`${card.word}${isSpeaking ? ', falando' : ''}`}
      className={`press relative flex flex-col items-center justify-center overflow-hidden${
        isSpeaking ? ' speaking-glow' : ''
      }${showSuggestedHint ? ' suggested-hint' : ''}`}
      style={{
        background: isSelected ? card.bgColor : 'var(--surface)',
        border: `${borderWidth}px solid ${borderColor}`,
        borderRadius: 'var(--r-lg)',
        boxShadow: isSelected ? 'none' : 'var(--shadow-soft)',
        minHeight: isSmall ? 88 : 108,
        gap: isSmall ? 6 : 8,
        padding: isSmall ? '10px 6px' : '12px 8px',
      }}
    >
      {isSelected && !isSpeaking && (
        <span
          className="absolute flex items-center justify-center rounded-full text-white"
          style={{ top: 6, right: 6, background: card.textColor, width: 18, height: 18 }}
        >
          <Icon.check size={12} strokeWidth={3} aria-hidden="true" />
        </span>
      )}
      {isSpeaking && (
        <span
          className="absolute flex items-center justify-center rounded-full"
          style={{ top: 6, right: 6, width: 18, height: 18, color: card.textColor }}
          aria-hidden="true"
        >
          <Icon.speak size={14} strokeWidth={2.4} />
        </span>
      )}

      <span
        className="flex items-center justify-center rounded-full flex-shrink-0"
        style={{
          width: discSize,
          height: discSize,
          background: isSelected ? 'rgba(255,255,255,0.6)' : card.bgColor,
        }}
      >
        <span style={{ fontSize: emojiSize, lineHeight: 1 }}>{card.emoji}</span>
      </span>

      <span
        className="text-center leading-tight"
        style={{
          color: 'var(--ink)',
          fontSize: isSmall ? 12 : 13.5,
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
