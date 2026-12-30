import React from "react";

export function RootsLogoMark({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <circle cx="32" cy="32" r="30" stroke="#C9A45C" strokeWidth="1.5" opacity="0.9" />
      <circle cx="32" cy="32" r="25.5" stroke="#A4A88B" strokeWidth="0.75" strokeDasharray="2 2.5" opacity="0.7" />
      {/* Trunk & roots */}
      <path
        d="M32 48V28M32 42c-4 1-7 4-10 7M32 42c4 1 7 4 10 7M32 46c-1.5 2-3.5 3.5-5.5 4.5M32 46c1.5 2 3.5 3.5 5.5 4.5"
        stroke="#C9A45C"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Branches */}
      <path
        d="M32 33c-5-2-9-6-11-11M32 33c5-2 9-6 11-11M32 29c-3-4-4-8-3-13M32 29c3-4 4-8 3-13"
        stroke="#C9A45C"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Delicate gold leaves */}
      <circle cx="21" cy="21" r="2.2" fill="#C9A45C" />
      <circle cx="43" cy="21" r="2.2" fill="#C9A45C" />
      <circle cx="29" cy="15.5" r="2" fill="#DFC48A" />
      <circle cx="35" cy="15.5" r="2" fill="#DFC48A" />
      <circle cx="32" cy="12" r="1.8" fill="#C9A45C" />
      <circle cx="17" cy="27" r="1.6" fill="#A4A88B" />
      <circle cx="47" cy="27" r="1.6" fill="#A4A88B" />
    </svg>
  );
}

export function GoldenHeritageTreeSvg({ className = "w-full h-full" }: { className?: string }) {
  return (
    <svg viewBox="0 0 360 280" fill="none" className={className} aria-hidden="true">
      {/* Concentric heritage tree rings */}
      <circle cx="180" cy="138" r="122" stroke="#C9A45C" strokeWidth="0.6" opacity="0.16" />
      <circle cx="180" cy="138" r="102" stroke="#A4A88B" strokeWidth="0.6" strokeDasharray="3 4" opacity="0.22" />
      <circle cx="180" cy="138" r="82" stroke="#C9A45C" strokeWidth="0.5" opacity="0.18" />

      {/* Ground horizon line */}
      <path d="M58 214h244" stroke="#C9A45C" strokeWidth="0.9" opacity="0.4" />
      <path d="M100 220h160" stroke="#A4A88B" strokeWidth="0.6" opacity="0.3" />

      {/* Graceful roots */}
      <g stroke="#C9A45C" strokeLinecap="round" opacity="0.88">
        <path d="M174 205c-10 8-26 11-44 12" strokeWidth="2.4" />
        <path d="M186 205c10 8 26 11 44 12" strokeWidth="2.4" />
        <path d="M178 206c-6 14-14 23-28 29" strokeWidth="1.6" opacity="0.8" />
        <path d="M182 206c6 14 14 23 28 29" strokeWidth="1.6" opacity="0.8" />
        <path d="M164 214c-12 6-22 14-31 20" strokeWidth="1.1" opacity="0.65" />
        <path d="M196 214c12 6 22 14 31 20" strokeWidth="1.1" opacity="0.65" />
        <path d="M180 206v30" strokeWidth="1.3" opacity="0.7" />
      </g>

      {/* Main trunk */}
      <path
        d="M173 208c2-32 1-58-1-80m15 80c-2-32-1-58 1-80m-8 80v-92"
        stroke="#C9A45C"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path d="M177 180c0-18-1-34-1-50m8 50c0-18 1-34 1-50" stroke="#DFC48A" strokeWidth="1" opacity="0.55" />

      {/* Primary sweeping boughs */}
      <g stroke="#C9A45C" strokeLinecap="round" fill="none">
        <path d="M174 146c-28-6-52-22-70-48" strokeWidth="2.4" />
        <path d="M186 146c28-6 52-22 70-48" strokeWidth="2.4" />
        <path d="M175 130c-20-16-36-34-44-60" strokeWidth="2" />
        <path d="M185 130c20-16 36-34 44-60" strokeWidth="2" />
        <path d="M180 120c-8-26-8-50 0-76" strokeWidth="1.8" />
        {/* Secondary twigs */}
        <path d="M138 128c-16 4-30 2-45-6" strokeWidth="1.3" />
        <path d="M222 128c16 4 30 2 45-6" strokeWidth="1.3" />
        <path d="M148 104c-18-2-32-12-40-26" strokeWidth="1.2" />
        <path d="M212 104c18-2 32-12 40-26" strokeWidth="1.2" />
        <path d="M164 90c-12-12-18-24-20-38" strokeWidth="1.2" />
        <path d="M196 90c12-12 18-24 20-38" strokeWidth="1.2" />
        <path d="M118 110c-8-14-12-24-12-38" strokeWidth="1.1" opacity="0.85" />
        <path d="M242 110c8-14 12-24 12-38" strokeWidth="1.1" opacity="0.85" />
      </g>

      {/* Delicate heirloom foliage clusters */}
      <g fill="#C9A45C">
        <ellipse cx="180" cy="40" rx="5" ry="9" opacity="0.95" />
        <ellipse cx="164" cy="48" rx="4.5" ry="8" transform="rotate(-24 164 48)" opacity="0.9" />
        <ellipse cx="196" cy="48" rx="4.5" ry="8" transform="rotate(24 196 48)" opacity="0.9" />
        <ellipse cx="144" cy="52" rx="4.2" ry="7.5" transform="rotate(-35 144 52)" opacity="0.85" />
        <ellipse cx="216" cy="52" rx="4.2" ry="7.5" transform="rotate(35 216 52)" opacity="0.85" />
        <ellipse cx="131" cy="68" rx="4" ry="7.5" transform="rotate(-40 131 68)" opacity="0.9" />
        <ellipse cx="229" cy="68" rx="4" ry="7.5" transform="rotate(40 229 68)" opacity="0.9" />
        <ellipse cx="107" cy="76" rx="4" ry="7" transform="rotate(-52 107 76)" opacity="0.85" />
        <ellipse cx="253" cy="76" rx="4" ry="7" transform="rotate(52 253 76)" opacity="0.85" />
        <ellipse cx="102" cy="98" rx="4.2" ry="7" transform="rotate(-68 102 98)" opacity="0.9" />
        <ellipse cx="258" cy="98" rx="4.2" ry="7" transform="rotate(68 258 98)" opacity="0.9" />
        <ellipse cx="92" cy="121" rx="4" ry="7" transform="rotate(-76 92 121)" opacity="0.82" />
        <ellipse cx="268" cy="121" rx="4" ry="7" transform="rotate(76 268 121)" opacity="0.82" />
      </g>

      {/* Subtle sage & pale-gold accents */}
      <g fill="#DFC48A" opacity="0.85">
        <circle cx="156" cy="74" r="3" />
        <circle cx="204" cy="74" r="3" />
        <circle cx="174" cy="62" r="2.6" />
        <circle cx="186" cy="62" r="2.6" />
        <circle cx="122" cy="92" r="2.8" />
        <circle cx="238" cy="92" r="2.8" />
        <circle cx="142" cy="90" r="2.4" />
        <circle cx="218" cy="90" r="2.4" />
      </g>
      <g fill="#A4A88B" opacity="0.72">
        <ellipse cx="114" cy="116" rx="3.4" ry="5.5" transform="rotate(-48 114 116)" />
        <ellipse cx="246" cy="116" rx="3.4" ry="5.5" transform="rotate(48 246 116)" />
        <ellipse cx="154" cy="108" rx="3" ry="5" transform="rotate(-30 154 108)" />
        <ellipse cx="206" cy="108" rx="3" ry="5" transform="rotate(30 206 108)" />
        <circle cx="80" cy="104" r="2" />
        <circle cx="280" cy="104" r="2" />
        <circle cx="180" cy="24" r="2" />
      </g>
    </svg>
  );
}

export function BotanicalSprigSvg({ className = "h-8 w-28" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 32" fill="none" className={className} aria-hidden="true">
      <path d="M4 16h112" stroke="#C9A45C" strokeWidth="0.9" opacity="0.55" />
      <path d="M60 16c-6-6-12-8-18-8 2 6 8 10 18 8Z" fill="#A4A88B" opacity="0.8" />
      <path d="M60 16c6-6 12-8 18-8-2 6-8 10-18 8Z" fill="#A4A88B" opacity="0.8" />
      <path d="M60 16c-4 6-10 9-15 9 2-5 7-9 15-9Z" fill="#C9A45C" opacity="0.7" />
      <path d="M60 16c4 6 10 9 15 9-2-5-7-9-15-9Z" fill="#C9A45C" opacity="0.7" />
      <circle cx="60" cy="16" r="2.6" fill="#C9A45C" />
    </svg>
  );
}

export function CornerLeafDecor({ className = "h-24 w-24" }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <path
        d="M10 90C24 62 46 38 90 12"
        stroke="#C9A45C"
        strokeWidth="1"
        opacity="0.35"
      />
      <path d="M30 68c-8-12-4-24 8-28 2 14-1 22-8 28Z" fill="#A4A88B" opacity="0.28" />
      <path d="M52 46c-6-12-2-22 10-25 1 13-3 20-10 25Z" fill="#C9A45C" opacity="0.22" />
      <path d="M38 62c12 2 22-4 24-14-12-1-19 4-24 14Z" fill="#A4A88B" opacity="0.25" />
    </svg>
  );
}
