# Spill the water

A first-person browser delivery adventure about the physical cost of the AI boom. Carry ocean water to a coastal data center. The machines get smarter; you get another trip.

## Run

Requires Node.js 22.12+ and a browser with WebGL 2.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite and select **Enter your shift**. WASD moves; click the scene to capture the mouse for looking around. Arrow keys also turn/look. Escape releases mouse capture and pauses; Continue resumes. Touch controls move and interact; dragging the scene looks around.

You start at ocean access. Hold **E** to fill your 10-liter bucket. Follow the coastal path to the facility, approach the cooling intake, then hold **E** to pour. A fuller bucket slows you down. The water surface and carried bucket move as you walk. New Shift resets the run.

## Visual implementation

Three.js + Vite, with a first-person camera, a visible metal bucket and arm, procedural terrain textures, reflective animated water, atmospheric sky and haze, environment lighting, soft shadows, coastal rocks and forest, and an industrial cooling facility. Assets are generated in code; there are no external model or texture downloads. Google Fonts is optional and has local font fallbacks. This is a polished procedural 3D prototype, not a photoreal asset production.

The gameplay remains the delivery MVP. CEO interruptions, thirst/game over, evolving AI, high scores, and physical water loss remain future work. No stretch features are included.

## Build / deploy

```sh
npm run build
npm run preview
```

The static output is `dist/`. Netlify: build `npm run build`, publish `dist`. Vercel: `npm run deploy` builds and invokes its production deploy CLI (requires your Vercel account). Relative asset paths support hosting under a GitHub Pages subdirectory too. No backend or API key is required to play.

## Quote research

`data/ceos.json` contains nine short sourced CEO excerpts with context and source links. Proposed game effects are explicitly fictional and are not implemented yet. Unverified sample quotes were omitted.

## Local coding credentials

## Run Codex locally

From this project directory:

```sh
./scripts/codex-local
```

The launcher uses the installed Codex CLI and this project's
`.local/codex-nextrouter/` directory for configuration and authentication.
The OpenDev event API key is stored in `.local/codex-nextrouter/auth.json`,
which is excluded from Git and readable only by your macOS user.
Codex connects to `https://api.openai-next.com/v1` using `gpt-6.2-sol`.
Your existing desktop Codex configuration is preserved. The earlier OpenAI
configuration remains in `.local/codex/`.

Check the installation and saved sign-in without making a model request:

```sh
./scripts/codex-local --version
./scripts/codex-local login status
```

Model requests use the NextRouter event key and its allocated credits.

## NextRouter event credits

The [Vibe Jam event](https://credits.next-router.org/events/event-jqzjk7)
granted $200 in event credits. The `vibejam` key has a $100 usage limit;
the other $100 remains unallocated. Allocation reserves a spending limit;
usage is deducted as model requests complete.

The event page shows an expiration of **December 16, 2026 at 20:30**
(Asia/Shanghai). Check the event page for any extension or balance changes.
These credits are separate from OpenAI API billing.

See the [NextRouter guide](https://credits.next-router.org/guide/cli/codex)
and [credit FAQ](https://credits.next-router.org/guide/faq).
