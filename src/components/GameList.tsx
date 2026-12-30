import Link from "next/link";

import { games } from "@/content/games";

import { GameArt } from "./GameArt";
import { Tilt } from "./Tilt";

type GameListProps = { headingLevel?: "h2" | "h3"; className: string };

export function GameList({
  headingLevel: Heading = "h2",
  className,
}: GameListProps) {
  return (
    <ul className={`grid gap-x-8 gap-y-12 ${className}`}>
      {games.map(({ slug, title, summary }) => (
        <li key={slug} className="reveal">
          <Link href={`/play/${slug}`} className="group block">
            <Tilt>
              <GameArt game={slug} className="aspect-[8/5]" />
            </Tilt>
            <Heading className="mt-4 text-2xl decoration-2 underline-offset-4 group-hover:underline">
              {title}
            </Heading>
            <p className="mt-1.5 max-w-[46ch] text-muted">{summary}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
