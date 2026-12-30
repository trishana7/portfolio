"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import type { Framing, View } from "@/three/stage";

// Kept after the first visit, so that coming back shows the room at once.
let three: typeof import("@/three/stage") | undefined;

/** The room on the home page: beside the text, or under it on narrow screens. */
function frameDesk(width: number, height: number): Framing {
  if (width >= 1024) {
    return { x: width * 0.735, y: height * 0.85, unit: Math.min(width * 0.103, height * 0.182) };
  }
  const room = document.querySelector("[data-scene=desk]");
  const copy = document.querySelector("[data-scene-copy]");
  const top = room?.getBoundingClientRect().top ?? 0;
  const used = (copy?.getBoundingClientRect().bottom ?? top + height * 0.55) - top;
  const y = height - 58;
  return { x: width / 2, y, unit: Math.min(width * 0.235, (y - used - 16) / 2.6), compact: true };
}

function frameHello(width: number, height: number): Framing {
  return { x: width * 0.5, y: height - 10, unit: Math.min(width / 4.1, height / 2.65) };
}

type Scene3DProps = {
  view: View;
  label: string;
  className?: string;
  /** Shown instead when the browser cannot draw 3D. */
  children: ReactNode;
};

const frames = { desk: frameDesk, hello: frameHello };

export function Scene3D({ view, label, className = "", children }: Scene3DProps) {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const ready = three?.readyStage(view);
    if (ready) return ready.show(element, frames[view]);

    let hide: (() => void) | undefined;
    let cancelled = false;
    async function start() {
      try {
        three ??= await import("@/three/stage");
        const stage = await three.loadStage(view);
        if (cancelled || !element) return;
        hide = stage.show(element, frames[view]);
        element.animate({ opacity: [0, 1] }, 350);
      } catch {
        if (!cancelled) setFailed(true);
      }
    }
    // The page itself comes first. The 3D library is large and takes a moment.
    const frame = requestAnimationFrame(() => setTimeout(start));
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      hide?.();
    };
  }, [view]);

  if (failed) return children;
  return (
    <div ref={host} data-scene={view} role="img" aria-label={label} className={className} />
  );
}
