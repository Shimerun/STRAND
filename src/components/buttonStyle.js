const BASE =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded px-6 py-3 text-sm font-bold uppercase tracking-heading transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50';
const VARIANTS = {
  primary: 'bg-text text-bg hover:bg-accent active:bg-accent',
  ghost: 'border border-edge text-text hover:border-accent active:border-accent',
  link: 'group !px-0 text-text hover:text-accent-light active:text-accent-light',
};

export const buttonStyle = (variant, className = '') => `${BASE} ${VARIANTS[variant]} ${className}`;
