export type GameSlug = "moth-light" | "yarn-bounce" | "pagoda" | "moon-jar" | "last-one-standing" | "who-was-the-killer";

/** What to press, and what it does. */
export type Control = {
  use: string[];
  for: string;
};

export type GameInfo = {
  slug: GameSlug;
  title: string;
  summary: string;
  /** What the player is after, in one sentence. */
  goal: string;
  controls: Control[];
  /** For phones and tablets, if they are played in another way. */
  touch?: Control[];
  /** The things in the game and what each one is for. */
  things: { title: string; items: { name: string; text: string }[] };
  rules: { name: string; text: string }[];
};

const pause: Control = { use: ["Esc"], for: "Pause" };

export const games: GameInfo[] = [
  {
    slug: "moth-light",
    title: "Moth Light",
    summary: "Guide a luna moth through the garden and collect all my skills.",
    goal: "Catch every skill before you run out of moths.",
    controls: [
      { use: ["Space", "Click"], for: "Hold to climb" },
      { use: ["Let go"], for: "Drop" },
      pause,
    ],
    touch: [
      { use: ["Hold"], for: "Climb" },
      { use: ["Let go"], for: "Drop" },
    ],
    things: {
      title: "What you meet",
      items: [
        { name: "Skills", text: "100 points and a new light on your string" },
        { name: "Fireflies", text: "10 points each" },
        { name: "Moonflowers", text: "50 points and one moth back" },
        { name: "Bats, rain and hedges", text: "Cost you a moth" },
      ],
    },
    rules: [
      { name: "Moths", text: "You have three. After a hit, nothing hurts you for a moment" },
      { name: "Missed skills", text: "Come past again later" },
      { name: "Every skill", text: "Catch them all for 1,000 points more" },
      { name: "Speed", text: "The further you fly, the faster it gets" },
    ],
  },
  {
    slug: "yarn-bounce",
    title: "Yarn Bounce",
    summary: "Steer a bouncing ball of yarn up the bookcase, away from the cat.",
    goal: "Climb as high as you can. The yarn bounces by itself, and you steer.",
    controls: [
      { use: ["Mouse"], for: "The yarn follows it" },
      { use: ["\u2190", "\u2192"], for: "Or steer with the keys" },
      pause,
    ],
    touch: [{ use: ["Slide"], for: "The yarn follows your finger" }],
    things: {
      title: "What you meet",
      items: [
        { name: "Buttons", text: "25 points each" },
        { name: "Cushions", text: "Throw you more than twice as high" },
        { name: "Loose books", text: "Fall after one bounce" },
        { name: "The cat", text: "Gets the yarn if you drop out of sight" },
      ],
    },
    rules: [
      { name: "Points", text: "Your height counts, and the buttons come on top" },
      { name: "The way up", text: "There is always a shelf that you can reach" },
      { name: "Shelves", text: "Get shorter and further apart as you climb" },
    ],
  },
  {
    slug: "pagoda",
    title: "Pagoda",
    summary: "Stack floor on floor and build the tallest pagoda in the valley.",
    goal: "Drop each floor right on top of the one below.",
    controls: [{ use: ["Space", "Click"], for: "Drop the floor" }, pause],
    touch: [{ use: ["Tap"], for: "Drop the floor" }],
    things: {
      title: "How a floor lands",
      items: [
        { name: "Right on top", text: "Perfect, and nothing breaks off" },
        { name: "Three perfect in a row", text: "Your floors start to grow back" },
        { name: "Over the edge", text: "That part breaks off, so the next floor is narrower" },
        { name: "Next to the tower", text: "The game is over" },
      ],
    },
    rules: [
      { name: "Points", text: "One for every floor" },
      { name: "Sides", text: "Each floor comes from the other side than the last" },
      { name: "Speed", text: "Floors move a little faster as the tower grows" },
    ],
  },
  {
    slug: "moon-jar",
    title: "Moon Jar",
    summary: "Fill a jar with small round things until you have made a moon.",
    goal: "Two of a kind join into something larger. Keep going until you have a moon.",
    controls: [
      { use: ["Mouse", "\u2190", "\u2192"], for: "Move" },
      { use: ["Click", "Space"], for: "Drop" },
      pause,
    ],
    touch: [
      { use: ["Slide"], for: "Move" },
      { use: ["Let go"], for: "Drop" },
    ],
    things: {
      title: "What joins",
      items: [
        { name: "Two of a kind", text: "Become the next size up" },
        { name: "The moon", text: "The largest of all, and worth 100 points" },
        { name: "Two moons", text: "Disappear for 200 points and make room" },
      ],
    },
    rules: [
      { name: "The dotted line", text: "Shows where the next thing lands" },
      { name: "The row below", text: "Shows every size in order. The faint ones are still to come" },
      { name: "The rim", text: "The game ends when something stays above it" },
    ],
  },
  {
    slug: "last-one-standing",
    title: "Last One Standing",
    summary: "Land on an island with eleven rivals and be the last one left.",
    goal: "Knock out all eleven rivals before you lose your three lives.",
    controls: [
      { use: ["W", "A", "S", "D"], for: "Walk" },
      { use: ["Mouse", "\u2190", "\u2192"], for: "Look around" },
      { use: ["Space"], for: "Aim and shoot for you" },
      { use: ["Click"], for: "Shoot where you aim" },
      { use: ["M"], for: "Open the map" },
      { use: ["V"], for: "Change the view" },
      pause,
    ],
    touch: [
      { use: ["Left thumb"], for: "Walk" },
      { use: ["Right thumb"], for: "Look around" },
      { use: ["Face a rival"], for: "Shoots for you" },
      { use: ["Small map"], for: "Tap to open" },
    ],
    things: {
      title: "What to pick up",
      items: [
        { name: "Pistol", text: "Always with you, and never empty" },
        { name: "Rifle", text: "For rivals far away" },
        { name: "Shotgun", text: "For rivals up close" },
        { name: "White box", text: "Gives back 50% of your life" },
      ],
    },
    rules: [
      { name: "Lives", text: "You have three of 100% each. Your rivals have one" },
      { name: "The circle", text: "It keeps closing. Outside it, the storm hurts you" },
      { name: "Hiding", text: "Bushes hide you until you shoot" },
      { name: "Red marks", text: "They point to whoever is shooting nearby" },
      { name: "Look speed", text: "Too fast or too slow? Set it with the slider below the game" },
    ],
  },
  {
    slug: "who-was-the-killer",
    title: "Who Was the Killer?",
    summary: "Five houses, five murders. Walk around, search the rooms, and work out which guest did it.",
    goal: "Find out who did it, with what, and why.",
    controls: [
      { use: ["W", "A", "S", "D"], for: "Walk" },
      { use: ["Mouse", "\u2190", "\u2192"], for: "Look around" },
      { use: ["E", "Click"], for: "Search a place, or talk to a guest" },
      { use: ["N"], for: "Open your notebook" },
      { use: ["Esc"], for: "Close what is open, or pause" },
    ],
    touch: [
      { use: ["Left thumb"], for: "Walk" },
      { use: ["Right thumb"], for: "Look around" },
      { use: ["Button at the bottom"], for: "Search a place, or talk to a guest" },
    ],
    things: {
      title: "How to solve it",
      items: [
        { name: "Search", text: "Something to look at glows. The small map has a dot in every room that still hides something" },
        { name: "Ask", text: "Every guest can tell you where they were, and what they thought of the victim" },
        { name: "Show", text: "If a clue does not fit what a guest said, show it to them. Some killers then tell a second story" },
        { name: "Locked places", text: "What opens them is somewhere else in the house" },
        { name: "Name the killer", text: "In your notebook, when you know who, with what and why" },
      ],
    },
    rules: [
      { name: "Lies", text: "Only the killer lies. Others can be wrong without knowing it" },
      { name: "Clues", text: "Always true" },
      { name: "Time", text: "Take as long as you like. Nobody else is in danger" },
      { name: "Wrong answers", text: "You hear which part is wrong, and go on. The first try is worth three stars, then two, then one" },
      { name: "Your notebook", text: "Every case has its own, and it is saved all the time" },
      { name: "The five cases", text: "Play them in any order. From the first to the last, they tell one story" },
      { name: "Look speed", text: "Too fast or too slow? Set it with the slider below the game" },
    ],
  },
];

export function getGame(slug: GameSlug) {
  return games.find((game) => game.slug === slug)!;
}
