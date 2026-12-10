import React from 'react';

export interface MaterialIconProps {
  readonly name: string;
  readonly className?: string;
  readonly filled?: boolean;
}

export const MaterialIcon: React.FC<MaterialIconProps> = ({
  name,
  className = 'text-[20px]',
  filled = false,
}) => {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      style={filled ? { fontVariationSettings: "'FILL' 1" } : undefined}
      aria-hidden="true"
    >
      {name}
    </span>
  );
};
