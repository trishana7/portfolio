export type GameSlug = "moth-light" | "yarn-bounce" | "pagoda" | "moon-jar";

export type GameInfo = {
  slug: GameSlug;
  title: string;
  summary: string;
  rules: { name: string; text: string }[];
};

export const games: GameInfo[] = [
  {
    slug: "moth-light",
    title: "Moth Light",
    summary: "Guide a luna moth through the garden and collect all my skills.",
    rules: [
      { name: "Skills", text: "100 points and a new light on your string" },
      { name: "Fireflies", text: "10 points each" },
      { name: "Moonflowers", text: "50 points and one moth back" },
      { name: "Bats, rain and hedges", text: "Cost you a moth" },
    ],
  },
  {
    slug: "yarn-bounce",
    title: "Yarn Bounce",
    summary: "Steer a bouncing ball of yarn up the bookcase, away from the cat.",
    rules: [
      { name: "Steering", text: "Use the mouse, a finger, or the left and right arrow keys" },
      { name: "Buttons", text: "25 points each, on top of your height" },
      { name: "Loose books", text: "Fall after one bounce, but there is always another way up" },
      { name: "Cushions", text: "Throw you more than twice as high" },
    ],
  },
  {
    slug: "pagoda",
    title: "Pagoda",
    summary: "Stack floor on floor and build the tallest pagoda in the valley.",
    rules: [
      { name: "Dropping", text: "Press Space, click or tap when the floor is over the tower" },
      { name: "Edges", text: "Whatever hangs over breaks off, so the next floor is narrower" },
      { name: "Perfect floors", text: "Nothing breaks off. From three in a row, floors grow back" },
      { name: "Speed", text: "Floors move a little faster as the tower grows" },
    ],
  },
  {
    slug: "moon-jar",
    title: "Moon Jar",
    summary: "Fill a jar with small round things until you have made a moon.",
    rules: [
      { name: "Dropping", text: "Click, tap or press Space. A dotted line shows where it lands" },
      { name: "Two of a kind", text: "Join into the next size up, from a bead to a full moon" },
      { name: "The row below", text: "Shows every size in order. The faint ones are still to come" },
      { name: "The rim", text: "The game ends when something stays above it" },
    ],
  },
];
