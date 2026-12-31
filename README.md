# Portfolio

Portfolio site of Trishana Rai, full stack developer. Built with Next.js, TypeScript and Tailwind CSS.

## Run it

```bash
pnpm install
pnpm dev      # http://localhost:3005
pnpm build
pnpm lint
```

## Pages

| Address | What it shows |
| --- | --- |
| `/` | Headline, two projects and the games |
| `/projects` | All projects, each with its own page |
| `/experience` | Jobs, newest first, education and training |
| `/about` | Bio, services and skills |
| `/play` | Moth Light, Yarn Bounce, Pagoda, Moon Jar, Last One Standing and Who Was the Killer? |
| `/contact` | Email, phone and social links |

The menu is in `src/content/pages.ts`.

## The 3D room

The girl, her desk and the cat are real 3D, drawn in the browser with [three.js](https://threejs.org).
There are no model files: everything is built from code in `src/three`.
The island in Last One Standing and the house in Who Was the Killer? are made the same way, in `src/games`.

| File | What is in it |
| --- | --- |
| `girl.ts` | The girl. Skin and hair colours are at the top, in `look`. Her sweater and glasses follow the theme |
| `cat.ts`, `room.ts` | The cat, and everything on and around the desk |
| `stage.ts` | Lights, camera, and what happens on hover and click |
| `surfaces.ts`, `dress.ts` | Wood, cloth, fur and the rest, drawn by the graphics card, so there are no pictures to download |
| `mirror.ts` | What the desk, floors, mirrors and water reflect |
| `rest.ts` | Prepares 3D in small steps, so that the page stays quick |

The room stays still. She follows the mouse, and waves when you click her. The cat wakes on hover, and the lamp switches the theme.
`src/components/Scene3D.tsx` puts the room on the home and About pages. If a browser cannot draw 3D, the flat drawing
in `src/components/room` is shown instead. All movement stops for visitors who ask their device for less motion.

## Games

Each game has a folder in `src/games`, with its rules in a separate file from what is drawn on screen.
Titles and instructions are in `src/content/games.ts`. Moth Light uses your skills from `skills.ts`.
Best results are saved in the visitor's browser. All games share `CanvasGame.tsx`, which has the score, pause, sound
and controls. The guests, clues and story of Who Was the Killer? are in `cases.ts`, in its folder.

## Change your details

All personal content is in `src/content`. The window on the home page looks out on Kathmandu;
it is drawn in `src/three/room.ts`.

| File | What to edit |
| --- | --- |
| `profile.ts` | Name, role, headline, bio, location, email, phone, social links, CV, site address |
| `experience.ts` | Jobs, newest first, education and training |
| `services.ts` | What you offer, shown on the About page |
| `projects.ts` | Projects and what is on their pages. The first two are on the home page |
| `skills.ts` | Skill groups and notes |

**CV:** replace `public/trishana-rai-cv.pdf` with a newer file of the same name. The button uses `cvUrl` in `profile.ts`.

**Project screenshots:** put the image in `public/` and change the project's `cover` to
`{ kind: "image", src: "/clickbooks.png", alt: "Describe the screenshot" }`.

**Address:** `siteUrl` in `profile.ts` is `https://trishana-rai.vercel.app`. Change it if the site is published somewhere else.
Set `isPlaceholder` to `true` to ask search engines not to list the site.

## Colours and fonts

There are four themes: Lilac, Rose, Sage and Ocean. Visitors pick one with the Themes button in the header. Each
works in light (lamp on) and dark (lamp off), switched with the sun and moon button in the header. All their colours are at the top of `src/app/globals.css`, and the 3D room
and the games read them from there. To add a theme, copy one of the blocks and add its name in `src/lib/theme.ts`.
Fonts are set in `src/app/layout.tsx`.
Each page picks its wall colour and what stands on the desk with
`tone` and `scene`. Clicking the lamp on the home page switches the theme.
