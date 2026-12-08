import { memo, useCallback, useRef, useState, type CSSProperties, type DragEvent } from 'react';
import type { CAACard } from '../../types';
import { layoutService } from '../../services/layoutService';
import { useHomeLayout } from '../../hooks/useVocabulary';
import { Icon } from '../../ui/icons';

const COLUMNS = 3;

const position = (index: number) => ({
  row: Math.floor(index / COLUMNS) + 1,
  col: (index % COLUMNS) + 1,
});

interface RowProps {
  card: CAACard;
  index: number;
  isLast: boolean;
  isDragging: boolean;
  isMoved: boolean;
  onMove: (card: CAACard, toIndex: number) => void;
  onDragStart: (cardId: string) => void;
  onDragOverRow: (row: HTMLElement, cardId: string) => void;
  onDropAt: (index: number, draggedId: string) => void;
  onDragEnd: () => void;
  onGlowEnd: (cardId: string) => void;
}

const arrowStyle = (disabled: boolean): CSSProperties => ({
  width: 40,
  height: 40,
  background: 'var(--color-primary-light)',
  color: 'var(--color-primary)',
  opacity: disabled ? 0.35 : 1,
});

/**
 * One row of the order list. Memoized: moving a card with the arrows
 * re-renders only the two rows that swapped places, not the whole list.
 */
const ReorderRow = memo(function ReorderRow({
  card,
  index,
  isLast,
  isDragging,
  isMoved,
  onMove,
  onDragStart,
  onDragOverRow,
  onDropAt,
  onDragEnd,
  onGlowEnd,
}: RowProps) {
  const isFirst = index === 0;
  const { row, col } = position(index);

  return (
    <li
      draggable
      onDragStart={(event: DragEvent) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', card.id);
        onDragStart(card.id);
      }}
      onDragOver={(event: DragEvent) => {
        event.preventDefault();
        onDragOverRow(event.currentTarget as HTMLElement, card.id);
      }}
      onDrop={(event: DragEvent) => {
        event.preventDefault();
        onDropAt(index, event.dataTransfer.getData('text/plain'));
      }}
      onDragEnd={onDragEnd}
      onAnimationEnd={() => onGlowEnd(card.id)}
      className={`reorder-row relative flex items-center gap-2.5 bg-surface rounded-2xl pl-2 pr-2 py-2 transition-opacity${isMoved ? ' select-glow' : ''}`}
      style={{
        ['--glow' as string]: 'var(--color-primary)',
        border: '1px solid var(--hairline)',
        marginTop: col === 1 && !isFirst ? 8 : 0,
        opacity: isDragging ? 0.4 : 1,
        boxShadow: 'var(--shadow-soft)',
      }}
    >
      <span className="hidden sm:flex cursor-grab" style={{ color: '#A3ACBC' }} aria-hidden="true">
        <Icon.drag size={18} />
      </span>

      <span
        className="flex flex-col items-center justify-center rounded-lg flex-shrink-0 text-center"
        style={{ width: 40, background: 'var(--neutral-soft)', color: 'var(--ink-soft)', padding: '3px 0' }}
        aria-label={`Linha ${row}, coluna ${col}`}
      >
        <span style={{ fontSize: 15, fontWeight: 900, lineHeight: 1.1 }}>{index + 1}</span>
        <span style={{ fontSize: 9.5, fontWeight: 700 }}>
          L{row}·C{col}
        </span>
      </span>

      <span
        className="flex items-center justify-center rounded-full flex-shrink-0 overflow-hidden"
        style={{ width: 38, height: 38, background: card.bgColor }}
      >
        {card.image ? (
          <img src={card.image} alt="" className="w-full h-full object-cover" draggable={false} />
        ) : (
          <span style={{ fontSize: 21 }}>{card.emoji}</span>
        )}
      </span>

      <span className="flex-1 min-w-0 truncate font-700 text-sm" style={{ color: 'var(--ink)' }}>
        {card.word}
        {card.favorite && (
          <Icon.favorite
            size={13}
            strokeWidth={2.4}
            fill="#F5C451"
            className="inline ml-1.5 -mt-0.5"
            style={{ color: '#E9A800' }}
            aria-label="no acesso rápido"
          />
        )}
      </span>

      <button
        type="button"
        onClick={() => onMove(card, index - 1)}
        disabled={isFirst}
        className="press flex items-center justify-center rounded-xl"
        style={arrowStyle(isFirst)}
        aria-label={`Mover ${card.word} para antes`}
      >
        <Icon.moveUp size={18} strokeWidth={2.4} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => onMove(card, index + 1)}
        disabled={isLast}
        className="press flex items-center justify-center rounded-xl"
        style={arrowStyle(isLast)}
        aria-label={`Mover ${card.word} para depois`}
      >
        <Icon.moveDown size={18} strokeWidth={2.4} aria-hidden="true" />
      </button>
    </li>
  );
});

/**
 * Home order editor. Every change calls layoutService (moveCard ->
 * updateCardOrder), which persists the full order: the child finds each card
 * in the same place every day.
 *
 * Touch: arrow buttons. Mouse: arrows or drag-and-drop.
 */
export default function ReorderPanel() {
  const cards = useHomeLayout();
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [movedId, setMovedId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  // Read inside stable callbacks without making them change identity.
  const draggingRef = useRef<string | null>(null);
  // The drop indicator is a DOM attribute, not React state: hovering over
  // rows while dragging re-renders nothing.
  const dropTargetRef = useRef<HTMLElement | null>(null);
  const cardsRef = useRef(cards);
  cardsRef.current = cards;

  const onMove = useCallback((card: CAACard, toIndex: number) => {
    layoutService.moveCard(card.id, toIndex);
    setMovedId(card.id);
    const { row, col } = position(Math.max(0, toIndex));
    setAnnouncement(`${card.word} agora está na linha ${row}, coluna ${col}`);
  }, []);

  const onDragStart = useCallback((cardId: string) => {
    draggingRef.current = cardId;
    setDraggingId(cardId);
  }, []);

  const setDropTarget = (row: HTMLElement | null) => {
    if (dropTargetRef.current === row) return;
    dropTargetRef.current?.removeAttribute('data-drop-target');
    row?.setAttribute('data-drop-target', '');
    dropTargetRef.current = row;
  };

  const onDragOverRow = useCallback((row: HTMLElement, cardId: string) => {
    if (!draggingRef.current) return;
    setDropTarget(cardId === draggingRef.current ? null : row);
  }, []);

  const onDragEnd = useCallback(() => {
    draggingRef.current = null;
    setDropTarget(null);
    setDraggingId(null);
  }, []);

  const onDropAt = useCallback(
    (index: number, draggedId: string) => {
      const dragged = cardsRef.current.find((item) => item.id === (draggedId || draggingRef.current));
      if (dragged) onMove(dragged, index);
      onDragEnd();
    },
    [onMove, onDragEnd],
  );

  const onGlowEnd = useCallback((cardId: string) => {
    setMovedId((current) => (current === cardId ? null : current));
  }, []);

  const reset = () => {
    if (window.confirm('Voltar todos os cartões para a ordem original?')) {
      layoutService.resetCardOrder();
      setAnnouncement('Ordem original restaurada');
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl px-4 py-3" style={{ background: 'var(--color-primary-light)', color: 'var(--primary-ink)' }}>
        <p className="text-sm font-800">Organize a categoria Principais</p>
        <p className="text-xs font-600 mt-0.5" style={{ opacity: 0.85 }}>
          A ordem abaixo é a ordem da grade ({COLUMNS} por linha). Mude pouco e com calma: a criança memoriza a posição dos cartões.
        </p>
      </div>

      <p className="sr-only" aria-live="polite">{announcement}</p>

      <ol className="flex flex-col gap-1.5" aria-label="Ordem dos cartões de Principais">
        {cards.map((card, index) => (
          <ReorderRow
            key={card.id}
            card={card}
            index={index}
            isLast={index === cards.length - 1}
            isDragging={draggingId === card.id}
            isMoved={movedId === card.id}
            onMove={onMove}
            onDragStart={onDragStart}
            onDragOverRow={onDragOverRow}
            onDropAt={onDropAt}
            onDragEnd={onDragEnd}
            onGlowEnd={onGlowEnd}
          />
        ))}
      </ol>

      <button
        type="button"
        onClick={reset}
        className="press flex items-center justify-center gap-2 rounded-2xl py-3 font-700 text-sm"
        style={{ background: 'var(--neutral-soft)', color: 'var(--ink-soft)' }}
      >
        <Icon.reuse size={16} strokeWidth={2.2} aria-hidden="true" />
        Restaurar ordem original
      </button>
    </div>
  );
}
