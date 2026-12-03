import { FormEvent, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { getApiErrorMessage } from '../api/http';
import { UpdateLibraryPayload } from '../api/library.api';
import { GAME_STATUS_LABELS, GameStatus, UserGame } from '../types';
import {
  minutesToHoursValue,
  parseHoursInputToMinutes,
} from '../utils/playtime';
import { StarRating } from './StarRating';

interface EditLibraryModalProps {
  entry: UserGame;
  onClose: () => void;
  onSave: (id: string, payload: UpdateLibraryPayload) => Promise<void>;
}

const STATUSES: GameStatus[] = ['BACKLOG', 'PLAYING', 'COMPLETED', 'DROPPED'];

export function EditLibraryModal({
  entry,
  onClose,
  onSave,
}: Readonly<EditLibraryModalProps>) {
  const [status, setStatus] = useState<GameStatus>(entry.status);
  const [rating, setRating] = useState<number | null>(entry.rating);
  const [review, setReview] = useState<string>(entry.review ?? '');
  const [playtimeHours, setPlaytimeHours] = useState<string>(() =>
    minutesToHoursValue(entry.playtimeMinutes),
  );
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedMinutes = parseHoursInputToMinutes(playtimeHours);
    if (parsedMinutes === null) {
      setError('Informe uma quantidade de horas válida (ex: 2.5).');
      return;
    }

    setSaving(true);

    try {
      await onSave(entry.id, {
        status,
        rating,
        review: review.trim() ? review.trim() : null,
        playtimeMinutes: parsedMinutes,
      });
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Erro ao atualizar jogo.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <button
        type="button"
        className="modal-backdrop-btn"
        aria-label="Fechar modal"
        tabIndex={-1}
        onClick={onClose}
      />
      <dialog
        open
        className="modal-card"
        aria-labelledby="edit-modal-title"
      >
        <div className="modal-header">
          <h2 id="edit-modal-title">{entry.game.title}</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label="Fechar modal"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          {error && <div className="alert alert-error">{error}</div>}

          <div className="field">
            <label htmlFor="edit-status">Status</label>
            <select
              id="edit-status"
              className="select"
              value={status}
              onChange={(e) => setStatus(e.target.value as GameStatus)}
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {GAME_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <span className="field-label">Sua Nota (1 a 5 estrelas)</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <StarRating value={rating} onChange={setRating} size={24} />
              <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                {rating ? `${rating}/5` : 'Sem nota'}
              </span>
            </div>
          </div>

          <div className="field">
            <label htmlFor="edit-playtime">Tempo jogado (horas)</label>
            <input
              id="edit-playtime"
              type="text"
              inputMode="decimal"
              className="input"
              placeholder="Ex: 2.5"
              value={playtimeHours}
              onChange={(e) => setPlaytimeHours(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="edit-review">Review Pessoal</label>
            <textarea
              id="edit-review"
              className="textarea"
              maxLength={2000}
              placeholder="Escreva o que achou do jogo..."
              value={review}
              onChange={(e) => setReview(e.target.value)}
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Salvando...' : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
