"use client";

import type { PointerEvent, ReactNode } from "react";

/** Tips a picture towards the mouse, like a card held in the hand. */
export function Tilt({ children }: { children: ReactNode }) {
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse") return;
    const card = event.currentTarget;
    const box = card.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    card.style.setProperty("--tilt-x", `${(0.5 - y) * 12}deg`);
    card.style.setProperty("--tilt-y", `${(x - 0.5) * 14}deg`);
    card.style.setProperty("--shine-x", `${x * 100}%`);
    card.style.setProperty("--shine-y", `${y * 100}%`);
  }

  function reset(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.style.setProperty("--tilt-x", "0deg");
    event.currentTarget.style.setProperty("--tilt-y", "0deg");
  }

  return (
    <div className="tilt" onPointerMove={onPointerMove} onPointerLeave={reset}>
      <div className="tilt-card">{children}</div>
    </div>
  );
}
