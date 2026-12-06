import React from 'react';

export type AmbientTone = 'blue' | 'violet' | 'amber' | 'sky' | 'emerald' | 'rose' | 'indigo' | 'slate';

const AMBIENT_RGB: Record<AmbientTone, string> = {
  blue: '59, 91, 255',
  violet: '124, 58, 237',
  amber: '245, 158, 11',
  sky: '14, 165, 233',
  emerald: '16, 185, 129',
  rose: '244, 63, 94',
  indigo: '79, 70, 229',
  slate: '71, 85, 105',
};

const ORB_GRADIENT: Record<AmbientTone, string> = {
  blue: 'linear-gradient(135deg, #4b6bff 0%, #2563eb 100%)',
  violet: 'linear-gradient(135deg, #9353ff 0%, #6d28d9 100%)',
  amber: 'linear-gradient(135deg, #fbbf24 0%, #ea580c 100%)',
  sky: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)',
  emerald: 'linear-gradient(135deg, #34d399 0%, #059669 100%)',
  rose: 'linear-gradient(135deg, #fb7185 0%, #e11d48 100%)',
  indigo: 'linear-gradient(135deg, #818cf8 0%, #4338ca 100%)',
  slate: 'linear-gradient(135deg, #64748b 0%, #334155 100%)',
};

interface BubbleCardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: AmbientTone;
  interactive?: boolean;
  children: React.ReactNode;
}

export const BubbleCard: React.FC<BubbleCardProps> = ({
  tone = 'blue',
  interactive = false,
  className = '',
  style,
  children,
  ...rest
}) => {
  return (
    <div
      className={`glass-bubble min-w-0 rounded-[22px] ${interactive ? 'glass-bubble-interactive cursor-pointer' : ''} ${className}`}
      style={
        {
          '--card-ambient': AMBIENT_RGB[tone],
          ...style,
        } as React.CSSProperties
      }
      {...rest}
    >
      {children}
    </div>
  );
};

interface BubbleOrbProps {
  tone?: AmbientTone;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  children: React.ReactNode;
}

export const BubbleOrb: React.FC<BubbleOrbProps> = ({
  tone = 'blue',
  size = 'md',
  className = '',
  children,
}) => {
  const sizeClass =
    size === 'sm' ? 'h-9 w-9 text-white' : size === 'lg' ? 'h-12 w-12 text-white' : 'h-10 w-10 text-white';

  return (
    <div
      className={`bubble-orb flex shrink-0 items-center justify-center rounded-full ${sizeClass} ${className}`}
      style={
        {
          background: ORB_GRADIENT[tone],
          '--orb-shadow': AMBIENT_RGB[tone],
        } as React.CSSProperties
      }
    >
      {children}
    </div>
  );
};
