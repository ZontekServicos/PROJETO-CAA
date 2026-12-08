import { memo, useState } from 'react';
import type { CAACard } from '../types';
import { Icon } from '../ui/icons';

interface CommunicationCardProps {
  card: CAACard;
  /** `element` is the tapped card, used for the fly-to-phrase animation. */
  onSelect: (card: CAACard, element: HTMLElement) => void;
  isSelected?: boolean;
  /** The word on this card is being spoken right now. */
  isSpeaking?: boolean;
  /** This card is a suggested next concept (hint only, never a requirement). */
  isSuggested?: boolean;
  /** Rendered inside the anchors zone: strong, stable highlight. */
  isAnchor?: boolean;
  size?: 'normal' | 'small';
}

/**
 * A single CAA card: concept pictogram (emoji or photo) + written word.
 *
 * Visual states:
 *   pressed   → scale 0.95 (.press)
 *   chosen    → one-shot glow + bounce (.select-glow), cause → effect
 *   selected  → soft color tint + accent ring + check badge
 *   anchor    → golden border with a raised edge + star badge
 *   favorite  → small star in the grid (the card never moves)
 *   suggested → tiny dot hint, nothing more
 *   speaking  → gentle ring pulse + small audio badge
 */
function CommunicationCard({
  card,
  onSelect,
  isSelected,
  isSpeaking,
  isSuggested,
  isAnchor,
  size = 'normal',
}: CommunicationCardProps) {
  const [glowKey, setGlowKey] = useState(0);
  const isSmall = size === 'small';
  const showSuggestedHint = Boolean(isSuggested) && !isSelected && !isSpeaking;
  const showStar = (isAnchor || card.favorite) && !isSelected && !isSpeaking;

  // "normal" follows Ajustes → Tamanho dos cartões through CSS variables, so a
  // size change restyles the grid without re-rendering any card.
  const discSize = isSmall ? 40 : 'var(--card-disc)';
  const emojiSize = isSmall ? 24 : 'var(--card-emoji)';

  const borderColor = isSelected || isSpeaking ? card.textColor : 'var(--hairline)';
  const borderWidth = isSelected || isSpeaking ? 2 : 1;

  const classes = [
    'press relative flex flex-col items-center justify-center overflow-hidden',
    isSpeaking && 'speaking-glow',
    showSuggestedHint && 'suggested-hint',
    isAnchor && 'anchor-card',
    glowKey > 0 && 'select-glow',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      // The glow class is removed when its animation ends, so the next tap replays it.
      onClick={(event) => {
        setGlowKey((key) => key + 1);
        onSelect(card, event.currentTarget);
      }}
      onAnimationEnd={(event) => {
        if (event.animationName === 'selectGlow') setGlowKey(0);
      }}
      type="button"
      aria-pressed={Boolean(isSelected)}
      aria-label={`${card.word}${isAnchor || card.favorite ? ', acesso rápido' : ''}${isSpeaking ? ', falando' : ''}`}
      className={classes}
      style={{
        ['--glow' as string]: card.textColor,
        background: isSelected ? card.bgColor : 'var(--surface)',
        border: `${borderWidth}px solid ${borderColor}`,
        borderRadius: 'var(--r-lg)',
        boxShadow: isSelected ? 'none' : 'var(--shadow-soft)',
        minHeight: isSmall ? 88 : 'var(--card-min-h)',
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
      {showStar && (
        <span
          className="absolute flex items-center justify-center"
          style={{ top: 6, right: 6, color: '#E9A800' }}
          aria-hidden="true"
        >
          <Icon.favorite size={isAnchor ? 16 : 13} strokeWidth={2.4} fill="#F5C451" />
        </span>
      )}

      <span
        data-card-pictogram
        className="flex items-center justify-center rounded-full flex-shrink-0 overflow-hidden"
        style={{
          width: discSize,
          height: discSize,
          background: isSelected ? 'rgba(255,255,255,0.6)' : card.bgColor,
        }}
      >
        {card.image ? (
          <img src={card.image} alt="" className="w-full h-full object-cover" draggable={false} />
        ) : (
          <span style={{ fontSize: emojiSize, lineHeight: 1 }}>{card.emoji}</span>
        )}
      </span>

      <span
        className="text-center leading-tight"
        style={{
          // Selected = pastel background: keep the word dark in every theme.
          color: isSelected ? 'var(--on-pastel)' : 'var(--ink)',
          fontSize: isSmall ? 12 : 'var(--card-font)',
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

/**
 * Memoized: a card re-renders only when its own props change. The screens pass
 * stable `onSelect` callbacks and LayoutService returns the same card object
 * while nothing about that card changed, so favoriting or reordering touches
 * only the cards involved — not the whole grid.
 */
export default memo(CommunicationCard);
