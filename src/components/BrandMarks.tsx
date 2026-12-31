import React, { useEffect, useRef, useState } from 'react';
import brandLogoUrl from '../assets/images/tokineko_brand_logo_1796811882424.jpg';

function MysticalSideCatSvgFallback({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Obsidian Circular Medallion */}
      <circle cx="32" cy="32" r="31" fill="#1E1C1A" />
      <circle cx="32" cy="32" r="28" stroke="#EFE2C6" strokeWidth="1" strokeOpacity="0.82" />
      <circle cx="32" cy="32" r="24.5" stroke="#EFE2C6" strokeWidth="0.9" strokeOpacity="0.6" />
      {/* 12 Celestial Branch Ticks */}
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
        <line
          key={deg}
          x1="32"
          y1="4"
          x2="32"
          y2="7.5"
          stroke="#EFE2C6"
          strokeWidth="0.9"
          strokeOpacity="0.7"
          transform={`rotate(${deg} 32 32)`}
        />
      ))}
      {/* Crescent Moon & Cinnabar Orb */}
      <path
        d="M33.2 12.2a4.6 4.6 0 1 0 3.7 7.3 3.7 3.7 0 1 1-3.7-7.3Z"
        fill="#EFE2C6"
      />
      <circle cx="34.2" cy="15.8" r="1.35" fill="#B85647" />
      {/* Four-Pointed Pole Star */}
      <path
        d="M19.5 24.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z"
        fill="#EFE2C6"
      />
      <circle cx="46.5" cy="24" r="1" fill="#EFE2C6" fillOpacity="0.85" />
      {/* Side-Profile Mystical Seated Cat Facing Right */}
      <path
        d="M31.5 23.2l1.8 2.8c1.4-.5 2.9-.5 4.2.1l.6-2.5 1.8 3.2c1.6.9 2.7 2.2 2.5 3.6-.2 1.2-1.1 2-2.2 2.8-.6 1.5-.3 3.1.4 4.8.9 2.2 1.1 4.4.1 6.8-.9 2-1.9 3.6-1.9 6.6 0 1.4.4 2.5.9 3.1h-3.6c-.7-1.6-1.2-4.6-1.4-7.6-.8 2.3-1.4 4.9-3.6 5.8h4.2v2.1H24.8c-2.6-2.6-3.7-6.4-3.3-10.6.5-5.2 3.8-8.7 8.4-10.7 1.4-.6 2.1-1.9 1.6-3.6-.4-1.6-.4-3.3 0-6.7Z"
        stroke="#EFE2C6"
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Graceful Sweeping Tail */}
      <path
        d="M22.2 46.8c.4 4.8 4.4 7.7 10.6 7.5 4.2-.1 7.6-1.4 10.7-1.4 1.8 0 3 .7 2.8 1.7"
        stroke="#EFE2C6"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
      {/* Serene Side-Profile Eye */}
      <path d="M37.4 28.4c.8-.5 1.7-.5 2.3 0-.6.5-1.5.6-2.3 0Z" fill="#EFE2C6" />
    </svg>
  );
}

/**
 * Primary circular brand medallion: sleek side-profile mystical cat gazing at
 * crescent moon, cinnabar orb, and 12-division celestial ring.
 */
export function BrandCatLogo({
  className = 'w-8 h-8',
  alt = '时猫观象 TOKINEKO',
}: {
  className?: string;
  alt?: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const mark = useRef<HTMLSpanElement>(null);
  const [size, setSize] = useState(0);

  useEffect(() => {
    if (!mark.current || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize(Math.round(Math.min(width, height)));
    });
    observer.observe(mark.current);
    return () => observer.disconnect();
  }, []);

  const showBitmap = size > 48 && !imgFailed;

  return (
    <span
      ref={mark}
      role={!showBitmap && alt ? 'img' : undefined}
      aria-label={!showBitmap && alt ? alt : undefined}
      className={`relative inline-flex items-center justify-center rounded-full overflow-hidden bg-[#1E1C1A] ring-1 ring-[#D7C9AE]/60 shrink-0 select-none ${className}`}
    >
      {showBitmap ? (
        <img
          src={brandLogoUrl}
          width={size}
          height={size}
          decoding="async"
          loading="lazy"
          alt={alt}
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover scale-[1.095]"
        />
      ) : (
        <MysticalSideCatSvgFallback className="w-full h-full" />
      )}
    </span>
  );
}

export function CatSealSquare({ className = 'w-7 h-7' }: { className?: string }) {
  return <BrandCatLogo className={className} />;
}

export function CatCircleEmblem({ className = 'w-10 h-10' }: { className?: string }) {
  return <BrandCatLogo className={className} />;
}

export function GoldCatIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      {/* Crescent Moon */}
      <path
        d="M17.2 4.6a2.8 2.8 0 1 0 2.3 4.5 2.3 2.3 0 1 1-2.3-4.5Z"
        fill="currentColor"
        fillOpacity="0.92"
      />
      {/* Pole Star */}
      <path
        d="M9.2 10.6l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5.5-1.3Z"
        fill="currentColor"
        fillOpacity="0.9"
      />
      {/* Side-Profile Poised Cat Facing Right */}
      <path
        d="M15.6 11.2l1.2 1.8c.9-.3 1.8-.3 2.6.1l.4-1.6 1.2 2c1 .6 1.7 1.4 1.5 2.4-.1.8-.7 1.3-1.4 1.8-.4 1-.2 2 .3 3.1.6 1.4.7 2.8 0 4.3-.6 1.2-1.1 2.2-1.1 4h-2.3c-.4-1-.7-2.8-.9-4.7-.5 1.4-1 3.1-2.3 3.7h2.5v1.3h-6.4c-1.7-1.6-2.4-4-2.1-6.6.3-3.2 2.4-5.4 5.3-6.7.9-.4 1.4-1.2 1-2.3-.2-1-.2-2 .1-2.6Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Curled Tail */}
      <path
        d="M9.8 24.4c.3 2.9 2.8 4.6 6.6 4.5 2.6-.1 4.7-.9 6.7-.9 1.1 0 1.8.4 1.7 1"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ThreadsIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className} aria-hidden="true">
      <path
        d="M16.5 11.4c-.3-2.5-1.9-3.9-4.5-3.9-2.1 0-3.7 1.1-4.3 2.8m8.8 1.1c.1.7.1 1.5 0 2.3-.3 2.4-2.1 4.1-4.6 4.1-2.8 0-4.9-2.1-4.9-5.4 0-3.8 2.4-6.4 6.1-6.4 3.4 0 5.9 2.3 5.9 6.2 0 4.6-2.9 7.3-7.1 7.3-4.3 0-7.4-2.9-7.4-7.5 0-4.7 3.2-8 7.8-8 3.9 0 6.7 2.2 7.4 5.5"
        strokeLinecap="round"
      />
      <path d="M16.2 12.4c-.9-.6-2.1-.9-3.4-.8-1.6.1-2.7.9-2.7 2.1 0 1.2 1 2 2.4 2 1.7 0 3.1-1.1 3.7-3.3Z" />
    </svg>
  );
}

export function InstagramIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function XSocialIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export function XiaohongshuIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M5.2 6.5h13.6a1.7 1.7 0 0 1 1.7 1.7v7.6a1.7 1.7 0 0 1-1.7 1.7H5.2a1.7 1.7 0 0 1-1.7-1.7V8.2a1.7 1.7 0 0 1 1.7-1.7Z"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <text
        x="12"
        y="15.2"
        textAnchor="middle"
        fill="currentColor"
        fontSize="8.8"
        fontWeight="700"
        fontFamily="serif"
      >
        紅
      </text>
    </svg>
  );
}

export function DouyinIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={className} aria-hidden="true">
      <path
        d="M14.5 4.2v10.2a3.8 3.8 0 1 1-2.8-3.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14.5 4.8c.9 2.1 2.5 3.4 4.8 3.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

