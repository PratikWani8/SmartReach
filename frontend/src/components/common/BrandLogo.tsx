import React from 'react';
import { Sprout } from 'lucide-react';
import { Link } from 'react-router-dom';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  to?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', to = '/' }) => {
  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';
  const boxSize = size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <div
        className={`${boxSize} rounded-lg bg-primary-olive flex items-center justify-center text-white shadow-subtle transition-colors group-hover:bg-deep-forest`}
      >
        <Sprout className={iconSize} strokeWidth={2.2} />
      </div>
      <div className="flex flex-col leading-none">
        <span className={`${textSize} font-heading font-bold text-dark-olive tracking-tight`}>
          SmartReach
        </span>
        <span className="text-[10px] font-medium uppercase tracking-widest text-muted-text mt-0.5">
          Intelligent Logistics
        </span>
      </div>
    </Link>
  );
};
