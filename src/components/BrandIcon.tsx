import React from 'react';

interface BrandIconProps {
  size?: number;
}

export const BrandIcon: React.FC<BrandIconProps> = ({ size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 512 512"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ flexShrink: 0 }}
  >
    <defs>
      <linearGradient id="nnBgGrad" x1="48" y1="32" x2="464" y2="480" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#171c2e" />
        <stop offset="100%" stopColor="#0d101b" />
      </linearGradient>
      <linearGradient id="nnLinkGrad" x1="178" y1="185" x2="334" y2="327" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#818cf8" />
        <stop offset="100%" stopColor="#38bdf8" />
      </linearGradient>
    </defs>
    <rect x="24" y="24" width="464" height="464" rx="108" fill="url(#nnBgGrad)" stroke="#334155" strokeWidth="10" />
    <path
      d="M 244 185 C 316 185, 196 327, 268 327"
      stroke="url(#nnLinkGrad)"
      strokeWidth="28"
      strokeLinecap="round"
    />
    <rect x="96" y="124" width="156" height="122" rx="28" fill="#1e2438" stroke="#818cf8" strokeWidth="24" />
    <rect x="260" y="266" width="156" height="122" rx="28" fill="#182235" stroke="#38bdf8" strokeWidth="24" />
  </svg>
);
