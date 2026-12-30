import type { Guest } from "./story";

const INK = "#2e2038";
const hairs: Record<Guest["hair"], string> = { black: "#2b2029", brown: "#94582f", grey: "#b9b3bf" };
const coats: Record<Guest["coat"], string> = { red: "#b8434f", blue: "#3b6ea3", green: "#4b8057" };

/** Head and shoulders, in a frame 100 wide and 100 tall. */
export function Portrait({ guest, className = "" }: { guest: Guest; className?: string }) {
  const { skin, cut, wears } = guest;
  const hair = hairs[guest.hair];
  const coat = coats[guest.coat];
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {cut === "long" && <path d="M24 46C22 14 78 14 76 46L82 88H18Z" fill={hair} />}
      {cut === "bob" && <path d="M23 44C20 12 80 12 77 44L79 64Q74 70 66 68H34Q26 70 21 64Z" fill={hair} />}
      {cut === "bun" && <circle cx="50" cy="13" r="11" fill={hair} />}
      {cut === "curly" &&
        [[27, 34], [24, 48], [28, 60], [73, 34], [76, 48], [72, 60], [36, 24], [50, 20], [64, 24]].map(([x, y]) => (
          <circle key={`${x} ${y}`} cx={x} cy={y} r="11" fill={hair} />
        ))}
      <path d="M10 100Q12 76 38 73H62Q88 76 90 100Z" fill={coat} />
      <path d="M41 60H59V74Q50 84 41 74Z" fill={skin} />
      <path d="M41 66Q50 74 59 66V70Q50 79 41 70Z" fill={INK} opacity=".16" />
      {/* Collar */}
      {wears !== "a scarf" && <path d="M36 73L50 86 64 73 70 78 54 97H46L30 78Z" fill="#fff" opacity=".22" />}
      <ellipse cx="50" cy="46" rx="21" ry="24" fill={skin} />
      {cut === "beard" && (
        <path d="M29 46Q30 74 50 74T71 46Q68 58 60 57 50 53 40 57 32 58 29 46Z" fill={hair} />
      )}
      {cut === "beard" && <path d="M44 62Q50 65 56 62" fill="none" stroke="#c98a7c" strokeWidth="2.5" strokeLinecap="round" />}
      {(cut === "short" || cut === "beard") && <path d="M28 44C24 16 42 14 54 16 74 16 76 32 72 44 70 34 64 31 56 32 42 34 32 32 28 44Z" fill={hair} />}
      {cut === "long" && <path d="M28 48C26 22 40 18 50 18S74 22 72 48C70 36 62 30 50 27 38 30 30 36 28 48Z" fill={hair} />}
      {cut === "bob" && <path d="M28 44C26 20 74 20 72 44 64 34 36 34 28 44Z" fill={hair} />}
      {cut === "bun" && <path d="M28 44C26 18 74 18 72 44 68 32 58 28 50 28S32 32 28 44Z" fill={hair} />}
      {cut === "curly" &&
        [[36, 28], [46, 25], [56, 25], [65, 29]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="7.5" fill={hair} />)}

      <path d="M36 41Q41 38 45 41M55 41Q59 38 64 41" fill="none" stroke={hair} strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="41" cy="47" r="2.5" fill={INK} />
      <circle cx="59" cy="47" r="2.5" fill={INK} />
      <path d="M50 48Q47 54 51 55" fill="none" stroke={INK} strokeWidth="1.6" strokeLinecap="round" opacity=".45" />
      {cut !== "beard" && <path d="M44 61Q50 65 56 61" fill="none" stroke="#b04a52" strokeWidth="2.6" strokeLinecap="round" />}

      {wears === "glasses" && (
        <g fill="#fff" fillOpacity=".22" stroke={INK} strokeWidth="2.4">
          <circle cx="41" cy="47" r="7.5" />
          <circle cx="59" cy="47" r="7.5" />
          <path d="M48.5 46Q50 44.5 51.5 46M33.5 46L29 44M66.5 46L71 44" fill="none" />
        </g>
      )}
      {wears === "a scarf" && (
        <>
          <path d="M31 70Q50 84 69 70L72 79Q50 94 28 79Z" fill="#f2c15f" />
          <path d="M58 82L72 78 70 100H57Z" fill="#dba63f" />
          <path d="M36 74L34 82M46 78L45 87M56 78L57 87" stroke="#fff" strokeWidth="2" opacity=".5" />
        </>
      )}
      {wears === "a hat" && (
        <>
          <path d="M31 27C31 4 69 4 69 27Z" fill="#3b4a5e" />
          <path d="M31 21H69V28H31Z" fill="#f2c15f" />
          <path d="M17 28Q50 18 83 28 80 34 50 32 20 34 17 28Z" fill="#3b4a5e" />
          <path d="M64 24Q72 8 78 9 76 18 67 25Z" fill="#fdeedb" />
        </>
      )}
    </svg>
  );
}
