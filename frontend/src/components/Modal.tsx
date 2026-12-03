import { ReactNode, useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  title: string;
  titleId: string;
  onClose: () => void;
  children: ReactNode;
}

export function Modal({
  title,
  titleId,
  onClose,
  children,
}: Readonly<ModalProps>) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop">
      <button
        type="button"
        className="modal-backdrop-btn"
        aria-label="Fechar modal"
        tabIndex={-1}
        onClick={onClose}
      />
      <dialog open className="modal-card" aria-labelledby={titleId}>
        <div className="modal-header">
          <h2 id={titleId}>{title}</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-label="Fechar modal"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </div>
        {children}
      </dialog>
    </div>
  );
}
