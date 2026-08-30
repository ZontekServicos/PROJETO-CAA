import type { CAACard } from '../types';
import { buildPhrase } from '../utils/phrase';

interface PhraseBarProps {
  selectedCards: CAACard[];
  onRemove: (index: number) => void;
  onClear: () => void;
  onSpeak: () => void;
  isSpeaking: boolean;
  /** The last FALAR attempt failed; cards are kept so the user can retry. */
  error?: boolean;
}

export default function PhraseBar({ selectedCards, onRemove, onClear, onSpeak, isSpeaking, error }: PhraseBarProps) {
  const phrase = buildPhrase(selectedCards);
  const hasCards = selectedCards.length > 0;

  return (
    <div className="flex flex-col gap-2 px-3 pt-3 pb-2 bg-white border-b border-gray-100">
      {/* Chips row */}
      <div className="flex items-center gap-1.5 min-h-12 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
        {hasCards ? (
          selectedCards.map((card, idx) => (
            <button
              key={`${card.id}-${idx}`}
              type="button"
              onClick={() => onRemove(idx)}
              className="chip-pop flex-shrink-0 flex items-center gap-1 rounded-xl px-2 py-1.5 border"
              style={{ background: card.bgColor, borderColor: card.borderColor, minHeight: 44 }}
              aria-label={`Remover ${card.word}`}
            >
              <span style={{ fontSize: 18 }}>{card.emoji}</span>
              <span className="font-700 text-sm" style={{ color: card.textColor }}>
                {card.word}
              </span>
              <span aria-hidden="true" className="font-800" style={{ color: card.textColor }}>×</span>
            </button>
          ))
        ) : (
          <p className="text-sm text-gray-400 font-500 italic px-1">
            Toque nos cartões para montar uma frase...
          </p>
        )}
      </div>

      {error && hasCards && (
        <p role="alert" className="text-xs font-700 px-1" style={{ color: '#991B1B' }}>
          Não foi possível falar agora. Toque em FALAR para tentar de novo.
        </p>
      )}

      {/* Action buttons */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => onRemove(selectedCards.length - 1)}
          disabled={!hasCards}
          className="flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-700 transition-opacity"
          style={{ background: '#FEF3C7', color: '#92400E', opacity: hasCards ? 1 : 0.4 }}
          aria-label="Apagar último cartão"
        >
          <span>⌫</span>
          <span className="hidden sm:inline">Apagar</span>
        </button>

        <button
          onClick={onClear}
          disabled={!hasCards}
          className="flex items-center gap-1 rounded-xl px-3 py-2 text-sm font-700 transition-opacity"
          style={{ background: '#FEE2E2', color: '#991B1B', opacity: hasCards ? 1 : 0.4 }}
          aria-label="Limpar frase"
        >
          <span>✕</span>
          <span className="hidden sm:inline">Limpar</span>
        </button>

        <button
          onClick={onSpeak}
          disabled={!hasCards || isSpeaking}
          className={`flex-1 flex items-center justify-center gap-2 rounded-xl py-2.5 font-800 text-white transition-all ${hasCards && !isSpeaking ? 'speak-pulse' : ''}`}
          style={{
            background: hasCards ? (isSpeaking ? '#047857' : '#059669') : '#D1D5DB',
            fontSize: 15,
            boxShadow: hasCards ? '0 4px 12px rgba(5,150,105,0.4)' : 'none',
            cursor: hasCards && !isSpeaking ? 'pointer' : 'not-allowed',
          }}
          aria-label={`Falar: ${phrase}`}
          aria-live="polite"
        >
          <span style={{ fontSize: 20 }}>{isSpeaking ? '🔊' : '🔊'}</span>
          {isSpeaking ? 'Falando...' : 'FALAR'}
        </button>
      </div>
    </div>
  );
}
