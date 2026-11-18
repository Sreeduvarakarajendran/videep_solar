import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 
  | 'primary' 
  | 'secondary' 
  | 'export' 
  | 'success' 
  | 'warning' 
  | 'destructive' 
  | 'danger' 
  | 'icon'
  | 'outline'
  | 'ghost';

export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      icon,
      iconPosition = 'left',
      loading = false,
      children,
      className = '',
      disabled,
      type = 'button',
      ...props
    },
    ref
  ) => {
    // Base tactile pill styles (Unified Button Design System)
    const baseStyles = 
      'inline-flex items-center justify-center font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 active:scale-98 select-none disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed';

    // Shape & Dimensions
    const isIconOnly = variant === 'icon' || (!children && Boolean(icon));

    const sizeStyles: Record<ButtonSize, string> = {
      sm: isIconOnly 
        ? 'h-8 w-8 rounded-full p-0' 
        : 'h-8 px-3.5 text-[11px] rounded-full gap-1.5',
      md: isIconOnly 
        ? 'h-9 w-9 rounded-full p-0' 
        : 'h-9 px-5 text-xs rounded-full gap-2',
      lg: isIconOnly 
        ? 'h-10 w-10 rounded-full p-0' 
        : 'h-10 px-6 text-sm rounded-full gap-2.5',
    };

    // Variant Styles
    const variantStyles: Record<ButtonVariant, string> = {
      // A. Primary Button: Solar amber/orange gradient pill with soft warm shadow
      primary:
        'bg-gradient-to-r from-amber-500 via-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white shadow-md shadow-amber-500/25 hover:shadow-lg hover:shadow-amber-500/35 border border-amber-400/40',
      
      // B. Secondary Button: White/slate-50 tactile pill with subtle border and soft shadow
      secondary:
        'bg-gradient-to-b from-white via-white to-slate-50 hover:to-slate-100 text-slate-800 hover:text-slate-900 border border-slate-200/90 hover:border-slate-300 shadow-md hover:shadow-lg',
      outline:
        'bg-gradient-to-b from-white via-white to-slate-50 hover:to-slate-100 text-slate-800 hover:text-slate-900 border border-slate-200/90 hover:border-slate-300 shadow-md hover:shadow-lg',

      // C. Export / Success Button: Emerald green gradient pill with soft green shadow
      export:
        'bg-gradient-to-r from-emerald-500 via-emerald-600 to-emerald-700 hover:from-emerald-600 hover:to-emerald-800 text-white shadow-md shadow-emerald-600/25 hover:shadow-lg hover:shadow-emerald-600/35 border border-emerald-400/40',
      success:
        'bg-gradient-to-r from-emerald-500 via-emerald-600 to-emerald-700 hover:from-emerald-600 hover:to-emerald-800 text-white shadow-md shadow-emerald-600/25 hover:shadow-lg hover:shadow-emerald-600/35 border border-emerald-400/40',

      // D. Warning Button: Amber/Orange warning gradient pill
      warning:
        'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white shadow-md shadow-amber-500/25 hover:shadow-lg hover:shadow-amber-500/35 border border-amber-400/40',

      // E. Destructive / Danger Button: Rose/Red gradient pill with soft red shadow
      destructive:
        'bg-gradient-to-r from-rose-500 via-red-600 to-red-700 hover:from-rose-600 hover:to-red-800 text-white shadow-md shadow-red-500/25 hover:shadow-lg hover:shadow-red-500/35 border border-red-400/40',
      danger:
        'bg-gradient-to-r from-rose-500 via-red-600 to-red-700 hover:from-rose-600 hover:to-red-800 text-white shadow-md shadow-red-500/25 hover:shadow-lg hover:shadow-red-500/35 border border-red-400/40',

      // F. Icon-Only Button: Circular tactile button with subtle border & shadow
      icon:
        'rounded-full bg-gradient-to-b from-white via-white to-slate-50 hover:to-slate-100 border border-slate-200/90 hover:border-slate-300 text-slate-700 hover:text-slate-900 shadow-md hover:shadow-lg',

      // Ghost (for low-emphasis actions)
      ghost:
        'bg-transparent hover:bg-slate-100 text-slate-600 hover:text-slate-900 border-transparent shadow-none',
    };

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
        {...props}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
        ) : (
          icon && iconPosition === 'left' && <span className="shrink-0 flex items-center">{icon}</span>
        )}

        {children && <span className="leading-none">{children}</span>}

        {!loading && icon && iconPosition === 'right' && (
          <span className="shrink-0 flex items-center">{icon}</span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';
