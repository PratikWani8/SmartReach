import React from 'react';
import { Link } from 'react-router-dom';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  to?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', to = '/' }) => {
  const heightClass = size === 'sm' ? 'h-9' : size === 'lg' ? 'h-14' : 'h-11';

  return (
    <Link to={to} className="inline-flex items-center group focus:outline-none">
      <img
        src="/smartreach_logo.png"
        alt="SmartReach – Intelligent Logistics"
        className={`${heightClass} w-auto object-contain mix-blend-multiply transition-opacity group-hover:opacity-90`}
      />
    </Link>
  );
};
