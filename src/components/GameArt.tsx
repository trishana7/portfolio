import type { ReactNode } from "react";

import type { GameSlug } from "@/content/games";
import { ridgePath } from "@/lib/landscape";

import { MothShape } from "./Moth";

const far = ridgePath(640, 400, { seed: 11, base: 300, height: 170 });
const near = ridgePath(640, 400, { seed: 5, base: 340, height: 90 });
const hedge = ridgePath(640, 400, { seed: 19, base: 366, height: 34, rough: 0.75 });

const art: Record<GameSlug, ReactNode> = {
  "moth-light": (
    <>
      <rect width="640" height="400" fill="var(--night-6)" />
      <circle cx="486" cy="112" r="66" fill="#fff0cf" opacity=".14" />
      <circle cx="486" cy="112" r="42" fill="#fff0cf" />
      <path d={far} fill="var(--night-5)" />
      <path d={near} fill="var(--night-4)" />
      <path d={hedge} fill="var(--night-3)" />
      <path d="M236 236Q180 292 120 284T36 330" fill="none" stroke="#fff0dc" strokeWidth="2.5" />
      {["#ffd68a", "#f0a3bd", "#c9a7dc", "#a9cfae"].map((color, i) => (
        <circle key={color} cx={[202, 160, 112, 66][i]} cy={[268, 286, 285, 304][i]} r="9" fill={color} />
      ))}
      <g transform="translate(284 188) rotate(58) scale(1.45)">
        <MothShape />
      </g>
    </>
  ),
  "yarn-bounce": (
    <>
      <rect width="640" height="400" fill="color-mix(in srgb, var(--wood) 50%, var(--night-2))" />
      <path d="M160 0V400M320 0V400M480 0V400" stroke="#000" strokeWidth="3" opacity=".16" />
      <path d="M0 0H26V400H0ZM614 0H640V400H614Z" fill="var(--wood-edge)" />
      {[
        [92, 336, 190],
        [330, 262, 170],
        [118, 160, 150],
      ].map(([x, y, width]) => (
        <g key={y}>
          <rect x={x + 6} y={y + 18} width={width - 12} height="12" rx="5" opacity=".25" />
          <rect x={x} y={y} width={width} height="21" rx="5" fill="var(--wood-edge)" />
          <rect x={x + 3} y={y} width={width - 6} height="5" rx="2.5" fill="#fff" opacity=".4" />
        </g>
      ))}
      <path d="M352 262q-12-32 20-32h86q32 0 20 32Z" fill="var(--soft)" />
      <circle cx="415" cy="240" r="5" fill="var(--cream)" />
      <g transform="rotate(-5 470 116)">
        <rect x="396" y="100" width="150" height="32" rx="6" fill="var(--paint)" />
        <rect x="410" y="107" width="138" height="18" rx="2" fill="var(--cream)" />
      </g>
      <circle cx="200" cy="96" r="18" fill="var(--warm)" />
      <circle cx="200" cy="96" r="13" fill="none" stroke="#fff" strokeWidth="2" opacity=".6" />
      {[-4, 4].map((x) =>
        [-4, 4].map((y) => <circle key={`${x} ${y}`} cx={200 + x} cy={96 + y} r="2.2" fill="#4b2b33" />),
      )}
      <path d="M318 148q-26 60-6 96t-30 82-52 74" fill="none" stroke="var(--knit)" strokeWidth="5" strokeLinecap="round" />
      <g transform="translate(320 128)" fill="none" strokeWidth="4.5">
        <circle r="44" fill="var(--knit)" />
        <path d="M-41-14q38-30 78-8M-44 4q42-32 86-6M-40 22q38-30 78-6" stroke="#000" opacity=".22" />
        <path d="M-16-41q-24 40-6 82M4-44q-24 44-4 88M23-37q-20 38-2 74" stroke="#fff" opacity=".45" />
      </g>
    </>
  ),
  pagoda: (
    <>
      <rect width="640" height="400" fill="var(--night-6)" />
      <circle cx="516" cy="92" r="58" fill="#fff0cf" opacity=".14" />
      <circle cx="516" cy="92" r="36" fill="#fff0cf" />
      <path d={far} fill="var(--night-5)" />
      <path d={near} fill="var(--night-4)" />
      <path d="M0 384H640V400H0Z" fill="var(--night-3)" />
      <path d="M168 400V380H472V400ZM188 380V362H452V380Z" fill="var(--wood-edge)" />
      {[
        { y: 362, width: 220, x: 320, windows: 5 },
        { y: 294, width: 184, x: 314, windows: 4 },
        { y: 226, width: 150, x: 322, windows: 3 },
        { y: 142, width: 150, x: 372, windows: 3 },
      ].map(({ y, width, x, windows }) => (
        <g key={y} transform={`translate(${x} ${y})`}>
          <rect x={-width / 2 + 10} y="-42" width={width - 20} height="42" fill="var(--wood)" />
          {Array.from({ length: windows }, (_, i) => (
            <rect key={i} x={(i - (windows - 1) / 2) * 36 - 9} y="-32" width="18" height="22" fill="#ffd68a" />
          ))}
          <path
            d={`M${-width / 2 - 20}-46Q${-width / 2}-36 ${-width / 2 + 20}-36H${width / 2 - 20}Q${width / 2}-36 ${width / 2 + 20}-46Q${width / 2 - 4}-50 ${width / 2 - 10}-68H${-width / 2 + 10}Q${-width / 2 + 4}-50 ${-width / 2 - 20}-46Z`}
            fill="var(--paint)"
          />
        </g>
      ))}
    </>
  ),
  "moon-jar": (
    <>
      <rect width="640" height="400" fill="var(--night-6)" />
      <path d={far} fill="var(--night-5)" />
      <path d={near} fill="var(--night-4)" />
      <path d="M0 358H640V400H0Z" fill="var(--wood)" />
      <path d="M0 358H640V368H0Z" fill="var(--wood-edge)" />
      <path d="M186 74H454V334Q454 358 430 358H210Q186 358 186 334Z" fill="var(--night-2)" opacity=".62" />
      <circle cx="273" cy="272" r="92" fill="#fff0cf" opacity=".16" />
      <circle cx="273" cy="274" r="80" fill="#fff0cf" />
      {[[244, 250, 17], [300, 238, 10], [308, 292, 14], [260, 304, 12], [226, 290, 6]].map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} fill="#ecd5a6" />
      ))}
      <g transform="translate(400 304)">
        <circle r="50" fill="var(--knit)" />
        <path d="M-46-16q42-34 88-9M-50 5q48-36 98-7M-45 25q43-34 88-7" fill="none" stroke="#000" strokeWidth="5" opacity=".2" />
        <path d="M-18-46q-27 45-7 93M4-50q-27 50-4 100M26-42q-23 43-2 84" fill="none" stroke="#fff" strokeWidth="5" opacity=".42" />
      </g>
      <g transform="translate(381 213)">
        <circle r="41" fill="#e07a2c" />
        <circle r="36" fill="#ffe6bf" />
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d="M0-4L-10-27Q0-37 10-27Z" fill="#f59a42" transform={`rotate(${i * 45})`} />
        ))}
      </g>
      <g transform="translate(302 164)">
        <circle r="33" fill="#c98d4e" />
        <circle r="29" fill="#e2ae6e" />
        {[[-13, -11, 5], [9, -16, 4], [15, 3, 5], [-3, 3, 4], [-15, 11, 4], [6, 17, 5]].map(([x, y, r]) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r={r} fill="#6b3d2a" />
        ))}
      </g>
      <circle cx="232" cy="185" r="18" fill="var(--paint)" />
      <circle cx="225" cy="178" r="4" fill="#fff" opacity=".6" />
      <circle cx="370" cy="38" r="22" fill="var(--soft)" />
      <circle cx="370" cy="38" r="16" fill="none" stroke="#fff" strokeWidth="2.5" opacity=".6" />
      {[-5, 5].map((x) =>
        [-5, 5].map((y) => <circle key={`${x} ${y}`} cx={370 + x} cy={38 + y} r="2.8" fill="#4b2b33" />),
      )}
      <path d="M370 74V150" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 12" opacity=".5" />
      <path d="M186 74V334Q186 358 210 358H430Q454 358 454 334V74" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".65" />
      <path d="M172 70H196M444 70H468" stroke="#fff" strokeWidth="13" strokeLinecap="round" opacity=".85" />
      <path d="M203 104V236M203 256V276" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity=".18" />
    </>
  ),
};

export function GameArt({ game, className = "" }: { game: GameSlug; className?: string }) {
  return (
    <svg
      viewBox="0 0 640 400"
      preserveAspectRatio="xMidYMid slice"
      className={`block w-full ${className}`}
      aria-hidden="true"
    >
      {art[game]}
    </svg>
  );
}
