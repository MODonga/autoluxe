import { useId } from "react";

/** Stylised side-view car illustration, tinted with the car's real paint colour. No external images needed. */
const BODY: Record<string, { d: string; win: string; wheels: [number, number] }> = {
  // viewBox 400x150, ground at y=118, wheel centres at y=112
  sedan: { d: "M24 112 L26 96 Q30 86 58 82 L112 76 Q140 52 176 48 L240 48 Q272 52 292 76 L340 82 Q372 88 376 104 L378 116 L24 116 Z", win: "M140 74 Q156 56 180 54 L236 54 Q258 58 272 74 Z", wheels: [96, 306] },
  suv: { d: "M24 112 L24 84 Q26 74 54 70 L100 64 Q112 24 150 18 L318 18 Q336 22 346 56 L366 66 Q380 74 380 98 L380 116 L24 116 Z", win: "M116 62 Q126 32 152 27 L314 27 Q328 31 336 60 Z", wheels: [92, 312] },
  coupe: { d: "M22 112 L26 98 Q34 90 66 86 L128 74 Q160 50 204 48 L238 50 Q276 56 300 80 L350 86 Q380 92 380 106 L380 116 L22 116 Z", win: "M158 72 Q176 54 206 54 L236 56 Q262 62 278 78 Z", wheels: [96, 308] },
  hatchback: { d: "M28 112 L28 92 Q32 82 60 78 L104 72 Q126 44 164 42 L262 42 Q298 46 312 74 L350 80 Q372 88 372 104 L372 116 L28 116 Z", win: "M122 70 Q136 50 166 48 L258 48 Q284 52 296 70 Z", wheels: [94, 296] },
  convertible: { d: "M22 112 L26 98 Q36 90 70 86 L150 78 L176 66 Q186 62 196 70 L214 78 Q262 74 304 84 L352 88 Q380 94 380 106 L380 116 L22 116 Z", win: "M158 78 L174 68 L190 72 L200 78 Z", wheels: [96, 308] },
  truck: { d: "M18 112 L18 74 Q20 66 44 64 L196 64 L204 40 Q212 30 240 30 L288 30 Q316 32 324 58 L366 66 Q382 72 382 92 L382 116 L18 116 Z", win: "M214 40 Q220 36 242 36 L284 36 Q302 38 308 56 L214 58 Z", wheels: [84, 312] },
  wagon: { d: "M22 112 L24 94 Q28 84 56 80 L108 74 Q134 48 172 46 L304 46 Q330 50 342 76 L362 82 Q378 90 378 104 L378 116 L22 116 Z", win: "M134 72 Q148 52 174 52 L300 52 Q318 56 328 74 Z", wheels: [94, 314] },
  van: { d: "M20 112 L20 64 Q22 38 56 34 L330 28 Q366 30 376 62 L380 116 L20 116 Z", win: "M30 62 Q34 44 58 42 L118 42 L118 66 L30 68 Z M130 40 L236 38 L236 66 L130 66 Z M248 38 L326 36 Q346 38 354 62 L248 66 Z", wheels: [86, 316] },
};

export function CarArt({ body, color, className = "" }: { body: string; color: string; className?: string }) {
  const id = useId().replace(/:/g, "");
  const b = BODY[body] ?? BODY.sedan;
  return (
    <svg viewBox="0 -4 400 146" className={className} role="img" aria-label={`${body} illustration`}>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".42" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".38" />
        </linearGradient>
        <radialGradient id={`s${id}`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#000" stopOpacity=".55" />
          <stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="200" cy="132" rx="186" ry="8" fill={`url(#s${id})`} />
      <g transform="translate(0 116) scale(1 1.45) translate(0 -116)">
        <path d={b.d} fill={color} stroke="#ffffff" strokeOpacity=".22" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <path d={b.d} fill={`url(#g${id})`} />
        <path d={b.win} fill="#0d1118" opacity=".88" />
        <path d={b.win} fill="#9fb4d4" opacity=".18" />
      </g>
      {b.wheels.map((x) => (
        <g key={x}>
          <circle cx={x} cy="112" r="24" fill="#0a0a0c" />
          <circle cx={x} cy="112" r="15" fill="#2a2d36" />
          <circle cx={x} cy="112" r="6" fill="#8e94a3" />
        </g>
      ))}
      <rect x="370" y="92" width="10" height="5" rx="2" fill="#fff6c8" opacity=".9" />
      <rect x="20" y="92" width="8" height="5" rx="2" fill="#ff4a4a" opacity=".9" />
    </svg>
  );
}
