import { FormEvent, useState } from 'react';
import { X } from 'lucide-react';
import { getApiErrorMessage } from '../api/http';
import { AddManualPayload } from '../api/library.api';
import { GAME_STATUS_LABELS, GameStatus } from '../types';
import { parseHoursInputToMinutes } from '../utils/playtime';
import { StarRating } from './StarRating';

interface AddManualGameModalProps {
  onClose: () => void;
  onCreate: (payload: AddManualPayload) => Promise<void>;
}

const STATUSES: GameStatus[] = ['BACKLOG', 'PLAYING', 'COMPLETED', 'DROPPED'];

export function AddManualGameModal({
  onClose,
  onCreate,
}: AddManualGameModalProps) {
  const [title, setTitle] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [status, setStatus] = useState<GameStatus>('BACKLOG');
  const [playtimeHours, setPlaytimeHours] = useState<string>('0');
  const [rating, setRating] = useState<number | null>(null);
  const [review, setReview] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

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
      await onCreate({
        title: title.trim(),
        coverUrl: coverUrl.trim() || undefined,
        status,
        playtimeMinutes: parsedMinutes,
        rating: rating ?? undefined,
        review: review.trim() || undefined,
      });
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Não foi possível adicionar o jogo.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Adicionar Jogo Manualmente</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>

        <form className="modal-form" onSubmit={handleSubmit}>
          {error && <div className="alert alert-error">{error}</div>}

          <div className="field">
            <label htmlFor="manual-title">Título do Jogo *</label>
            <input
              id="manual-title"
              type="text"
              className="input"
              placeholder="Ex: Chrono Trigger"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="manual-cover">URL da Capa (opcional)</label>
            <input
              id="manual-cover"
              type="url"
              className="input"
              placeholder="https://..."
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="manual-status">Status</label>
            <select
              id="manual-status"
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
            <label>Nota (opcional, 1 a 5 estrelas)</label>
            <StarRating value={rating} onChange={setRating} size={24} />
          </div>

          <div className="field">
            <label htmlFor="manual-playtime">Tempo jogado (horas)</label>
            <input
              id="manual-playtime"
              type="text"
              inputMode="decimal"
              className="input"
              placeholder="Ex: 2.5"
              value={playtimeHours}
              onChange={(e) => setPlaytimeHours(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="manual-review">Review Pessoal (opcional)</label>
            <textarea
              id="manual-review"
              className="textarea"
              maxLength={2000}
              placeholder="Suas impressões sobre o jogo..."
              value={review}
              onChange={(e) => setReview(e.target.value)}
            />
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Adicionando...' : 'Adicionar Jogo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
