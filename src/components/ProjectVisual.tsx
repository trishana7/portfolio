import Image from "next/image";
import type { ReactNode } from "react";

import type { ProjectCover, SketchName } from "@/content/types";
import { type Tone, toneField } from "@/lib/tones";

type ProjectVisualProps = {
  cover: ProjectCover;
  tone: Tone;
  className?: string;
  priority?: boolean;
};

export function ProjectVisual({
  cover,
  tone,
  className = "",
  priority = false,
}: ProjectVisualProps) {
  return (
    <div
      data-theme={toneField[tone].theme}
      className={`field relative overflow-hidden rounded-2xl ${toneField[tone].className} ${className}`}
    >
      {cover.kind === "image" ? (
        <Image
          src={cover.src}
          alt={cover.alt}
          fill
          preload={priority}
          sizes="(min-width: 1200px) 1100px, 100vw"
          className="object-cover"
        />
      ) : (
        <svg
          viewBox="0 0 640 400"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 size-full font-sans"
          aria-hidden="true"
        >
          {sketches[cover.name]}
        </svg>
      )}
    </div>
  );
}

// Drawn for a 640 x 400 frame. Covers are cropped, so keep content about
// 70 units away from the edges.
const sketches: Record<SketchName, ReactNode> = {
  banking: <Banking />,
  security: <Security />,
  timesheet: <Timesheet />,
  candidates: <Candidates />,
  cases: <Cases />,
  clients: <Clients />,
  employees: <Employees />,
};

/** A customer's KYC checks lead to a risk grade. */
function Banking() {
  const grades = [
    { label: "Low", y: 70, width: 46 },
    { label: "Medium", y: 122, width: 92 },
    { label: "High", y: 174, width: 138 },
  ];
  return (
    <>
      <path
        d="M290 200H362"
        className="stroke-tint"
        strokeWidth="4"
        strokeDasharray="2 11"
        strokeLinecap="round"
        fill="none"
      />
      <g transform="translate(76 76)">
        <rect width="214" height="248" rx="12" className="fill-surface stroke-line" />
        <Person x={46} y={48} size={24} strong />
        <text x="84" y="56" className="fill-text" fontSize="22" fontWeight="600">KYC</text>
        {[106, 152, 198].map((y, i) => (
          <g key={y}>
            <circle
              cx="38"
              cy={y}
              r="13"
              className={i < 2 ? "fill-accent" : "fill-none stroke-tint"}
              strokeWidth="2.5"
            />
            {i < 2 && (
              <path
                d={`m32 ${y} 4.5 4.5 8-9`}
                className="stroke-on-accent"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            )}
            <rect x="66" y={y - 5} width={[116, 88, 102][i]} height="10" rx="5" className="fill-line" />
          </g>
        ))}
      </g>
      <g transform="translate(374 76)">
        <rect width="190" height="248" rx="12" className="fill-raised stroke-line" />
        <text x="26" y="42" className="fill-text" fontSize="21" fontWeight="600">Risk grade</text>
        {grades.map(({ label, y, width }, i) => (
          <g key={label}>
            <text x="26" y={y + 14} className={i === 0 ? "fill-text" : "fill-muted"} fontSize="17" fontWeight={i === 0 ? 600 : 400}>
              {label}
            </text>
            <rect x="26" y={y + 24} width="138" height="10" rx="5" className="fill-line" />
            <rect x="26" y={y + 24} width={width} height="10" rx="5" className={i === 0 ? "fill-accent" : "fill-muted"} />
          </g>
        ))}
      </g>
    </>
  );
}

/** A card for each employee, with one of them open for a change. */
function Employees() {
  return [0, 1, 2, 3, 4, 5].map((i) => {
    const open = i === 1;
    return (
      <g key={i} transform={`translate(${76 + (i % 3) * 168} ${i < 3 ? 72 : 208})`}>
        <rect width="152" height="120" rx="12" className={`${open ? "fill-raised" : "fill-surface"} stroke-line`} />
        <Person x={76} y={42} size={24} strong={open} />
        <rect x={[38, 28, 34, 42, 32, 36][i]} y="80" width={152 - 2 * [38, 28, 34, 42, 32, 36][i]} height="10" rx="5" className={open ? "fill-text" : "fill-muted"} />
        <rect x="48" y="98" width="56" height="8" rx="4" className="fill-line" />
        {open && (
          <g transform="translate(142 10)">
            <circle r="19" className="fill-accent" />
            <path
              d="m-7 7 1.5-5.5 8-8 4 4-8 8Z"
              className="fill-on-accent stroke-on-accent"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </g>
        )}
      </g>
    );
  });
}

/** A dashboard of events and threats, with a shield to keep watch. */
function Security() {
  return (
    <g transform="translate(76 68)">
      <rect width="488" height="264" rx="12" className="fill-raised stroke-line" />
      {[24, 42, 60].map((x) => (
        <circle key={x} cx={x} cy="22" r="5" className="fill-line" />
      ))}
      <rect x="18" y="42" width="276" height="204" rx="10" className="fill-surface" />
      <text x="36" y="74" className="fill-text" fontSize="19" fontWeight="600">Events</text>
      <path d="M36 128H276M36 172H276M36 216H276" className="stroke-line" strokeWidth="1.5" />
      <path
        d="M36 206C66 202 76 178 104 182S144 148 172 152 212 108 238 106 262 98 276 92V216H36Z"
        className="fill-accent"
        opacity=".22"
      />
      <path
        d="M36 206C66 202 76 178 104 182S144 148 172 152 212 108 238 106 262 98 276 92"
        className="stroke-accent"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
      <rect x="308" y="42" width="162" height="204" rx="10" className="fill-surface" />
      <text x="326" y="74" className="fill-text" fontSize="19" fontWeight="600">Threats</text>
      {[98, 130, 162].map((y, i) => (
        <g key={y}>
          <circle cx="331" cy={y + 5} r="5" className="fill-accent" />
          <rect x="344" y={y} width={[62, 48, 56][i]} height="10" rx="5" className="fill-muted" />
          <rect x="422" y={y - 3} width="32" height="16" rx="8" className={i === 0 ? "fill-accent" : "fill-line"} />
        </g>
      ))}
      <g transform="translate(446 230)">
        <circle r="36" className="fill-accent" />
        <path d="M0-20 16-14V0C16 10 8 17 0 20-8 17-16 10-16 0V-14Z" className="fill-on-accent" />
        <path
          d="m-7 0 5 5 9-10"
          className="stroke-accent"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </g>
    </g>
  );
}

/** Tracked hours on the left become lines on an invoice. */
function Timesheet() {
  const entries = [
    { task: "Design", hours: "2.5 h", y: 88 },
    { task: "Build", hours: "4.0 h", y: 170 },
    { task: "Review", hours: "1.0 h", y: 252 },
  ];
  return (
    <>
      {entries.map(({ task, hours, y }) => (
        <g key={task}>
          <path
            d={`M286 ${y + 30}C330 ${y + 30} 330 200 374 200`}
            className="stroke-tint"
            strokeWidth="4"
            strokeDasharray="2 11"
            strokeLinecap="round"
            fill="none"
          />
          <g transform={`translate(76 ${y})`}>
            <rect width="210" height="60" rx="10" className="fill-surface stroke-line" />
            <circle cx="32" cy="30" r="13" className="fill-none stroke-accent-text" strokeWidth="3" />
            <path
              d="M32 22v8l6 4"
              className="stroke-accent-text"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <text x="58" y="37" className="fill-text" fontSize="19" fontWeight="600">{task}</text>
            <text x="192" y="37" textAnchor="end" className="fill-muted" fontSize="18">{hours}</text>
          </g>
        </g>
      ))}
      <g transform="translate(374 76)">
        <rect width="190" height="248" rx="10" className="fill-raised stroke-line" />
        <text x="22" y="42" className="fill-text" fontSize="21" fontWeight="600">Invoice</text>
        {[74, 106, 138].map((y, i) => (
          <g key={y} className="fill-line">
            <rect x="22" y={y} width={[78, 62, 86][i]} height="9" rx="4.5" />
            <rect x="136" y={y} width="32" height="9" rx="4.5" />
          </g>
        ))}
        <rect x="22" y="182" width="146" height="44" rx="8" className="fill-accent" />
        <text x="95" y="211" textAnchor="middle" className="fill-on-accent" fontSize="19" fontWeight="600">
          7.5 h
        </text>
      </g>
    </>
  );
}

/** A review queue, with the candidate being scored in front. */
function Candidates() {
  const rows = [
    { y: 164, name: 124, detail: 82, score: 3 },
    { y: 238, name: 98, detail: 112, score: 4 },
  ];
  return (
    <>
      {rows.map(({ y, name, detail, score }) => (
        <g key={y} transform={`translate(110 ${y})`}>
          <rect width="420" height="62" rx="10" className="fill-surface stroke-line" />
          <Person x={36} y={31} size={18} />
          <rect x="70" y="19" width={name} height="9" rx="4.5" className="fill-muted" />
          <rect x="70" y="36" width={detail} height="8" rx="4" className="fill-line" />
          <Score x={286} y={31} value={score} />
        </g>
      ))}
      <g transform="translate(86 72)">
        <rect width="468" height="80" rx="12" className="fill-raised stroke-line" />
        <Person x={44} y={40} size={23} strong />
        <rect x="84" y="25" width="138" height="11" rx="5.5" className="fill-text" />
        <rect x="84" y="46" width="96" height="9" rx="4.5" className="fill-muted" />
        <Score x={258} y={40} value={5} />
        <rect x="386" y="20" width="62" height="40" rx="8" className="fill-accent" />
        <text x="417" y="47" textAnchor="middle" className="fill-on-accent" fontSize="20" fontWeight="600">
          4.8
        </text>
      </g>
      <circle cx="252" cy="327" r="5" className="fill-accent" />
      <text x="266" y="333" className="fill-muted" fontSize="17">2 more to review</text>
    </>
  );
}

function Person({
  x,
  y,
  size,
  strong = false,
}: {
  x: number;
  y: number;
  size: number;
  strong?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 20})`}>
      <circle r="20" className={strong ? "fill-accent" : "fill-line"} />
      <g className={strong ? "fill-on-accent" : "fill-surface"}>
        <circle cy="-5" r="6.5" />
        <path d="M-11.5 11.5a11.5 9 0 0 1 23 0 20 20 0 0 1-23 0Z" />
      </g>
    </g>
  );
}

function Score({ x, y, value }: { x: number; y: number; value: number }) {
  return [0, 1, 2, 3, 4].map((i) => (
    <circle
      key={i}
      cx={x + i * 22}
      cy={y}
      r="6.5"
      className={i < value ? "fill-accent-text" : "fill-none stroke-tint"}
      strokeWidth="2"
    />
  ));
}

/** One folder for each type of case. */
function Cases() {
  const folders = [
    { label: "Divorce", tab: 16, width: 112, y: 76, fill: "fill-surface" },
    { label: "Immigration", tab: 138, width: 148, y: 122, fill: "fill-surface" },
    { label: "Injury", tab: 296, width: 108, y: 168, fill: "fill-raised" },
  ];
  return (
    <>
      {folders.map(({ label, tab, width, y, fill }, i) => (
        <g key={label} transform={`translate(110 ${y})`}>
          <path
            d={`M${tab} 40V12a12 12 0 0 1 12-12h${width - 24}a12 12 0 0 1 12 12v28H408a12 12 0 0 1 12 12V${
              330 - y
            }H0V52a12 12 0 0 1 12-12Z`}
            className={`${fill} stroke-line`}
            strokeWidth="1.5"
          />
          <text
            x={tab + width / 2}
            y="28"
            textAnchor="middle"
            className={i === 2 ? "fill-text" : "fill-muted"}
            fontSize="18"
            fontWeight="600"
          >
            {label}
          </text>
        </g>
      ))}
      <g transform="translate(110 168)">
        <rect x="26" y="66" width="150" height="11" rx="5.5" className="fill-text" />
        <rect x="26" y="92" width="212" height="9" rx="4.5" className="fill-line" />
        <rect x="26" y="114" width="176" height="9" rx="4.5" className="fill-line" />
        <circle cx="362" cy="102" r="26" className="fill-accent" />
        <path
          d="m350 102 9 9 16-18"
          className="stroke-on-accent"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </g>
    </>
  );
}

/** Clients around the world, and the record kept for one of them. */
function Clients() {
  return (
    <>
      <g className="fill-surface stroke-line" strokeWidth="2">
        <circle cx="206" cy="200" r="122" />
        <g fill="none">
          <ellipse cx="206" cy="200" rx="46" ry="122" />
          <ellipse cx="206" cy="200" rx="92" ry="122" />
          <path d="M84 200h244M100 140h212M100 260h212" />
        </g>
      </g>
      <path
        d="M150 236C160 170 208 150 262 150M262 150C310 150 330 170 366 186"
        className="stroke-text"
        strokeWidth="4"
        strokeDasharray="2 11"
        strokeLinecap="round"
        fill="none"
      />
      {[
        [150, 236],
        [262, 150],
        [240, 272],
      ].map(([x, y]) => (
        <path
          key={x}
          d={`M${x} ${y}c-20-22-22-30-22-38a22 22 0 0 1 44 0c0 8-2 16-22 38Zm0-46a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z`}
          fillRule="evenodd"
          className="fill-accent"
        />
      ))}
      <g transform="translate(366 104)">
        <rect width="196" height="192" rx="12" className="fill-raised stroke-line" />
        <Person x={44} y={46} size={23} strong />
        <rect x="80" y="32" width="88" height="11" rx="5.5" className="fill-text" />
        <rect x="80" y="52" width="60" height="9" rx="4.5" className="fill-line" />
        {[96, 126, 156].map((y, i) => (
          <g key={y}>
            <circle
              cx="32"
              cy={y + 4}
              r="8"
              className={i < 2 ? "fill-accent" : "fill-none stroke-text"}
              strokeWidth="2"
            />
            <rect x="52" y={y} width={[112, 84, 98][i]} height="9" rx="4.5" className="fill-line" />
          </g>
        ))}
      </g>
    </>
  );
}
