import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { games, type GameSlug } from "@/content/games";
import { skillGroups } from "@/content/skills";
import { MoonJar } from "@/games/moon-jar/MoonJar";
import { MothLight } from "@/games/moth-light/MothLight";
import { Pagoda } from "@/games/pagoda/Pagoda";
import { YarnBounce } from "@/games/yarn-bounce/YarnBounce";

export const dynamicParams = false;

const skills = skillGroups.flatMap((group) =>
  group.skills.map(({ name }) => name),
);

const boards: Record<GameSlug, ReactNode> = {
  "moth-light": <MothLight skills={skills} />,
  "yarn-bounce": <YarnBounce />,
  pagoda: <Pagoda />,
  "moon-jar": <MoonJar />,
};

export function generateStaticParams() {
  return games.map(({ slug }) => ({ game: slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/play/[game]">): Promise<Metadata> {
  const { game: slug } = await params;
  const game = games.find((item) => item.slug === slug);
  return game ? { title: game.title, description: game.summary } : {};
}

export default async function GamePage({ params }: PageProps<"/play/[game]">) {
  const { game: slug } = await params;
  const game = games.find((item) => item.slug === slug);
  if (!game) notFound();

  return (
    <div className="wrap pt-8 pb-20 sm:pt-10">
      <Link href="/play" className="link text-muted">
        All games
      </Link>
      <h1 className="mt-5 text-4xl sm:text-5xl">{game.title}</h1>
      <p className="mt-2 mb-7 text-lg text-muted">{game.summary}</p>
      {boards[game.slug]}
      <section className="mt-16 border-t border-line pt-8">
        <h2 className="text-2xl">How it works</h2>
        <dl className="mt-5 grid gap-x-10 gap-y-5 sm:grid-cols-2 lg:grid-cols-4">
          {game.rules.map(({ name, text }) => (
            <div key={name}>
              <dt className="font-semibold">{name}</dt>
              <dd className="text-muted">{text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 text-muted">
          Your best result is saved in this browser only.
        </p>
      </section>
    </div>
  );
}
