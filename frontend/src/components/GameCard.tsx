import { useState } from 'react';
import { Clock, Edit3, Gamepad2, Trash2 } from 'lucide-react';
import { GAME_STATUS_LABELS, UserGame } from '../types';
import { StarRating } from './StarRating';

interface GameCardProps {
  entry: UserGame;
  onEdit: (entry: UserGame) => void;
  onDelete: (entry: UserGame) => void;
}

function formatPlaytime(minutes: number): string {
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = minutes / 60;
  return `${hours >= 10 ? Math.round(hours) : hours.toFixed(1)} h`;
}

export function GameCard({ entry, onEdit, onDelete }: GameCardProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <article className="game-card">
      <div className="game-cover">
        {entry.game.coverUrl && !imgError ? (
          <img
            src={entry.game.coverUrl}
            alt={entry.game.title}
            onError={() => setImgError(true)}
            loading="lazy"
          />
        ) : (
          <div className="game-cover-fallback">
            <Gamepad2 size={42} />
          </div>
        )}
        <span className={`status-badge ${entry.status}`}>
          {GAME_STATUS_LABELS[entry.status]}
        </span>
      </div>

      <div className="game-body">
        <h3 className="game-title" title={entry.game.title}>
          {entry.game.title}
        </h3>

        <div className="game-meta">
          <StarRating value={entry.rating} size={16} />
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <Clock size={13} />
            {formatPlaytime(entry.playtimeMinutes)}
          </span>
        </div>

        <p className="game-review-preview">
          {entry.review ? `"${entry.review}"` : 'Sem review pessoal ainda.'}
        </p>

        <div className="game-actions">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onEdit(entry)}
          >
            <Edit3 size={14} />
            Avaliar / Editar
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => onDelete(entry)}
            title="Remover da biblioteca"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </article>
  );
}
