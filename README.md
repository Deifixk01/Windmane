# Windmane

A 3D open-world horse taming and riding game that runs in the browser. No build step and no libraries: open `index.html` from any web server and it plays.

## Put it on GitHub Pages

1. Upload everything in this folder to the top of your repository, keeping the folders as they are.
2. In the repository, open **Settings > Pages**, choose **Deploy from a branch**, pick your main branch and `/ (root)`, and save.
3. Open the address it gives you. On a phone, use **Share > Add to Home Screen** to play full screen.

The save lives in the browser on each device, not in these files. Replacing the files keeps it. Deleting the Home Screen icon can delete it, so make a backup in the game first: **Settings > Save a backup file**. **Load a backup**, on the title screen and in Settings, brings it back on any device.

## Updating

Upload the new files over the old ones, keeping the folders, and include any files that are new. The game picks them up the next time it is opened, from a Home Screen icon too. If an update arrives in pieces or a file was left out, the game goes back to the last version that worked and names the missing file under the title.

## Where things are

| Path | What it holds |
| --- | --- |
| `index.html` | The page: title screen, buttons, menus |
| `css/` | Styles: `base`, `title`, `hud`, `photo`, `plan`, `menu` |
| `js/core/engine.js` | Maths, WebGL helpers, mesh building |
| `js/core/render.js` | Drawing: sky, ground, grass, plants, creatures, water, shadows |
| `js/world/world.js` | The island: regions, hills, rivers, roads, what grows where |
| `js/world/flora.js` | Trees, shrubs, reeds and rocks, and the painted sheet of leaves |
| `js/world/bridges.js` | The five bridges and their rails |
| `js/world/models.js` | People, tools, buildings, small props |
| `js/world/yard.js` | Fences, gates, paths, lanterns, flower beds and jumps: what they cost, how they look, what they do |
| `js/world/port.js` | Ternhaven: the ground it stands on, houses, boats, lighthouse and gulls |
| `js/animals/horse.js` | Horse bodies, gaits and tack |
| `js/animals/wild.js` | Rabbits, foxes, ducks, butterflies and the rest |
| `js/sound/audio.js` | The sound engine, effects and music |
| `js/sound/foley.js` | Hoofbeats, the herd and the brush |
| `js/game/data.js` | Breeds, coats, saddles, blankets, quests, prices |
| `js/game/game.js` | Movement, taming, riding, farming, saving, the main loop |
| `js/game/quests.js` | Who you can talk to, how quests and work orders run, what the marker points at |
| `js/game/trove.js` | Horseshoes, herd bells, windfeathers, bottles, and the hints for the legendary horses |
| `js/game/folk.js` | Riders, walkers, pedlars and campers on the roads, and what they say |
| `js/game/life.js` | Weather, seasons, horse moods, care, lasso, wagon |
| `js/game/timber.js` | Felling trees, breaking boulders, and everything growing back |
| `js/ui/album.js` | Photo mode, album and herd book |
| `js/ui/plan.js` | The screen where you lay out your land |
| `js/ui/keep.js` | Save backups: writing, reading and checking them |
| `js/ui/ui.js` | Buttons, menus, touch and keyboard, starting the game |
| `js/app.js` | Offline play and safe storage |
| `sw.js` | Keeps a copy of the game for playing offline |
| `manifest.webmanifest`, `icons/` | Name, colours and icons for the Home Screen |

The scripts share one global scope and load in the order listed in `index.html`, so keep that order, and give every top-level name to one file only. If you add a file, add it to `FILES` in `sw.js` too.

## Easy things to change

- Horse breeds, coats and prices: `js/game/data.js`
- Which animals live where: `HOMES` in `js/animals/wild.js`
- What grows in each region: `scatter()` in `js/world/world.js`
- What each fence, gate, path, lantern, flower bed and jump costs: `PIECE` in `js/world/yard.js`
- How much wood is in a tree and stone in a boulder: `woodOf` and `stoneOf` in `js/game/timber.js`
- The quests, what they ask and what they pay: `QUESTS` in `js/game/data.js`
- Where, when and how to find each legendary horse: `TRAIL` in `js/game/trove.js`, and `LEGEND_SPOTS` in `js/world/world.js`
- Who is on the roads and how often: `FOLKKIND` in `js/game/folk.js` (`w` is how common, `folkMax` how many at once)
- What travellers talk about: `NEWS` and `hello` in `js/game/folk.js`
- Race courses, and the times to beat: `COURSES` in `js/world/world.js`
- How quickly a ridden horse gets dirty: `DIRT` (dry), `MUD` and `PACK` (hooves) in `js/game/life.js`; smaller numbers keep it clean for longer
- How far away you must be before things grow back: `REGROW` in `js/game/timber.js` (metres)
- How loud the horses' steps are: `HOOFVOL` at the top of `js/sound/foley.js` (1 is full, 0.5 is half)
- How each surface sounds under a hoof: `GROUNDS` in `js/sound/foley.js`

## Controls

Touch: left thumb moves, right thumb looks around, buttons do the rest.
Keyboard: WASD or arrows to move, drag to look, E to act, Space to jump, Shift to sprint or spur, C to sneak or dismount, F to feed, Q to whistle, T for tricks, P for photos, B to lay out your land, M for the map, Tab for your horses. While laying out: click to place, R to turn, X to edit a piece you have placed (then R turns it and a click takes it up), Z to undo, Esc when done.
