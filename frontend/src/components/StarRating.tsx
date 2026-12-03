import { Star } from 'lucide-react';

interface StarRatingProps {
  value: number | null;
  onChange?: (next: number | null) => void;
  size?: number;
}

export function StarRating({
  value,
  onChange,
  size = 18,
}: Readonly<StarRatingProps>) {
  const interactive = Boolean(onChange);

  return (
    <div className="stars" aria-label={`Nota: ${value ?? 0} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = (value ?? 0) >= star;
        if (!interactive) {
          return (
            <Star
              key={star}
              size={size}
              className={filled ? 'star-filled' : 'star-empty'}
            />
          );
        }

        return (
          <button
            key={star}
            type="button"
            className="star-btn"
            onClick={() => onChange?.(value === star ? null : star)}
            title={`${star} estrela${star > 1 ? 's' : ''}`}
          >
            <Star
              size={size}
              className={filled ? 'star-filled' : 'star-empty'}
            />
          </button>
        );
      })}
    </div>
  );
}
