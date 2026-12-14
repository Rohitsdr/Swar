import React from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 36, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="SWAR Brand Mark"
    >
      {/* Matte black square container (#121214) with subtle crisp border */}
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="14"
        fill="#121214"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="2"
      />

      {/* Subtle concentric soundwave rings centered at intersection */}
      <circle
        cx="32"
        cy="32"
        r="12"
        stroke="#3B82F6"
        strokeOpacity="0.45"
        strokeWidth="1.5"
        strokeDasharray="4 3"
      />
      <circle
        cx="32"
        cy="32"
        r="18.5"
        stroke="#3B82F6"
        strokeOpacity="0.22"
        strokeWidth="1.25"
      />
      <circle
        cx="32"
        cy="32"
        r="24.5"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth="1"
      />

      {/* Bold white rounded X */}
      <path
        d="M19 19L45 45"
        stroke="#FFFFFF"
        strokeWidth="5.5"
        strokeLinecap="round"
      />
      <path
        d="M45 19L19 45"
        stroke="#FFFFFF"
        strokeWidth="5.5"
        strokeLinecap="round"
      />

      {/* Electric blue (#3B82F6) circular node at center intersection */}
      <circle cx="32" cy="32" r="6.5" fill="#121214" />
      <circle cx="32" cy="32" r="4.8" fill="#3B82F6" />
    </svg>
  );
};
