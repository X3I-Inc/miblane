/**
 * Flat black-on-white vehicle silhouettes for the fleet carousel.
 * No gradient/filter ids (flat fills) so multiple instances never collide.
 */
type Variant = "sedan" | "suv" | "van";

const BODY = "#17171b";
const BODY_DARK = "#0c0c0f";
const GLASS = "#2b3139";
const HILITE = "#ffffff";

function Wheel({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#0c0c0d" />
      <circle cx={cx} cy={cy} r={r * 0.6} fill="#cdcdd2" />
      <circle cx={cx} cy={cy} r={r * 0.6} fill="none" stroke="#9a9aa0" strokeWidth="1.5" />
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i * 45 * Math.PI) / 180;
        return (
          <line
            key={i}
            x1={cx + Math.cos(a) * (r * 0.18)}
            y1={cy + Math.sin(a) * (r * 0.18)}
            x2={cx + Math.cos(a) * (r * 0.55)}
            y2={cy + Math.sin(a) * (r * 0.55)}
            stroke="#8a8a90"
            strokeWidth="3"
            strokeLinecap="round"
          />
        );
      })}
      <circle cx={cx} cy={cy} r={r * 0.16} fill="#4a4a50" />
    </g>
  );
}

export function VehicleSilhouette({
  variant,
  className,
}: {
  variant: Variant;
  className?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 600 300"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`${variant} vehicle`}
    >
      {/* ground shadow */}
      <ellipse cx="305" cy="268" rx="250" ry="16" fill="#000" opacity="0.1" />

      {variant === "sedan" && (
        <g>
          <path
            d="M 60,255 L 58,210 Q 58,198 78,195 L 170,188 L 236,140 L 386,136
               L 450,188 L 548,194 L 568,210 L 568,255 L 492,255
               C 492,210 408,210 408,255 L 214,255 C 214,210 130,210 130,255 Z"
            fill={BODY}
          />
          <path d="M 60,255 L 568,255 L 568,255 Q 568,240 550,240 L 78,240 Q 60,240 60,255 Z" fill={BODY_DARK} />
          <path d="M 250,142 L 382,139 L 438,184 L 262,187 Z" fill={GLASS} />
          <rect x="322" y="139" width="6" height="47" fill={BODY} />
          <path d="M 170,188 L 540,183" stroke={HILITE} strokeWidth="2" opacity="0.14" />
          <Wheel cx={172} cy={255} r={40} />
          <Wheel cx={450} cy={255} r={40} />
        </g>
      )}

      {variant === "suv" && (
        <g>
          <path
            d="M 52,258 L 50,190 Q 50,176 70,173 L 252,168 L 300,112 L 470,112
               L 500,132 L 560,190 L 566,258 L 496,258
               C 496,206 406,206 406,258 L 210,258 C 210,206 120,206 120,258 Z"
            fill={BODY}
          />
          <path d="M 52,258 L 566,258 Q 566,242 548,242 L 70,242 Q 52,242 52,258 Z" fill={BODY_DARK} />
          <path d="M 264,168 L 306,118 L 466,118 L 498,168 Z" fill={GLASS} />
          <rect x="356" y="118" width="6" height="50" fill={BODY} />
          <rect x="420" y="118" width="6" height="50" fill={BODY} />
          <path d="M 70,196 L 552,190" stroke={HILITE} strokeWidth="2" opacity="0.14" />
          <Wheel cx={165} cy={258} r={46} />
          <Wheel cx={450} cy={258} r={46} />
        </g>
      )}

      {variant === "van" && (
        <g>
          <path
            d="M 44,262 L 44,182 L 60,132 L 100,104 L 548,100 L 568,134 L 568,262
               L 512,262 C 512,208 422,208 422,262 L 214,262 C 214,208 124,208 124,262 Z"
            fill={BODY}
          />
          <path d="M 44,262 L 568,262 Q 568,246 550,246 L 62,246 Q 44,246 44,262 Z" fill={BODY_DARK} />
          <path d="M 70,132 L 104,108 L 250,106 L 250,140 L 66,140 Z" fill={GLASS} />
          <path d="M 268,106 L 542,104 L 542,140 L 268,140 Z" fill={GLASS} />
          <rect x="360" y="106" width="6" height="34" fill={BODY} />
          <rect x="452" y="106" width="6" height="34" fill={BODY} />
          <path d="M 104,110 L 546,106" stroke={HILITE} strokeWidth="2" opacity="0.14" />
          <Wheel cx={169} cy={262} r={44} />
          <Wheel cx={467} cy={262} r={44} />
        </g>
      )}
    </svg>
  );
}
