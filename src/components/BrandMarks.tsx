import React from 'react';

export function CatSealSquare({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="4" fill="#B25749" />
      <rect x="4.5" y="4.5" width="23" height="23" rx="2.5" stroke="#FCFBF8" strokeWidth="1" strokeOpacity="0.65" />
      {/* Minimalist sitting cat silhouette */}
      <path
        d="M11 11.5L13 14.2C14.2 13.7 15.8 13.7 17 14.2L19 11.5V16.8C19 19.6 17.5 22 15 22C12.5 22 11 19.6 11 16.8V11.5Z"
        stroke="#FCFBF8"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M19 20.5C21.2 20.5 22.5 19.1 22.5 17.2"
        stroke="#FCFBF8"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <circle cx="13.6" cy="17.2" r="0.8" fill="#FCFBF8" />
      <circle cx="16.4" cy="17.2" r="0.8" fill="#FCFBF8" />
    </svg>
  );
}

export function CatCircleEmblem({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="19" fill="#B26255" />
      <circle cx="20" cy="20" r="16.2" stroke="#FCFBF8" strokeWidth="0.9" strokeOpacity="0.55" />
      <path
        d="M14.2 13.5L16.6 16.5C18.5 15.8 21.5 15.8 23.4 16.5L25.8 13.5V20.5C25.8 24.1 23.3 26.8 20 26.8C16.7 26.8 14.2 24.1 14.2 20.5V13.5Z"
        fill="#FCFBF8"
        fillOpacity="0.16"
        stroke="#FCFBF8"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="17.8" cy="20.4" r="1" fill="#FCFBF8" />
      <circle cx="22.2" cy="20.4" r="1" fill="#FCFBF8" />
      <path d="M19.2 22.4Q20 23.2 20.8 22.4" stroke="#FCFBF8" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}

export function GoldCatIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path
        d="M10.5 9.5L13 13C14.8 12.2 17.2 12.2 19 13L21.5 9.5V16.8C21.5 20.6 19.2 23.5 16 23.5C12.8 23.5 10.5 20.6 10.5 16.8V9.5Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M21.5 21.2C24 21.2 25.5 19.4 25.5 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="14" cy="16.8" r="1" fill="currentColor" />
      <circle cx="18" cy="16.8" r="1" fill="currentColor" />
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
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className={className} aria-hidden="true">
      <path d="M4.5 4.5L19.5 19.5M19.5 4.5L4.5 19.5" strokeLinecap="round" />
    </svg>
  );
}
