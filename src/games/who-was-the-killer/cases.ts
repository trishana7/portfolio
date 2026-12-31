// The story of Who Was the Killer. Every chapter is one murder in one house.
// Everybody tells the truth but the killer, and one clue shows the lie.
import type { Place, RoomName } from "./house";
import type { Point } from "../walls";

export type Look = {
  skin: string;
  /** How the hair is drawn. */
  cut: "long" | "short" | "bun" | "curly" | "bob" | "beard";
  hair: "black" | "brown" | "grey";
  coat: "red" | "blue" | "green" | "plum" | "sand";
  wears?: "glasses" | "a hat" | "a scarf";
};

export type Topic = "where" | "about";

export type Guest = Look & {
  id: string;
  name: string;
  /** Who they are to the victim. */
  job: string;
  room: RoomName;
  /** Where they stand in that room, and what they look at when you are not there. */
  at: Point;
  facing: Point;
  /** What they answer to each question, and what the notebook keeps of it. */
  where: { says: string; note: string };
  about: { says: string; note: string; reason?: string };
  /** What they say about something you show them. */
  shown: Record<string, string>;
  otherwise: string;
};

/** How something looks when you hold it. */
export type Model = "watch" | "letter" | "torn" | "cups" | "knife" | "music" | "pills" | "note" | "candlestick";

export type Thing = {
  id: string;
  model: Model;
  at: Place;
  /** What the button says. */
  look: string;
  title: string;
  text: string;
  /** What it tells you, in plain words. */
  means: string;
  /** It can kill. This is its name in the list of weapons. */
  weapon?: string;
  /** It shows a reason, from the list of reasons. */
  reason?: string;
};

/** Something that confirms what a guest said: another guest's answer, or a thing. */
export type Fit = { guest: string; by: { guest: string } | { thing: string }; note: string };

/** A thing that cannot be true together with what a guest said. */
export type Clash = { guest: string; thing: string; note: string; now: string };

export type Case = {
  house: string;
  victim: string;
  time: string;
  /** Three rooms above the hall and three below it. */
  rooms: RoomName[];
  guests: Guest[];
  /** The first one is where the victim lies. */
  things: Thing[];
  reasons: Record<string, string>;
  fits: Fit[];
  clashes: Clash[];
  answer: { who: string; what: string; why: string };
  /** What happened, one page at a time. */
  truth: string[];
};

const mothHouse: Case = {
  house: "Moth House",
  victim: "Mr. Rana",
  time: "nine",
  rooms: ["library", "music room", "kitchen", "bedroom", "bathroom", "garden room"],
  guests: [
    {
      id: "asha",
      name: "Asha",
      job: "his cook",
      skin: "#d99a70",
      cut: "bun",
      hair: "black",
      coat: "green",
      room: "kitchen",
      at: { x: 214, y: 92 },
      facing: { x: 114, y: 147 },
      where: { says: "In the kitchen, with Maya. We drank tea until ten.", note: "In the kitchen with Maya" },
      about: {
        says: "He told me to leave at the end of the month. I was angry, yes. But I have already found a new job.",
        note: "He told her to leave, and she was angry",
        reason: "leave",
      },
      shown: {
        watch: "Nine o’clock? Maya and I were on our second cup.",
        cups: "One is mine and one is Maya’s. We sat there from eight until ten.",
        knife: "I never use that one. It could not cut butter.",
        candlestick: "That always stood on his shelf in the library! Who puts it in a plant?",
        note: "I wrote that. The pipe broke at six, and nobody has had any water since.",
        torn: "Poor Maya. She told me about it over our tea.",
        letter: "So that is why he was in such a bad mood.",
      },
      otherwise: "I do not know anything about that.",
    },
    {
      id: "maya",
      name: "Maya",
      job: "his niece",
      skin: "#e3a87f",
      cut: "long",
      hair: "brown",
      coat: "red",
      wears: "a scarf",
      room: "bedroom",
      at: { x: 196, y: 92 },
      facing: { x: 206, y: 0 },
      where: { says: "In the kitchen. Asha made tea, and we talked until ten.", note: "In the kitchen with Asha" },
      about: {
        says: "I asked him for money, and he said no. We did not say a word to each other at dinner.",
        note: "He would not lend her money",
        reason: "money",
      },
      shown: {
        cups: "Mine is the one with all the sugar in it.",
        torn: "Yes, that is mine. He said no, so I tore it up. But I never hurt him.",
        letter: "Copies? He was so proud of those paintings.",
        candlestick: "It is from the library. There used to be a candle in it.",
        note: "Asha told me about the pipe. I had to brush my teeth with tea.",
      },
      otherwise: "I have never seen that before.",
    },
    {
      id: "kiran",
      name: "Kiran",
      job: "his piano player",
      skin: "#b97a54",
      cut: "beard",
      hair: "black",
      coat: "blue",
      room: "music room",
      at: { x: 178, y: 72 },
      facing: { x: 91, y: 40 },
      where: { says: "I was playing the piano. Tara turned the pages for me.", note: "In the music room with Tara" },
      about: {
        says: "He wanted to sell this piano. I have played it since I was six.",
        note: "He wanted to sell the piano",
        reason: "piano",
      },
      shown: {
        music: "Tara signed that for me, right after the last note. It was nine o’clock.",
        candlestick: "That is heavy. And look, it is bent.",
        letter: "I always thought that those mountains looked a little flat.",
        note: "Yes, the water has been off all evening.",
      },
      otherwise: "Sorry, that says nothing to me.",
    },
    {
      id: "tara",
      name: "Tara",
      job: "his doctor",
      skin: "#f0bf9d",
      cut: "bob",
      hair: "grey",
      coat: "plum",
      wears: "glasses",
      room: "garden room",
      at: { x: 92, y: 66 },
      facing: { x: 150, y: 0 },
      where: { says: "In the music room with Kiran. I turned the pages for him.", note: "In the music room with Kiran" },
      about: {
        says: "He told everybody that I gave him the wrong pills. That was not true.",
        note: "He spoke badly about her",
        reason: "pills",
      },
      shown: {
        watch: "I looked at him. Somebody hit him once, with something heavy.",
        music: "My name and the time. Doctors always write down the time.",
        pills: "Those are from me. The bottle is still sealed, so he never took any.",
        knife: "No. He was not cut.",
        candlestick: "Something like this, yes. The shape is right.",
      },
      otherwise: "I cannot help you with that.",
    },
    {
      id: "dev",
      name: "Dev",
      job: "who sold him paintings",
      skin: "#c98a60",
      cut: "short",
      hair: "black",
      coat: "sand",
      wears: "a hat",
      room: "hall",
      at: { x: 862, y: 74 },
      facing: { x: 924, y: 74 },
      where: { says: "I was in the bath. A long, hot bath.", note: "In the bath, alone" },
      about: {
        says: "We were good friends. He loved my paintings. Look, they are all over this hall.",
        note: "They were good friends, he says",
      },
      shown: {
        note: "No water? Then … all right. I was not in the bath. I was walking around the house. That is not a crime!",
        letter: "He was wrong! My paintings are real. Most of them.",
        torn: "You see? Ask Maya about that, not me.",
        candlestick: "I have never touched that.",
        watch: "A pity. That was a good watch.",
      },
      otherwise: "Why do you ask me? Ask the others.",
    },
  ],
  things: [
    {
      id: "watch",
      model: "watch",
      at: { room: "library", spot: "floor" },
      look: "Look at Mr. Rana",
      title: "His broken watch",
      text: "He was hit on the head, and fell on his watch. It stopped at nine.",
      means: "It happened at nine, with something heavy.",
    },
    {
      id: "letter",
      model: "letter",
      at: { room: "library", spot: "desk" },
      look: "Look in the desk",
      title: "A letter he never sent",
      text: "“Dev, your paintings are copies. I will tell the police tomorrow.”",
      means: "Mr. Rana had found out about the paintings.",
      reason: "copies",
    },
    {
      id: "music",
      model: "music",
      at: { room: "music room", spot: "piano" },
      look: "Look at the music",
      title: "A page of music",
      text: "Somebody wrote on it: “Played at nine, and played well. Tara”",
      means: "Tara and Kiran were at the piano at nine.",
    },
    {
      id: "cups",
      model: "cups",
      at: { room: "kitchen", spot: "table" },
      look: "Look at the table",
      title: "Two cups of tea",
      text: "Both are empty, and the pot is too. One has a lot of sugar left in it.",
      means: "Two people sat here for a long time.",
    },
    {
      id: "knife",
      model: "knife",
      at: { room: "kitchen", spot: "drawer" },
      look: "Look in the drawer",
      title: "The kitchen knife",
      text: "It is covered in dust.",
      means: "Nobody has used it for weeks.",
      weapon: "The kitchen knife",
    },
    {
      id: "torn",
      model: "torn",
      at: { room: "bedroom", spot: "basket" },
      look: "Look in the basket",
      title: "A torn letter",
      text: "“No, Maya. I will not lend you money again.”",
      means: "Maya had a reason to be angry with him.",
      reason: "money",
    },
    {
      id: "pills",
      model: "pills",
      at: { room: "bathroom", spot: "cabinet" },
      look: "Look in the cabinet",
      title: "Sleeping pills",
      text: "They are from Tara. The bottle is still sealed.",
      means: "Nobody has taken any.",
      weapon: "The sleeping pills",
    },
    {
      id: "note",
      model: "note",
      at: { nextTo: "bathroom" },
      look: "Read the note",
      title: "A note by the bathroom",
      text: "“No water since six. Sorry! Asha”",
      means: "Nobody could have a bath after six.",
    },
    {
      id: "candlestick",
      model: "candlestick",
      at: { room: "garden room", spot: "pot" },
      look: "Look in the plant pot",
      title: "A candlestick",
      text: "It is heavy, and it is bent. Somebody has pushed it deep into the soil.",
      means: "Somebody did not want it to be found.",
      weapon: "The candlestick",
    },
  ],
  reasons: {
    copies: "He knew that the paintings were copies",
    money: "He would not lend Maya money",
    leave: "He told Asha to leave",
    piano: "He wanted to sell the piano",
    pills: "He spoke badly about Tara",
  },
  fits: [
    { guest: "asha", by: { guest: "maya" }, note: "Maya says the same" },
    { guest: "asha", by: { thing: "cups" }, note: "There are two cups in the kitchen" },
    { guest: "maya", by: { guest: "asha" }, note: "Asha says the same" },
    { guest: "maya", by: { thing: "cups" }, note: "There are two cups in the kitchen" },
    { guest: "kiran", by: { guest: "tara" }, note: "Tara says the same" },
    { guest: "kiran", by: { thing: "music" }, note: "Tara wrote the time on his music" },
    { guest: "tara", by: { guest: "kiran" }, note: "Kiran says the same" },
    { guest: "tara", by: { thing: "music" }, note: "She wrote the time on the music" },
  ],
  clashes: [
    {
      guest: "dev",
      thing: "note",
      note: "This does not fit: there was no water after six",
      now: "Now he says that he walked around the house. Nobody saw him",
    },
  ],
  answer: { who: "dev", what: "candlestick", why: "copies" },
  truth: [
    "“Yes. It was me.” Dev looks at the floor. “He knew that my paintings were copies, and he was going to tell the police.”",
    "“At nine everybody was busy. I took the candlestick from his shelf. Afterwards I hid it under the plant.”",
    "There is a letter in his pocket, without a name: “I know about your paintings. Stop Mr. Rana, or I will tell everybody. Then go to Lake House.”",
    "So Dev killed Mr. Rana. But somebody else wanted it.",
  ],
};

export const cases: Case[] = [mothHouse];
