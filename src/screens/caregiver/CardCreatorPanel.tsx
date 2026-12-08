import { useMemo, useRef, useState, type FormEvent } from 'react';
import type { CAACard } from '../../types';
import CommunicationCard from '../../components/CommunicationCard';
import { CUSTOM_SUBCATEGORY, vocabularyManager } from '../../services/vocabularyManager';
import { layoutService, MAX_QUICK_ACCESS } from '../../services/layoutService';
import { prepareCardImage } from '../../services/imageService';
import { speak } from '../../services/speechService';
import { useFavoriteCards, useVocabulary } from '../../hooks/useVocabulary';
import { getStorageStatus } from '../../repositories';
import { Icon } from '../../ui/icons';

const EMOJI_PICKS = ['⭐', '🍪', '🧃', '🎈', '🐶', '🐱', '🚗', '🏠', '🎵', '⚽', '📺', '🛝', '🧸', '👵', '👴', '🏊'];

const fieldStyle = {
  border: '1px solid var(--hairline)',
  color: 'var(--ink)',
  minHeight: 46,
} as const;

/** Form for vocabularyManager.addCustomCard + list of the cards created. */
export default function CardCreatorPanel() {
  const vocabulary = useVocabulary();
  const quickAccessFull = useFavoriteCards().length >= MAX_QUICK_ACCESS;
  const fileInput = useRef<HTMLInputElement>(null);

  const [word, setWord] = useState('');
  const [emoji, setEmoji] = useState('⭐');
  const [image, setImage] = useState<string | undefined>();
  const [categoryId, setCategoryId] = useState('principais');
  const [subcategoryId, setSubcategoryId] = useState(CUSTOM_SUBCATEGORY.id);
  const [pinAsAnchor, setPinAsAnchor] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState('');

  const category = vocabulary.categories.find((item) => item.id === categoryId);
  const subcategories = (category?.subcategories ?? []).filter((item) => item.id !== CUSTOM_SUBCATEGORY.id);
  const customCards = useMemo(() => vocabulary.cards.filter((card) => card.custom), [vocabulary]);

  const preview: CAACard = {
    id: 'preview',
    word: word.trim() || 'Palavra',
    emoji: emoji || '🖼️',
    image,
    bgColor: category?.bgColor ?? 'var(--color-primary-light)',
    textColor: category?.textColor ?? '#1F2A44',
    borderColor: category?.borderColor ?? '#C7D2FE',
    category: categoryId,
  };

  const handleImage = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      setImage(await prepareCardImage(file));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível usar esta imagem.');
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setCreated('');
    if (!word.trim()) {
      setError('Escreva a palavra do cartão.');
      return;
    }
    if (!emoji.trim() && !image) {
      setError('Escolha um emoji ou uma foto.');
      return;
    }
    try {
      const card = vocabularyManager.addCustomCard({
        word,
        emoji: emoji.trim() || '🖼️',
        image,
        categoryId,
        subcategoryId: subcategoryId === CUSTOM_SUBCATEGORY.id ? undefined : subcategoryId,
      });
      if (pinAsAnchor && !quickAccessFull) layoutService.toggleFavorite(card.id);
      if (getStorageStatus().mode === 'persistent') {
        setCreated(`"${card.word}" criado em ${category?.name ?? categoryId}.`);
      } else {
        setError(`"${card.word}" foi criado, mas NÃO foi salvo: ele some ao fechar o app.`);
      }
      setWord('');
      setImage(undefined);
      setPinAsAnchor(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível criar o cartão.');
    }
  };

  const removeCard = (card: CAACard) => {
    if (!window.confirm(`Apagar o cartão "${card.word}"?`)) return;
    vocabularyManager.removeCustomCard(card.id);
    layoutService.forgetCard(card.id);
  };

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 bg-surface rounded-2xl p-4" style={{ border: '1px solid var(--hairline)' }}>
        <div className="flex gap-3 items-start">
          <div style={{ width: 112 }} className="flex-shrink-0">
            <CommunicationCard card={preview} onSelect={() => speak(preview.word)} />
            <p className="text-center mt-1" style={{ fontSize: 11, color: 'var(--ink-faint)', fontWeight: 600 }}>
              Toque para ouvir
            </p>
          </div>

          <div className="flex-1 flex flex-col gap-2.5 min-w-0">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-700" style={{ color: 'var(--ink-soft)' }}>Palavra</span>
              <input
                type="text"
                value={word}
                onChange={(event) => setWord(event.target.value)}
                maxLength={40}
                placeholder="Ex.: Vovó, Parquinho"
                className="rounded-xl px-3 text-sm font-600 outline-none bg-surface"
                style={fieldStyle}
              />
            </label>

            <div className="flex gap-2">
              <label className="flex flex-col gap-1" style={{ width: 70 }}>
                <span className="text-xs font-700" style={{ color: 'var(--ink-soft)' }}>Emoji</span>
                <input
                  type="text"
                  value={emoji}
                  onChange={(event) => setEmoji(event.target.value)}
                  maxLength={8}
                  className="rounded-xl text-center outline-none bg-surface"
                  style={{ ...fieldStyle, fontSize: 22 }}
                  aria-label="Emoji do cartão"
                />
              </label>
              <div className="flex flex-col gap-1 flex-1">
                <span className="text-xs font-700" style={{ color: 'var(--ink-soft)' }}>Foto</span>
                {image ? (
                  <button
                    type="button"
                    onClick={() => setImage(undefined)}
                    className="press flex items-center justify-center gap-1.5 rounded-xl text-xs font-700"
                    style={{ ...fieldStyle, background: '#FDECEC', color: '#B42318', border: 'none' }}
                  >
                    <Icon.close size={14} strokeWidth={2.6} aria-hidden="true" />
                    Remover foto
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInput.current?.click()}
                    disabled={busy}
                    className="press flex items-center justify-center gap-1.5 rounded-xl text-xs font-700"
                    style={{ ...fieldStyle, background: 'var(--color-primary-light)', color: 'var(--color-primary)', border: 'none' }}
                  >
                    <Icon.image size={16} strokeWidth={2.2} aria-hidden="true" />
                    {busy ? 'Preparando…' : 'Enviar foto'}
                  </button>
                )}
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(event) => handleImage(event.target.files?.[0])}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-1.5 overflow-x-auto no-scrollbar" aria-label="Emojis sugeridos">
          {EMOJI_PICKS.map((pick) => (
            <button
              key={pick}
              type="button"
              onClick={() => setEmoji(pick)}
              className="press flex-shrink-0 flex items-center justify-center rounded-xl"
              style={{
                width: 40,
                height: 40,
                fontSize: 20,
                background: emoji === pick ? 'var(--color-primary-light)' : 'var(--surface-sunken)',
                border: emoji === pick ? '2px solid var(--color-primary)' : '1px solid var(--hairline)',
              }}
              aria-label={`Usar ${pick}`}
              aria-pressed={emoji === pick}
            >
              {pick}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <label className="flex flex-col gap-1 flex-1 min-w-0">
            <span className="text-xs font-700" style={{ color: 'var(--ink-soft)' }}>Categoria</span>
            <select
              value={categoryId}
              onChange={(event) => {
                setCategoryId(event.target.value);
                setSubcategoryId(CUSTOM_SUBCATEGORY.id);
              }}
              className="rounded-xl px-2 text-sm font-600 bg-surface outline-none"
              style={fieldStyle}
            >
              {vocabulary.categories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.emoji} {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 flex-1 min-w-0">
            <span className="text-xs font-700" style={{ color: 'var(--ink-soft)' }}>Grupo</span>
            <select
              value={subcategoryId}
              onChange={(event) => setSubcategoryId(event.target.value)}
              className="rounded-xl px-2 text-sm font-600 bg-surface outline-none"
              style={fieldStyle}
            >
              <option value={CUSTOM_SUBCATEGORY.id}>
                {CUSTOM_SUBCATEGORY.emoji} {CUSTOM_SUBCATEGORY.name}
              </option>
              {subcategories.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label
          className="flex items-center gap-2.5 text-sm font-700"
          style={{ color: 'var(--ink-soft)', opacity: quickAccessFull ? 0.55 : 1 }}
        >
          <input
            type="checkbox"
            checked={pinAsAnchor && !quickAccessFull}
            disabled={quickAccessFull}
            onChange={(event) => setPinAsAnchor(event.target.checked)}
            className="w-5 h-5"
            style={{ accentColor: '#E9A800' }}
          />
          {quickAccessFull
            ? `Acesso rápido cheio (${MAX_QUICK_ACCESS} cartões)`
            : 'Colocar no Acesso rápido do início'}
        </label>

        {error && (
          <p role="alert" className="text-xs font-700" style={{ color: '#B42318' }}>{error}</p>
        )}
        {created && (
          <p role="status" className="text-xs font-700" style={{ color: 'var(--color-speak-dark)' }}>{created}</p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="press flex items-center justify-center gap-2 rounded-xl text-white font-800"
          style={{ minHeight: 50, background: 'var(--color-primary)', boxShadow: '0 4px 14px rgba(70,95,216,0.28)' }}
        >
          <Icon.add size={19} strokeWidth={2.6} aria-hidden="true" />
          Criar cartão
        </button>
      </form>

      <section className="flex flex-col gap-2" aria-label="Cartões criados">
        <p className="text-xs font-800 px-1" style={{ color: 'var(--ink-faint)' }}>
          CARTÕES CRIADOS ({customCards.length})
        </p>
        {customCards.length === 0 ? (
          <p className="text-sm font-600 px-1" style={{ color: 'var(--ink-faint)' }}>
            Os cartões que você criar aparecem aqui e na categoria escolhida.
          </p>
        ) : (
          customCards.map((card) => (
            <div
              key={card.id}
              className="flex items-center gap-3 bg-surface rounded-2xl px-3 py-2.5"
              style={{ border: '1px solid var(--hairline)' }}
            >
              <span
                className="flex items-center justify-center rounded-full overflow-hidden flex-shrink-0"
                style={{ width: 40, height: 40, background: card.bgColor }}
              >
                {card.image ? (
                  <img src={card.image} alt="" className="w-full h-full object-cover" />
                ) : (
                  <span style={{ fontSize: 22 }}>{card.emoji}</span>
                )}
              </span>
              <div className="flex-1 min-w-0">
                <p className="font-700 text-sm truncate" style={{ color: 'var(--ink)' }}>{card.word}</p>
                <p className="text-xs font-600" style={{ color: 'var(--ink-faint)' }}>
                  {vocabulary.categories.find((item) => item.id === card.categoryId)?.name ?? card.category}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeCard(card)}
                className="press flex items-center justify-center rounded-xl"
                style={{ width: 40, height: 40, background: '#FDECEC', color: '#B42318' }}
                aria-label={`Apagar ${card.word}`}
              >
                <Icon.clear size={17} strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          ))
        )}
      </section>
    </div>
  );
}
