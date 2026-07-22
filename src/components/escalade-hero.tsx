/**
 * Editorial hero illustration — a blacked-out Cadillac Escalade (2026-style),
 * rendered as scalable SVG in a landscape / near-square frame so it sits
 * balanced next to the booking card (never 404s, always crisp).
 */
export function EscaladeHero({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 980 840"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="Cadillac Escalade 2026 luxury SUV"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient id="esc-bg" cx="50%" cy="40%" r="80%">
          <stop offset="0%" stopColor="#26262b" />
          <stop offset="55%" stopColor="#141416" />
          <stop offset="100%" stopColor="#0a0a0b" />
        </radialGradient>
        <linearGradient id="esc-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1c1c20" />
          <stop offset="100%" stopColor="#050506" />
        </linearGradient>
        <linearGradient id="esc-body" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3a3b40" />
          <stop offset="18%" stopColor="#222327" />
          <stop offset="55%" stopColor="#141418" />
          <stop offset="100%" stopColor="#0c0c0f" />
        </linearGradient>
        <linearGradient id="esc-lower" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#18181b" />
          <stop offset="100%" stopColor="#060607" />
        </linearGradient>
        <linearGradient id="esc-glass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8a97a6" />
          <stop offset="45%" stopColor="#3d4650" />
          <stop offset="100%" stopColor="#1a1f25" />
        </linearGradient>
        <linearGradient id="esc-chrome" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#eae6dd" />
          <stop offset="50%" stopColor="#9a958b" />
          <stop offset="100%" stopColor="#d8d2c6" />
        </linearGradient>
        <radialGradient id="esc-rim" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f2efe8" />
          <stop offset="55%" stopColor="#b9b3a6" />
          <stop offset="100%" stopColor="#4a4640" />
        </radialGradient>
        <linearGradient id="esc-tail" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ff6a6a" />
          <stop offset="100%" stopColor="#8f0f22" />
        </linearGradient>
        <linearGradient id="esc-head" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#bfe0ff" />
        </linearGradient>
        <filter id="esc-glow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="6" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="esc-soft" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="12" />
        </filter>
      </defs>

      {/* Backdrop */}
      <rect width="980" height="840" fill="url(#esc-bg)" />
      <rect y="612" width="980" height="228" fill="url(#esc-floor)" />
      <ellipse cx="500" cy="430" rx="430" ry="250" fill="#ffffff" opacity="0.05" filter="url(#esc-soft)" />

      {/* Typography */}
      <text x="70" y="104" fill="#c9c2b4" fontFamily="Poppins, Arial, sans-serif" fontSize="15" fontWeight="700" letterSpacing="6">
        MIB LANE · SIGNATURE FLEET
      </text>
      <text x="68" y="176" fill="#f4f2ef" fontFamily="Poppins, Arial, sans-serif" fontSize="62" fontWeight="800" letterSpacing="1">
        ESCALADE
      </text>
      <text x="72" y="218" fill="#8a8a90" fontFamily="Poppins, Arial, sans-serif" fontSize="19" fontWeight="600" letterSpacing="10">
        CADILLAC · 2026
      </text>
      <rect x="72" y="240" width="110" height="4" rx="2" fill="#c9c2b4" />

      {/* ── Vehicle group (side profile, front facing left) ── */}
      <g transform="translate(30,-64) scale(1.2)">
        {/* ground shadow */}
        <ellipse cx="415" cy="760" rx="360" ry="42" fill="#000" opacity="0.55" filter="url(#esc-soft)" />

        {/* Body silhouette */}
        <path
          d="M 95,672
             L 92,566 Q 92,548 118,544
             L 300,536 L 360,452 L 690,452
             L 726,472 L 750,556 L 754,566 L 754,672
             L 700,672
             C 700,592 540,592 540,672
             L 330,672
             C 330,592 150,592 150,672 Z"
          fill="url(#esc-body)"
          stroke="#000"
          strokeWidth="2"
        />
        {/* Lower body cladding */}
        <path
          d="M 96,672 L 754,672 L 754,706 Q 754,722 736,722 L 120,722 Q 96,722 96,706 Z"
          fill="url(#esc-lower)"
        />
        {/* Character lines */}
        <path d="M 130,616 L 720,616" stroke="#4b4d54" strokeWidth="3" opacity="0.7" />
        <path d="M 128,548 L 712,548" stroke="#55575f" strokeWidth="2" opacity="0.5" />

        {/* Greenhouse / windows */}
        <path d="M 316,540 L 366,466 L 682,466 L 706,540 Z" fill="url(#esc-glass)" stroke="#0b0d10" strokeWidth="3" />
        <rect x="470" y="466" width="9" height="74" fill="#0c0d0f" />
        <rect x="560" y="466" width="9" height="74" fill="#0c0d0f" />
        <rect x="640" y="466" width="9" height="74" fill="#0c0d0f" />
        <path d="M 316,540 L 366,466 L 682,466 L 706,540" fill="none" stroke="url(#esc-chrome)" strokeWidth="4" />
        <path d="M 372,472 L 430,472 L 372,536 L 330,536 Z" fill="#ffffff" opacity="0.12" />

        {/* Door seams + handles */}
        <path d="M 386,548 L 386,664" stroke="#000" strokeWidth="2" opacity="0.5" />
        <path d="M 476,548 L 476,664" stroke="#000" strokeWidth="2" opacity="0.5" />
        <path d="M 566,548 L 566,664" stroke="#000" strokeWidth="2" opacity="0.5" />
        <rect x="410" y="584" width="34" height="7" rx="3.5" fill="url(#esc-chrome)" />
        <rect x="500" y="584" width="34" height="7" rx="3.5" fill="url(#esc-chrome)" />
        <rect x="590" y="584" width="34" height="7" rx="3.5" fill="url(#esc-chrome)" />

        {/* Front fascia — grille + vertical LED */}
        <rect x="96" y="560" width="30" height="96" rx="4" fill="#0b0b0d" stroke="#26262a" strokeWidth="1.5" />
        <g stroke="#2a2a2e" strokeWidth="1.4">
          <line x1="100" y1="572" x2="122" y2="572" />
          <line x1="100" y1="586" x2="122" y2="586" />
          <line x1="100" y1="600" x2="122" y2="600" />
          <line x1="100" y1="614" x2="122" y2="614" />
          <line x1="100" y1="628" x2="122" y2="628" />
          <line x1="100" y1="642" x2="122" y2="642" />
        </g>
        <rect x="112" y="552" width="6" height="70" rx="3" fill="url(#esc-head)" filter="url(#esc-glow)" />
        <rect x="126" y="560" width="10" height="18" rx="3" fill="url(#esc-head)" opacity="0.9" filter="url(#esc-glow)" />

        {/* Rear — vertical tail lamp */}
        <rect x="742" y="556" width="10" height="86" rx="3" fill="url(#esc-tail)" opacity="0.95" />
        <rect x="742" y="556" width="10" height="86" rx="3" fill="none" stroke="#5c0a17" strokeWidth="1.5" />

        {/* Wheels */}
        {[240, 620].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="672" r="84" fill="#0a0a0b" />
            <circle cx={cx} cy="672" r="84" fill="none" stroke="#000" strokeWidth="3" />
            <circle cx={cx} cy="672" r="52" fill="url(#esc-rim)" />
            <circle cx={cx} cy="672" r="52" fill="none" stroke="#3a3730" strokeWidth="2" />
            {Array.from({ length: 10 }).map((_, i) => {
              const a = (i * 36 * Math.PI) / 180;
              return (
                <line
                  key={i}
                  x1={cx + Math.cos(a) * 14}
                  y1={672 + Math.sin(a) * 14}
                  x2={cx + Math.cos(a) * 50}
                  y2={672 + Math.sin(a) * 50}
                  stroke="#7a756b"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              );
            })}
            <circle cx={cx} cy="672" r="13" fill="#26241f" />
            <circle cx={cx} cy="672" r="5" fill="#c9c2b4" />
          </g>
        ))}

        <path d="M 366,458 L 682,458" stroke="#5a5c63" strokeWidth="3" opacity="0.7" strokeLinecap="round" />
      </g>
    </svg>
  );
}
