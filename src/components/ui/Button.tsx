import type { ButtonHTMLAttributes, ReactNode } from 'react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-forest text-ink-white border border-forest hover:bg-forest-dark hover:border-forest-dark active:bg-forest-dark',
  secondary:
    'bg-sage/35 text-ink border border-sage/60 hover:bg-sage/55 active:bg-sage/65',
  outline:
    'bg-surface text-ink border border-border-soft hover:bg-sage-pale hover:border-sage active:bg-sage-pale',
  ghost:
    'bg-transparent text-ink-secondary border border-transparent hover:bg-sage-pale hover:text-ink active:bg-sage/25',
  danger:
    'bg-surface text-error border border-error/45 hover:bg-error/10 active:bg-error/15',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-xs gap-1.5 min-h-[34px]',
  md: 'px-4 py-2 text-sm gap-2 min-h-[40px]',
  lg: 'px-5 py-2.5 text-sm gap-2 min-h-[44px]',
  icon: 'p-2 min-h-[40px] min-w-[40px] justify-center',
};

export function Button({
  variant = 'outline',
  size = 'md',
  leftIcon,
  rightIcon,
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center rounded-md font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest disabled:bg-border-soft disabled:text-ink-muted disabled:border-border-soft disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {leftIcon ? <span className="shrink-0 inline-flex">{leftIcon}</span> : null}
      {children}
      {rightIcon ? <span className="shrink-0 inline-flex">{rightIcon}</span> : null}
    </button>
  );
}
