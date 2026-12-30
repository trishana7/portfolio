// Things that stand on the desk. Each one is centred on x = 0 with its base at
// y = 0, so a scene only needs to say where it goes.

export function Laptop() {
  // Lines of code as x, row, width and colour.
  const lines = [
    [0, 0, 46, "#e58a62"], [54, 0, 70, "#f3dcc6"], [16, 1, 58, "#c9a7dc"],
    [82, 1, 40, "#a9cfae"], [32, 2, 84, "#f3dcc6"], [32, 3, 50, "#e58a62"],
    [90, 3, 30, "#c9a7dc"], [16, 4, 34, "#c9a7dc"], [0, 5, 22, "#f3dcc6"],
    [0, 7, 58, "#a9cfae"],
  ] as const;
  return (
    <g>
      <rect x="-118" y="-164" width="236" height="156" rx="9" fill="var(--night-5)" />
      <rect x="-108" y="-154" width="216" height="136" rx="3" fill="var(--night-3)" />
      {lines.map(([x, row, width, color]) => (
        <rect
          key={`${x}-${row}`}
          x={-92 + x}
          y={-140 + row * 14}
          width={width}
          height="6"
          rx="3"
          fill={color}
        />
      ))}
      <path d="M-128-9H128L142 0H-142Z" fill="#e4d6e2" />
      <path d="M-28-9H28L24-5H-24Z" fill="#b9a4bd" />
    </g>
  );
}

export function Books() {
  const books = [
    { x: -92, w: 184, h: 27, cover: "var(--paint)", band: "var(--cream)" },
    { x: -78, w: 160, h: 21, cover: "var(--cream)", band: "var(--deep)" },
    { x: -88, w: 168, h: 29, cover: "#5f7a66", band: "var(--cream)" },
    { x: -66, w: 142, h: 19, cover: "var(--soft)", band: "var(--night-5)" },
  ];
  return (
    <g>
      {books.map(({ x, w, h, cover, band }, i) => {
        const y = -books.slice(0, i + 1).reduce((sum, book) => sum + book.h, 0);
        return (
          <g key={cover}>
            <rect x={x} y={y} width={w} height={h} rx="3" fill={cover} />
            <path d={`M${x + 16} ${y}v${h}M${x + w - 22} ${y}v${h}`} stroke={band} strokeWidth="4" />
            <rect x={x + 34} y={y + h / 2 - 2} width={w * 0.38} height="4" rx="2" fill={band} opacity=".8" />
            <rect x={x} y={y + h - 5} width={w} height="5" rx="2" fill="#2e2038" opacity=".16" />
          </g>
        );
      })}
    </g>
  );
}

export function Mug() {
  return (
    <g>
      <path className="steam" d="M-9-72q-9-13 0-25t0-25M9-72q-9-13 0-25t0-25" fill="none" stroke="#fff4e3" strokeWidth="4" strokeLinecap="round" opacity=".5" />
      <path d="M26-46q24-3 23 14t-27 16" fill="none" stroke="var(--cream)" strokeWidth="8" />
      <path d="M-29-58H29L25-6Q24 0 17 0H-17Q-24 0-25-6Z" fill="#fff0dc" />
      <path d="M8-58H29L25-6Q24 0 17 0H4Q10-24 8-58Z" fill="#2e2038" opacity=".1" />
      <path d="M0-20c-13-9-14-21-6-22q5 0 6 6 1-6 6-6c8 1 7 13-6 22Z" fill="var(--paint)" />
    </g>
  );
}

const LEAF = "M0 0C-24-26-24-72 0-104 24-72 24-26 0 0Z";

export function Plant() {
  const leaves = [
    { angle: -62, size: 0.82, color: "#4f6f5a" }, { angle: 60, size: 0.86, color: "#4f6f5a" },
    { angle: -34, size: 1.08, color: "#6b8f72" }, { angle: 33, size: 1.12, color: "#6b8f72" },
    { angle: -2, size: 1.28, color: "#83a886" },
  ];
  return (
    <g>
      {leaves.map(({ angle, size, color }) => (
        <g key={angle} transform={`translate(0 -58) rotate(${angle}) scale(${size})`}>
          <path d={LEAF} fill={color} />
          <path d="M0 0V-104C24-72 24-26 0 0Z" fill="#2e2038" opacity=".14" />
          <path d="M0-4V-92" stroke="#dbe9d2" strokeWidth="2" opacity=".6" />
        </g>
      ))}
      <path d="M-36-62H36L28 0H-28Z" fill="var(--paint)" />
      <path d="M8-62H36L28 0H4Z" fill="#2e2038" opacity=".14" />
      <rect x="-41" y="-72" width="82" height="16" rx="4" fill="color-mix(in oklab, var(--paint) 82%, white)" />
    </g>
  );
}

/** Hangs down from y = 0. */
export function HangingPlant() {
  const vines = [
    { d: "M-22 92C-46 130-34 170-50 214", leaves: [[-36, 118], [-42, 146], [-39, 174], [-48, 204]] },
    { d: "M0 94C6 150-10 190 4 262", leaves: [[3, 122], [-1, 152], [-4, 184], [-1, 216], [4, 250]] },
    { d: "M24 92C52 120 40 160 56 190", leaves: [[40, 112], [46, 138], [47, 164], [55, 186]] },
  ];
  return (
    <g>
      <path d="M0 0-32 62M0 0 32 62" stroke="#e8cdb0" strokeWidth="2" />
      <g fill="none" stroke="#6b8f72" strokeWidth="3">
        {vines.map(({ d }) => <path key={d} d={d} />)}
      </g>
      {vines.flatMap(({ leaves }) =>
        leaves.map(([x, y], i) => (
          <path
            key={`${x},${y}`}
            transform={`translate(${x} ${y}) rotate(${i % 2 ? 58 : -58})`}
            d="M0 0C-12 6-13 20 0 30 13 20 12 6 0 0Z"
            fill={i % 2 ? "#83a886" : "#5f8168"}
          />
        )),
      )}
      <path d="M-36 58H36Q34 98 0 98T-36 58Z" fill="var(--cream)" />
      <path d="M6 58H36Q34 98 2 98 10 80 6 58Z" fill="#2e2038" opacity=".1" />
    </g>
  );
}

/** The shade points down and to the left. The beam follows --lamp. */
export function Lamp() {
  return (
    <g>
      <linearGradient id="lamp-beam" x1=".55" y1="0" x2=".4" y2="1">
        <stop offset="0" stopColor="#ffd9a0" stopOpacity=".75" />
        <stop offset="1" stopColor="#ffd9a0" stopOpacity="0" />
      </linearGradient>
      <path className="lamp-light" d="M-112-150-28-172 6 0H-262Z" fill="url(#lamp-beam)" />
      <path d="M0-8 24-104-46-184" fill="none" stroke="var(--cream)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24" cy="-104" r="7" fill="var(--paint)" />
      <ellipse cx="0" cy="-5" rx="42" ry="8" fill="var(--paint)" />
      <path className="lamp-light" d="M-108-152q36 20 78-20Z" fill="#fff0cc" />
      <path d="M-116-149C-112-190-84-212-50-206L-22-172Z" fill="var(--paint)" />
      <path d="M-50-206-22-172-66-161Q-54-184-50-206Z" fill="#2e2038" opacity=".16" />
    </g>
  );
}

/** Asleep, until someone comes close. */
export function Cat() {
  return (
    <g className="group">
      <g className="breathe">
        <path d="M-100 0C-114-46-70-92-6-94 62-96 108-62 108-22 108-6 100 0 90 0Z" fill="#e39a68" />
        <path d="M26-93q-7 20 2 34M52-86q-8 18 0 32M76-72q-9 14-4 27M0-94q-6 16 1 26" fill="none" stroke="#c4703f" strokeWidth="7" strokeLinecap="round" />
        <path d="M20 0C24-26 66-40 108-22 108-6 100 0 90 0Z" fill="#d18450" />
      </g>
      <path className="tail" d="M96-12C84 0 40-2 6-9" fill="none" stroke="#e39a68" strokeWidth="19" strokeLinecap="round" />
      <path d="M22-6Q13-7 6-9" fill="none" stroke="#fff0dc" strokeWidth="19" strokeLinecap="round" />
      <path d="M-104-46-106-84-78-68ZM-34-54-30-88-62-70Z" fill="#e39a68" />
      <path d="M-99-56-101-75-86-67ZM-41-62-37-79-54-69Z" fill="#c9707c" />
      <path d="M-112-34C-112-62-94-74-69-74S-27-62-27-34-46-1-69-1-112-10-112-34Z" fill="#e9a675" />
      <path d="M-92-20C-92-32-82-36-69-36S-46-32-46-20-56-2-69-2-92-8-92-20Z" fill="#fff0dc" />
      <path d="M-69-73v13M-81-71l3 11M-57-71l-3 11" stroke="#c4703f" strokeWidth="5" strokeLinecap="round" />
      <path d="M-74-28h10l-5 6Z" fill="#c9707c" />
      <path d="M-69-22v4q-6 6-11 1M-69-18q6 6 11 1" fill="none" stroke="#6d3f3a" strokeWidth="2" strokeLinecap="round" />
      <path d="M-94-22-118-26M-94-16-117-13M-44-22-20-26M-44-16-21-13" stroke="#fff0dc" strokeWidth="1.5" opacity=".8" />
      <path className="group-hover:opacity-0" d="M-95-40q7 7 14 0M-57-40q7 7 14 0" fill="none" stroke="#4b2b33" strokeWidth="3" strokeLinecap="round" />
      <g className="opacity-0 group-hover:opacity-100">
        <circle cx="-88" cy="-41" r="7" fill="#d8d67a" />
        <circle cx="-50" cy="-41" r="7" fill="#d8d67a" />
        <path d="M-88-47v12M-50-47v12" stroke="#2e2038" strokeWidth="4" strokeLinecap="round" />
      </g>
    </g>
  );
}

export function Clock() {
  return (
    <g>
      <path d="M-30-6-38 0M30-6 38 0" stroke="var(--night-5)" strokeWidth="8" strokeLinecap="round" />
      <path d="M-44-96A22 22 0 0 1-12-112ZM44-96A22 22 0 0 0 12-112Z" fill="var(--deep)" />
      <circle cy="-54" r="52" fill="var(--deep)" />
      <circle cy="-54" r="41" fill="#fff4e3" />
      <path d="M0-54V-82M0-54 19-43" stroke="#2e2038" strokeWidth="5" strokeLinecap="round" />
      <path d="M0-91v5M0-22v5M-37-54h5M32-54h5" stroke="var(--soft)" strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

export function Letter() {
  return (
    <g>
      <path d="M-112-118 0-186 112-118V0H-112Z" fill="#d6b894" />
      <path d="M-90-176H90V-40H-90Z" fill="#fffaf2" />
      <path d="M-68-148H40M-68-126H64M-68-104H20" stroke="var(--soft)" strokeWidth="7" strokeLinecap="round" />
      <path d="M-112-118 0-46 112-118V0H-112Z" fill="#f3dfc4" />
      <path d="M-112 0-20-62M112 0 20-62" stroke="#d6b894" strokeWidth="3" />
      <circle cy="-46" r="19" fill="var(--paint)" />
      <path d="M0-35c-11-7-12-16-5-17q4 0 5 5 1-5 5-5c7 1 6 10-5 17Z" fill="#f3b795" />
    </g>
  );
}

export function Controller() {
  return (
    <g>
      <path d="M0-104C10-130 30-120 40-140" fill="none" stroke="#e8cdb0" strokeWidth="5" strokeLinecap="round" />
      <path d="M-74-104H74C116-104 130-54 132-22 133 6 104 8 88-12L70-34H-70L-88-12C-104 8-133 6-132-22-130-54-116-104-74-104Z" fill="var(--soft)" />
      <path d="M20-104H74C116-104 130-54 132-22 133 6 104 8 88-12L70-34H20Z" fill="#2e2038" opacity=".1" />
      <path d="M-72-86v32M-88-70h32" stroke="var(--night-5)" strokeWidth="12" strokeLinecap="round" />
      <circle cx="58" cy="-70" r="8.5" fill="#d9764f" />
      <circle cx="90" cy="-70" r="8.5" fill="#fff0dc" />
      <circle cx="74" cy="-86" r="8.5" fill="#a9cfae" />
      <circle cx="74" cy="-54" r="8.5" fill="#a4577a" />
      <path d="M-16-72h12M6-72h12" stroke="var(--night-5)" strokeWidth="6" strokeLinecap="round" />
    </g>
  );
}

export function Dice() {
  return (
    <g>
      <rect x="-54" y="-54" width="54" height="54" rx="9" fill="#fff0dc" />
      <g fill="var(--paint)">
        <circle cx="-41" cy="-41" r="5" /><circle cx="-13" cy="-13" r="5" /><circle cx="-27" cy="-27" r="5" />
      </g>
      <g transform="translate(30 -28) rotate(16)">
        <rect x="-26" y="-26" width="52" height="52" rx="9" fill="var(--paint)" />
        <g fill="#fff0dc">
          <circle cx="-12" cy="-12" r="5" /><circle cx="12" cy="-12" r="5" /><circle cx="-12" cy="12" r="5" /><circle cx="12" cy="12" r="5" />
        </g>
      </g>
    </g>
  );
}
