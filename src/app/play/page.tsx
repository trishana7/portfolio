import type { Metadata } from "next";

import { GameList } from "@/components/GameList";
import { PageHeader } from "@/components/PageHeader";

export const metadata: Metadata = {
  title: "Play",
  description: "Four small games to play in the browser.",
};

export default function PlayPage() {
  return (
    <>
      <PageHeader title="Play" tone="deep" scene="games">
        <p>Four small games for when you have read enough about work.</p>
      </PageHeader>
      <div className="wrap section">
        <GameList className="md:grid-cols-2" />
      </div>
    </>
  );
}
