import type { ReactNode } from "react";

import type { RoomName } from "./story";

const LAMP = "#ffd68a";
const books = ["var(--paint)", "var(--soft)", "var(--bold)", "var(--cream)", "var(--cloth)", "var(--warm)"];

/** A row of books from x to about x + 78, standing on y. */
function BookRow({ x, y, shift }: { x: number; y: number; shift: number }) {
  return Array.from({ length: 11 }, (_, i) => {
    const height = 15 + ((i * 7 + shift * 5) % 4) * 2;
    return <rect key={i} x={x + i * 7} y={y - height} width="6" height={height} fill={books[(i * 5 + shift) % books.length]} />;
  });
}

/** What stands in each room. The frame is 200 by 130, with the floor at 104. */
const rooms: Record<RoomName, { wall: string; art: ReactNode }> = {
  kitchen: {
    wall: "var(--wall-low)",
    art: (
      <>
        <path d="M14 30H78" stroke="var(--wood-edge)" strokeWidth="4" />
        <path d="M24 32v10M42 32v8M60 32v12" stroke="var(--cream)" strokeWidth="2" />
        <circle cx="24" cy="50" r="9" fill="var(--paint)" />
        <path d="M34 40H50V52Q42 58 34 52Z" fill="var(--soft)" />
        <circle cx="60" cy="50" r="7" fill="var(--wood)" />
        <rect x="12" y="70" width="112" height="36" fill="var(--wood)" />
        <rect x="8" y="66" width="120" height="6" rx="2" fill="var(--cream)" />
        <path d="M48 74V104M86 74V104" stroke="#000" strokeWidth="2" opacity=".2" />
        <path d="M94 66V56Q94 50 100 50H112Q118 50 118 56V66ZM118 54L127 48M100 50Q106 42 112 50" fill="var(--paint)" stroke="var(--paint)" strokeWidth="3" />
        <rect x="140" y="38" width="44" height="68" rx="3" fill="var(--cream)" />
        <path d="M140 62H184" stroke="#000" strokeWidth="2" opacity=".2" />
        <path d="M147 48V56M147 70V84" stroke="var(--wood)" strokeWidth="3" strokeLinecap="round" />
      </>
    ),
  },
  library: {
    wall: "var(--wall-top)",
    art: (
      <>
        <rect x="10" y="20" width="88" height="86" fill="var(--wood)" />
        <rect x="14" y="24" width="80" height="78" fill="#000" opacity=".3" />
        <BookRow x={15} y={48} shift={0} />
        <BookRow x={15} y={74} shift={2} />
        <BookRow x={15} y={100} shift={4} />
        <path d="M12 49H96M12 75H96M12 101H96" stroke="var(--wood-edge)" strokeWidth="3" />
        <path d="M126 106V74Q126 60 140 60H168Q182 60 182 74V106Z" fill="var(--paint)" />
        <path d="M120 84Q120 78 127 78T134 84V106H120ZM174 84Q174 78 181 78T188 84V106H174Z" fill="var(--paint)" />
        <path d="M134 92H174V106H134Z" fill="#000" opacity=".16" />
        <path d="M112 106V46" stroke="var(--cream)" strokeWidth="3" />
        <path d="M102 48L107 32H117L122 48Z" fill={LAMP} />
      </>
    ),
  },
  bedroom: {
    wall: "var(--wall-low)",
    art: (
      <>
        <rect x="22" y="22" width="44" height="42" rx="2" fill="var(--night-2)" />
        <circle cx="50" cy="38" r="8" fill="#fff0cf" />
        <path d="M44 22V64M22 43H66" stroke="var(--cream)" strokeWidth="3" />
        <path d="M22 22H66V64H22Z" fill="none" stroke="var(--cream)" strokeWidth="4" />
        <path d="M14 18H28Q28 52 14 68ZM74 18H60Q60 52 74 68Z" fill="var(--cloth)" />
        <path d="M186 106V52H176V106ZM84 106V72H92V106Z" fill="var(--wood)" />
        <rect x="88" y="78" width="92" height="20" fill="#fff4e8" />
        <path d="M88 78H150Q156 78 156 84V100H88Z" fill="var(--knit)" />
        <path d="M100 78V100M116 78V100M132 78V100" stroke="#fff" strokeWidth="3" opacity=".35" />
        <rect x="152" y="66" width="26" height="14" rx="6" fill="#fff" />
      </>
    ),
  },
  "music room": {
    wall: "var(--wall-top)",
    art: (
      <>
        <rect x="20" y="58" width="90" height="48" rx="3" fill="var(--night-1)" />
        <rect x="14" y="74" width="102" height="10" rx="2" fill="var(--night-1)" />
        <rect x="20" y="75" width="90" height="6" fill="#fff8ee" />
        {Array.from({ length: 11 }, (_, i) => (
          <rect key={i} x={26 + i * 7.6} y="75" width="3.5" height="4" fill="#2e2038" />
        ))}
        <path d="M50 58V44H80V58Z" fill="#fff8ee" />
        <path d="M55 49H75M55 53H70" stroke="#2e2038" strokeWidth="1.5" />
        <path d="M34 58V48M34 48q-4-6 0-11 4 5 0 11Z" fill={LAMP} stroke={LAMP} strokeWidth="2" />
        <g transform="rotate(10 158 74)">
          <path d="M158 30V62" stroke="var(--wood)" strokeWidth="6" />
          <path d="M158 54C142 54 144 72 149 78 138 86 138 106 158 106S178 86 167 78C172 72 174 54 158 54Z" fill="var(--wood-edge)" />
          <path d="M156 34V94M160 34V94" stroke="#fff4e3" strokeWidth="1" />
          <path d="M150 78v8M166 78v8" stroke="#2e2038" strokeWidth="2" />
        </g>
      </>
    ),
  },
  bathroom: {
    wall: "var(--wall-low)",
    art: (
      <>
        <path d="M0 60H200V104H0Z" fill="var(--cream)" opacity=".28" />
        <path d="M0 60H200M0 82H200M25 60V104M50 60V104M75 60V104M100 60V104M125 60V104M150 60V104M175 60V104" stroke="#fff" strokeWidth="1.5" opacity=".3" />
        <path d="M14 74H112Q112 100 94 102H32Q14 100 14 74Z" fill="#fff" />
        <rect x="9" y="69" width="108" height="7" rx="3.5" fill="#fff" />
        <path d="M30 101L26 108M96 101L100 108" stroke="#f2c15f" strokeWidth="5" strokeLinecap="round" />
        <path d="M26 69V52Q26 46 34 46H38" fill="none" stroke="#f2c15f" strokeWidth="4" strokeLinecap="round" />
        {[[52, 65, 8], [64, 60, 9], [77, 64, 7], [88, 66, 5], [70, 48, 4]].map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} fill="#fff" opacity=".85" />
        ))}
        <ellipse cx="158" cy="42" rx="19" ry="23" fill="var(--soft)" stroke="#f2c15f" strokeWidth="4" />
        <path d="M148 50L166 30" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".6" />
        <path d="M134 78H182Q180 90 164 91V106H152V91Q136 90 134 78Z" fill="#fff" />
      </>
    ),
  },
  "garden room": {
    wall: "var(--night-4)",
    art: (
      <>
        <path d="M10 104V44Q100-8 190 44V104Z" fill="var(--night-6)" />
        <circle cx="140" cy="44" r="10" fill="#fff0cf" />
        <path d="M10 104V44Q100-8 190 44V104M55 104V26M100 104V18M145 104V26M10 62H190" fill="none" stroke="var(--cream)" strokeWidth="3" />
        {[[38, "#6b8f72"], [166, "#83a886"]].map(([x, color]) => (
          <g key={x} transform={`translate(${x} 86)`}>
            {[-55, -28, 0, 28, 55].map((angle) => (
              <path key={angle} d="M0 0C-9-16-7-34 0-44 7-34 9-16 0 0Z" fill={String(color)} transform={`rotate(${angle})`} />
            ))}
            <path d="M-15-2H15L11 20H-11Z" fill="var(--paint)" />
          </g>
        ))}
        <path d="M82 92H122M102 92V106M90 106H114" stroke="var(--wood-edge)" strokeWidth="5" strokeLinecap="round" />
        <path d="M94 90V80H108V90ZM108 83Q114 84 108 88" fill="#fff" stroke="#fff" strokeWidth="2" />
      </>
    ),
  },
};

export function RoomArt({ room }: { room: RoomName }) {
  const { wall, art } = rooms[room];
  return (
    <svg viewBox="0 0 200 130" className="block w-full" aria-hidden="true">
      <rect width="200" height="130" fill={wall} />
      <ellipse cx="100" cy="0" rx="100" ry="74" fill={LAMP} opacity=".14" />
      <rect y="104" width="200" height="26" fill="var(--wood)" />
      <path d="M0 104H200V108H0Z" fill="var(--wood-edge)" />
      <path d="M60 108V130M130 108V130" stroke="#000" strokeWidth="1.5" opacity=".2" />
      {art}
    </svg>
  );
}
