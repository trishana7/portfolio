import Link from "next/link";

import { profile } from "@/content/profile";

import { RoomScene } from "./room/RoomScene";
import { Scene3D } from "./Scene3D";

export function Hero() {
  return (
    <section
      data-theme="dark"
      className="field relative flex min-h-[52rem] overflow-hidden bg-linear-to-b from-(--wall-top) to-(--wall-low) sm:min-h-[min(52rem,calc(100svh-4rem))]"
    >
      <div aria-hidden="true" className="lamp-light lamp-wall absolute inset-0" />
      <Scene3D
        view="desk"
        label={`${profile.name} at a desk with a laptop, a lamp and a sleeping cat`}
        className="absolute inset-0 size-full"
      >
        <RoomScene />
      </Scene3D>
      <div className="wrap pointer-events-none relative pt-12 pb-88 sm:pt-16 lg:pt-28">
        <div data-scene-copy className="arrive">
          <h1 className="max-w-[16ch] text-[clamp(2.5rem,5vw,4.25rem)] leading-[1.06]">
            {profile.headline}
          </h1>
          <p className="mt-5 max-w-[46ch] text-lg">{profile.intro}</p>
          <div className="pointer-events-auto mt-7 flex w-fit flex-wrap gap-3">
            <Link href="/projects" className="button button-primary">
              See projects
            </Link>
            <Link href="/play" className="button">
              Play a game
            </Link>
            {profile.cvUrl && (
              <a href={profile.cvUrl} download className="button">
                Download CV
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
