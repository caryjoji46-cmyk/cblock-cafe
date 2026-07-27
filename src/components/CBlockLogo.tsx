import React from 'react';

interface CBlockLogoProps {
  className?: string;
  size?: number | string;
  showText?: boolean;
}

export const CBlockLogo: React.FC<CBlockLogoProps> = ({ className = "w-10 h-10", size, showText = false }) => {
  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        viewBox="0 0 300 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-auto aspect-square shrink-0 drop-shadow-sm"
        style={size ? { width: size, height: size } : undefined}
      >
        {/* Outer Dark Navy Ring */}
        <circle cx="150" cy="150" r="140" fill="#1D3D59" />
        
        {/* Outer Cream Separator Ring */}
        <circle cx="150" cy="150" r="126" stroke="#F3EEE4" strokeWidth="6" fill="none" />
        
        {/* Middle Warm Rust Orange Ring */}
        <circle cx="150" cy="150" r="110" stroke="#B83A24" strokeWidth="22" fill="none" />
        
        {/* Inner Cream Center Circle */}
        <circle cx="150" cy="150" r="99" fill="#F3EEE4" />
        <circle cx="150" cy="150" r="98" stroke="#1D3D59" strokeWidth="2" fill="none" />
        
        {/* Angled Navy Blue CBLOCK Banner */}
        <g transform="rotate(-9, 150, 150)">
          <rect x="15" y="112" width="270" height="76" rx="18" fill="#1D3D59" />
          <text
            x="150"
            y="164"
            textAnchor="middle"
            fill="#F3EEE4"
            fontFamily="Impact, 'Arial Black', sans-serif"
            fontWeight="900"
            fontSize="52"
            letterSpacing="3"
          >
            C BLOCK
          </text>
        </g>
      </svg>
      {showText && (
        <div className="flex flex-col text-left">
          <span className="font-serif font-black tracking-tight text-lg text-stone-900 dark:text-stone-100 uppercase leading-none">
            C BLOCK
          </span>
          <span className="text-[#B83A24] font-sans text-[9px] font-extrabold tracking-widest uppercase leading-tight mt-0.5">
            SPECIALTY COFFEE
          </span>
        </div>
      )}
    </div>
  );
};
