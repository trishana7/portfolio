"use client";

import { useEffect, useRef } from "react";

import { toggleTheme } from "@/lib/theme";

import { MothShape } from "../Moth";
import { Books, Cat, HangingPlant, Lamp, Laptop, Mug, Plant } from "./objects";
import { Window } from "./Window";

const WIDTH = 1440;
const HEIGHT = 800;
const DESK = 690;
const MOTH_SCALE = 0.42;
/** Where the moth circles when there is no pointer to follow. */
const NEAR_LAMP = { x: 1236, y: 484 };

type Point = { x: number; y: number };

/** The desk at night, with one moth that flies towards the pointer. */
export function RoomScene() {
  const svg = useRef<SVGSVGElement>(null);
  const moth = useRef<SVGGElement>(null);
  const wings = useRef<SVGGElement>(null);

  useEffect(() => {
    const root = svg.current;
    if (!root) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const position = { ...NEAR_LAMP };
    const velocity = { x: 0, y: 0 };
    let pointer: Point | null = null;
    let frame = 0;
    let last = 0;
    let visible = false;

    function step(now: number) {
      const dt = Math.min((now - last) / 1000, 0.033);
      last = now;
      const time = now / 1000;
      const goal = pointer ?? NEAR_LAMP;
      // Moths never fly straight, so the target keeps wandering.
      const x = goal.x + Math.sin(time * 1.3) * 34 + Math.sin(time * 3.7) * 12;
      const y = goal.y + Math.cos(time * 1.7) * 24 + Math.sin(time * 4.3) * 10;
      velocity.x += ((x - position.x) * 7 - velocity.x * 3.2) * dt;
      velocity.y += ((y - position.y) * 7 - velocity.y * 3.2) * dt;
      position.x += velocity.x * dt;
      position.y += velocity.y * dt;
      const tilt = Math.max(-60, Math.min(60, velocity.x * 0.22));
      moth.current?.setAttribute(
        "transform",
        `translate(${position.x} ${position.y}) rotate(${tilt}) scale(${MOTH_SCALE})`,
      );
      wings.current?.setAttribute(
        "transform",
        `scale(${0.68 + Math.sin(time * 19) * 0.32} 1)`,
      );
      frame = requestAnimationFrame(step);
    }

    function update() {
      cancelAnimationFrame(frame);
      if (!visible || still.matches) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    }

    function onPointerMove(event: PointerEvent) {
      if (event.pointerType !== "mouse") return;
      const box = root!.getBoundingClientRect();
      const matrix = root!.getScreenCTM();
      const inside = event.clientY > box.top && event.clientY < box.bottom;
      pointer =
        inside && matrix
          ? new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
          : null;
    }

    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    onScreen.observe(root);
    still.addEventListener("change", update);
    window.addEventListener("pointermove", onPointerMove);
    return () => {
      cancelAnimationFrame(frame);
      onScreen.disconnect();
      still.removeEventListener("change", update);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      // Cropped from the left, so small screens still get the cat and the lamp.
      preserveAspectRatio="xMaxYMax slice"
      className="absolute inset-0 size-full"
      aria-hidden="true"
    >
      <radialGradient id="lamp-glow">
        <stop offset="0" stopColor="#ffb98a" stopOpacity=".62" />
        <stop offset="1" stopColor="#ffb98a" stopOpacity="0" />
      </radialGradient>
      <ellipse className="lamp-light" cx="1240" cy="540" rx="560" ry="340" fill="url(#lamp-glow)" />

      <g className="hidden xl:block">
        <g transform="translate(966 84) scale(.88)">
          <Window />
        </g>
        <g transform="translate(1384 0) scale(.9)">
          <HangingPlant />
        </g>
      </g>

      <rect y={DESK} width={WIDTH} height={HEIGHT - DESK} fill="var(--desk)" />
      <rect y={DESK} width={WIDTH} height="14" fill="var(--desk-edge)" />
      <path
        d={`M0 ${DESK + 44}H520M640 ${DESK + 44}H1440M0 ${DESK + 82}H260M380 ${DESK + 82}H1120M1240 ${DESK + 82}H1440`}
        stroke="#2e2038"
        strokeWidth="2.5"
        opacity=".16"
      />
      <ellipse className="lamp-light" cx="1200" cy={DESK + 34} rx="250" ry="30" fill="#ffd9a0" fillOpacity=".28" />

      <g transform={`translate(250 ${DESK + 6})`}>
        <Books />
      </g>
      <g transform={`translate(430 ${DESK + 6})`}>
        <Mug />
      </g>
      <g transform={`translate(622 ${DESK + 6}) scale(.82)`}>
        <Plant />
      </g>
      <g transform={`translate(866 ${DESK + 6}) scale(1.06)`}>
        <Laptop />
      </g>
      <g transform={`translate(1194 ${DESK + 8})`}>
        <Cat />
      </g>
      {/* The theme button in the header does the same for keyboards. */}
      <g
        transform={`translate(1378 ${DESK + 8})`}
        onClick={toggleTheme}
        className="cursor-pointer"
      >
        <Lamp />
      </g>

      <g
        ref={moth}
        transform={`translate(${NEAR_LAMP.x} ${NEAR_LAMP.y}) scale(${MOTH_SCALE})`}
        className="pointer-events-none"
      >
        <MothShape wings={wings} />
      </g>
    </svg>
  );
}
