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
and controls. Who Was the Killer? has five cases. Each one, with its guests, clues and story, is a file in `stories`,
in the game's folder, and `cases.ts` puts them in order.

## Change your details

Run `pnpm dev` and open http://localhost:3005/admin. There you can change your profile, CV, projects, jobs, education,
training, services and skills. Commit and push afterwards to put the changes online.

The password is `ADMIN_PASSWORD` in the file `.env.local`, which git ignores. Put the line `ADMIN_PASSWORD=your-password`
there on a new computer, or change it to have a new password. You stay logged in for 12 hours.

Only your own computer can open the page, because `pnpm dev` only listens to it (`-H localhost` in `package.json`). The
page is not part of the published site, because its file name ends in `.dev.tsx` (see `next.config.ts`).

| Place | What is in it |
| --- | --- |
| `src/content/data` | Your details, one file for each part of the admin page. You can edit them by hand too |
| `src/admin/fields.ts` | What the admin page can change. A new field goes here and in `src/content/types.ts` |
| `src/admin/check.ts` | What counts as a mistake, such as a link without https:// |
| `public/pictures` | Project pictures that you added |

The window on the home page looks out on Kathmandu; it is drawn in `src/three/room.ts`.

**Address:** the profile says `https://trishana-rai.vercel.app`. Change it there if the site is published somewhere else.

## Colours and fonts

There are four themes: Lilac, Rose, Sage and Ocean. Visitors pick one with the Themes button in the header. Each
works in light (lamp on) and dark (lamp off), switched with the sun and moon button in the header. All their colours are at the top of `src/app/globals.css`, and the 3D room
and the games read them from there. To add a theme, copy one of the blocks and add its name in `src/lib/theme.ts`.
Fonts are set in `src/app/layout.tsx`.
Each page picks its wall colour and what stands on the desk with
`tone` and `scene`. Clicking the lamp on the home page switches the theme.
