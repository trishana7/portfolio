import { cityPaths, ridgePath } from "@/lib/landscape";

const WIDTH = 330;
const HEIGHT = 350;

const ranges = [
  { seed: 11, base: 290, height: 130, mirror: true },
  { seed: 29, base: 300, height: 80 },
  { seed: 5, base: 318, height: 50 },
].map((range) => ridgePath(WIDTH, HEIGHT, range));
const city = cityPaths({ seed: 4, width: WIDTH, bottom: HEIGHT, roofs: [332, 306] });
const stars = [[40, 40], [96, 84], [150, 30], [206, 70], [290, 130], [28, 128], [128, 132], [300, 34]];

/** Kathmandu at night, from inside. The top left corner is at 0,0. */
export function Window() {
  return (
    <g>
      <clipPath id="window-view">
        <rect width={WIDTH} height={HEIGHT} rx="4" />
      </clipPath>
      <linearGradient id="window-sky" x2="0" y2="1">
        <stop offset="0" style={{ stopColor: "var(--night-2)" }} />
        <stop offset=".85" style={{ stopColor: "var(--night-6)" }} />
      </linearGradient>
      <rect x="-14" y="-14" width={WIDTH + 28} height={HEIGHT + 28} rx="8" fill="var(--trim)" />
      <g clipPath="url(#window-view)">
        <rect width={WIDTH} height={HEIGHT} fill="url(#window-sky)" />
        {stars.map(([x, y], i) => (
          <circle key={x} cx={x} cy={y} r={i % 3 ? 1.5 : 2.4} fill="#fff4e3" />
        ))}
        <circle cx="248" cy="92" r="30" fill="#fff0cf" />
        <circle cx="240" cy="86" r="5" fill="#ecd6b0" />
        <circle cx="257" cy="101" r="7" fill="#ecd6b0" />
        {ranges.map((path, i) => (
          <path key={path} d={path} fill={`var(--night-${5 - i})`} />
        ))}
        <path d={city.blocks} fill="var(--night-2)" />
        <path d={city.windows} fill="#ffc877" />
      </g>
      <path d={`M${WIDTH / 2} 0V${HEIGHT}M0 150H${WIDTH}`} stroke="var(--trim)" strokeWidth="9" />
      <rect x="-30" y={HEIGHT + 12} width={WIDTH + 60} height="16" rx="4" fill="var(--trim)" />

      <path d={`M-46-30H${WIDTH + 46}`} stroke="var(--paint)" strokeWidth="7" strokeLinecap="round" />
      {[0, 1].map((side) => (
        <g key={side} transform={side ? `translate(${WIDTH} 0) scale(-1 1)` : undefined}>
          <path d="M-42-28H54C52 80 30 150-6 214 4 270-2 330 2 392H-46C-40 260-46 120-42-28Z" fill="var(--curtain)" />
          <path d="M-20-28C-18 90-30 160-34 214M10-28C8 80-8 150-18 206M36-28C32 70 14 140-10 200M-26 236Q-20 310-26 390" fill="none" stroke="#2e2038" strokeWidth="3" opacity=".14" />
          <path d="M-42 206Q-20 222-2 208V226Q-22 238-42 224Z" fill="var(--paint)" />
        </g>
      ))}
    </g>
  );
}
