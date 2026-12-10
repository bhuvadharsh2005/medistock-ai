import React from 'react';

export interface KpiCardProps {
  readonly title: string;
  readonly value: string;
  readonly subtitle: string;
  readonly valueColor?: string;
  readonly staggerClass?: string;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  title,
  value,
  subtitle,
  valueColor = 'text-light-on-surface',
  staggerClass = 'ms-stagger-1',
}) => {
  return (
    <article
      className={`bg-light-surface-container-lowest/90 backdrop-blur-md rounded-lg p-5 border border-light-outline-variant/50 shadow-sm ms-card ms-fade-up ${staggerClass}`}
    >
      <p className="text-title-md text-light-on-surface-variant">{title}</p>
      <p className={`text-display-lg tabular-nums mt-1 ${valueColor}`}>{value}</p>
      <p className="text-body-sm text-light-on-surface-variant mt-1">{subtitle}</p>
    </article>
  );
};
