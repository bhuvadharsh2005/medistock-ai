import React from 'react';

export type BadgeTone = 'success' | 'warning' | 'error' | 'primary' | 'secondary';

export interface StatusBadgeProps {
  readonly label: string;
  readonly tone: BadgeTone;
  readonly showDot?: boolean;
  readonly className?: string;
}

const TONE_MAP: Record<BadgeTone, { pill: string; dot: string }> = {
  success: {
    pill: 'bg-success-container text-on-success-container',
    dot: 'bg-success',
  },
  warning: {
    pill: 'bg-warning-container text-on-warning-container',
    dot: 'bg-warning',
  },
  error: {
    pill: 'bg-light-error-container text-light-on-error-container',
    dot: 'bg-light-error',
  },
  primary: {
    pill: 'bg-light-primary-container text-light-on-primary-container',
    dot: 'bg-light-primary',
  },
  secondary: {
    pill: 'bg-light-secondary-container text-light-on-secondary-container',
    dot: 'bg-light-secondary',
  },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  tone,
  showDot = false,
  className = '',
}) => {
  const styles = TONE_MAP[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-label text-label-md whitespace-nowrap ${styles.pill} ${className}`}
    >
      {showDot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${styles.dot}`} />}
      <span>{label}</span>
    </span>
  );
};
