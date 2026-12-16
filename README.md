# Spill the water

[Play in your browser](https://vladasanadev.github.io/dont-spill/) · [Watch the one-minute gameplay video](https://github.com/vladasanadev/dont-spill/releases/tag/gameplay-v1)

Ten AI labs are racing to build a god. You’re the one carrying the water. Sprint down the boardwalk, dodge a towering AI titan, and check your receipt to see who got rich. The main game is **Parade Balloon**. **Coastal prototype** opens the more naturalistic industrial shoreline.

## Play locally

Open the public game to start on the beach. Your first delivery picks your lab. The other art styles and the coastal game are under **Esc → Game options**.

On a phone, the [frame timing test](https://vladasanadev.github.io/dont-spill/fps.html) shows FPS and the longest frame in each one-second interval while you play.

For a local copy, use Node.js 22.12+ and a browser with WebGL 2. This command installs missing dependencies on the first run and opens the game.

```sh
npm start
```

Your first load fits in your hands, about half a liter. Game tokens and gear are saved in this browser. You can set the name printed on your receipts in **Settings → Receipt name**.

1. Walk with the **arrow keys** or **W / A / S / D**. Hold **Shift** to run forward, sideways, or backward. Move the mouse or drag the scene to turn all the way around. You can also hold **comma / period** to turn and **Page Up / Page Down** to look up or down. Look down at the surf and **left-click** to scoop. On touch, use the left thumbstick to move, push it to its edge to sprint in any direction, and swipe with your right thumb to look.
2. Press **U** or tap **↶ Turn** for a 180° turn toward the labs after scooping. Take the short wooden boardwalk or follow the longer green windbreak. Gusts on the boardwalk increase spillage. The sheltered path reduces leakage. Near any lab funnel, **left-click** or tap **Pour**. That lab credits your game tokens immediately. Sprinting increases spills.
3. Press **B** or tap **Shop** and buy **Gardening Gloves → Red Party Cup → Beach Pail (5 L) → Bucket (10 L)**. Each purchase equips the larger vessel. Watch the lab race with **L**, toggle voice cameos with **V**, and use **Esc** for settings or the return link.

The compact HUD shows water and game tokens. Press **L** for the race, **H** for controls, or enable **Detailed HUD** in Settings. On touch, drag the right side to look in any direction and use the left thumb to move. A tap or keypress enables audio. Turn a phone sideways for a wider field of view. The four alternate art styles run the same race and keep separate local saves. **Try multiplayer** uses the hosted world service configured in the export and can fall back to local simulation. Solo runs in the browser and needs no API key or game server.

The coastal prototype uses the same keyboard movement and camera controls. Select **Enter your shift**, hold **E** at ocean access to fill the 10-liter bucket, then hold **E** at the cooling intake to empty it.

## Delivery receipts

After a delivery, press **I**, tap **Receipt** on touch, or choose **Last receipt** in Settings. The card shows the route you actually walked, active carry time, liters scooped and delivered, percentage kept, and the exact token payout. First finishes and personal bests are tracked locally for each route and vessel. The satirical shareholder windfall uses a fictional $1,000 per game token.

**Save PNG** exports a square image. **Post on X** opens a draft with your score and a public play link. Attach the saved PNG in the composer. On devices with file sharing, **Share image…** can send the PNG directly to an installed app. The latest receipt survives a reload in the same browser and art style.

The boardwalk has wooden footfalls and audible gusts. Carrying water adds a slosh, and each delivery plays a short payout chime. Master and sound-effect volume in **Esc → Settings** control these cues.

During a titan attack the sky darkens, giant figures loom over the labs, and moving horns, footsteps and impacts play through the sound-effects mixer. You keep control of the camera.

The beach, boardwalk and sheltered path have different musical phrases. The **Music** slider controls them. Two hidden encounters reward players who pause and look closely at the sky and the sheltered path.

## How the game is put together

| Part | What it does |
| --- | --- |
| Three.js and WebGL 2 | Draw the first-person hands, shoreline, funnels and titans. Each art style supplies its own lighting, materials and interface theme. The coastal prototype also uses Three.js and has its own editable scene in `src/CoastalGame.js`. |
| GLB models, Meshopt and Basis/KTX2 | GLB files hold 3D geometry, rigs and materials. The loader decodes compressed geometry and textures in the browser. The balloon art includes lower-detail model variants. |
| Browser audio, HTML and CSS | Web Audio mixes recorded splashes and footsteps with procedural sounds and music. The HUD, shop and subtitles are HTML. The 101 voice clips have speaker, context and source fields in `public/beach/voices/manifest.json`. Sound-effect credits ship in `public/beach/sfx/CREDITS.md`. |
| JavaScript simulation and browser storage | The simulation runs the lab race, prices, upgrades and world events locally in solo mode. Browser localStorage keeps tokens, purchases and tutorial progress for each art style. The optional online client uses WebSocket. |
| Vite | Builds both games and packages the beach models with lossless compression for static hosting. The compiled beach game loads only when a player opens it. |

`index.html` is the direct beach entry. `launcher.html` and `src/launcher.css` provide the optional game selector. `public/beach/` contains the imported playable client and its assets. The original beach scene source, authoring files and multiplayer server source were absent from the export. Use the original source project for substantial gameplay changes. `data/ceos.json` remains the earlier research collection. The imported game uses its own voice manifest and event data.

To import another compatible export, run the following from the repository root. The script copies the art, audio and compiled client, adjusts site-relative resource paths and connects the in-game menus to the launcher. It checks the expected integration points before modifying the site.

```sh
node scripts/import-beach.mjs /path/to/build
```

## Build and deploy

```sh
npm run build
npm run preview
```

Publish the contents of `dist/`. The same output works at a domain root or a project path such as `/dont-spill/`. On Netlify, set the build command to `npm run build` and publish directory to `dist`. The existing `npm run deploy` script builds and invokes Vercel's production deployment using your Vercel account.

The public playtest uses GitHub Pages. To publish an update, run `npm run deploy:pages` with Git push access to `origin`. This builds and pushes the static game to `gh-pages`. Pages serves the root of that branch. [Public playtest](https://vladasanadev.github.io/dont-spill/)
