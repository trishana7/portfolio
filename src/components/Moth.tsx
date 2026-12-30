import type { Ref } from "react";

import { mothWing } from "@/lib/moth";

/** A luna moth centred on 0,0, about 104 wide. For use inside an <svg>. */
export function MothShape({ wings }: { wings?: Ref<SVGGElement> }) {
  return (
    <>
      <g ref={wings}>
        {[1, -1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`}>
            <path d={mothWing.hind} fill="#a9cfae" />
            <path d={mothWing.fore} fill="#c9e6c6" />
            <path d={mothWing.edge} fill="none" stroke="#a4577a" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="30" cy="-19" r="4.5" fill="#d9764f" />
            <circle cx="19" cy="18" r="3.5" fill="#d9764f" />
          </g>
        ))}
      </g>
      <path d="M0-20C-7-14-6 14 0 21 6 14 7-14 0-20Z" fill="#fff4e3" />
      <path d="M-2-19Q-6-32-15-34M2-19Q6-32 15-34" fill="none" stroke="#e2b98a" strokeWidth="2.5" strokeLinecap="round" />
    </>
  );
}

export function Moth({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-54 -46 108 110" className={className} aria-hidden="true">
      <MothShape />
    </svg>
  );
}
