import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface GlassPanelProps {
  children: React.ReactNode;
  className?: string;
  ariaLabel?: string;
  'data-testid'?: string;
}

export const GlassPanel: React.FC<GlassPanelProps> = ({
  children,
  className = '',
  ariaLabel,
  'data-testid': testId,
}) => {
  const reducedMotion = useReducedMotion();

  return (
    <motion.section
      aria-label={ariaLabel}
      data-testid={testId}
      initial={reducedMotion ? false : { opacity: 0, y: 10, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      className={`glass-panel ${className}`}
    >
      {children}
    </motion.section>
  );
};

interface GlassCircleButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  label: string;
}

export const GlassCircleButton: React.FC<GlassCircleButtonProps> = ({
  children,
  active = false,
  label,
  className = '',
  ...rest
}) => (
  <button
    type="button"
    title={label}
    aria-label={label}
    className={`glass-btn glass-sheen inline-flex h-9 w-9 items-center justify-center rounded-full disabled:cursor-not-allowed disabled:opacity-40 ${
      active ? 'glass-accent-btn' : ''
    } ${className}`}
    {...rest}
  >
    {children}
  </button>
);

interface GlassPillButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

export const GlassPillButton: React.FC<GlassPillButtonProps> = ({
  children,
  active = false,
  className = '',
  ...rest
}) => (
  <button
    type="button"
    className={`glass-btn glass-sheen inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-40 ${
      active ? 'glass-accent-btn' : ''
    } ${className}`}
    {...rest}
  >
    {children}
  </button>
);
