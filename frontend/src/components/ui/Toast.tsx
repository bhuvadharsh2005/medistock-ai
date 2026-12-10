import React from 'react';
import { MaterialIcon } from '../MaterialIcon';

export interface ToastProps {
  readonly message: string | null;
}

export const Toast: React.FC<ToastProps> = ({ message }) => {
  if (!message) return null;

  return (
    <div
      id="toast"
      role="status"
      aria-live="polite"
      className="fixed bottom-6 right-6 z-50 px-4 py-3 rounded-full bg-light-inverse-surface text-light-inverse-on-surface shadow-lg flex items-center gap-2 ms-fade-up"
    >
      <MaterialIcon name="check_circle" className="text-[18px] text-light-inverse-primary" />
      <span id="toast-msg" className="font-label text-label-lg">
        {message}
      </span>
    </div>
  );
};
