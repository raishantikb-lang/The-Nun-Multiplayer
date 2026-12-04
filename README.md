# The Nun Multiplayer

A playable first-person 3D school-horror fan project for web browsers. Explore the school alone or cooperate with a second player online to solve interconnected puzzles and escape within five days. The game adapts the original school's layout and assets for a custom browser-based engine rather than running the original Unity APK.

**[Play the game](https://the-nun-multiplayer.raishantikb.workers.dev/)** · [Credits](https://the-nun-multiplayer.raishantikb.workers.dev/credits.html)

## Features

- First-person 3D school environment, textured models, animated characters, collision, stairs and crouching.
- Solo offline play and online two-player cooperation, public rooms, private room codes, synchronized objectives, player movement and world interactions.
- Five difficulty modes: Easy, Normal, Hard, Extreme and Ghost.
- Nun patrols, randomized idle animations, front-facing vision, pursuit, sound investigation, obstacle-aware navigation and proximity heartbeat (disabled in Ghost).
- Four randomized idle speech recordings at their original audio quality, original humming, silent intervals and a dedicated 30-second final prayer. A separate LookAround animation plays when investigating a sound or reaching a lost player's last seen position.
- Interactive doors, lockers, drawers, trapdoors, hiding places, movable objects, item pickup and dropping, electrical and skeleton puzzles, Safe Key and Master Key objectives.
- Witnessed hiding can result in the Nun investigating the hiding place. Easy mode prevents the Nun from crawling; Ghost mode disables player detection and pursuit while retaining sound investigations.
- Five-day progression, escape and game-over screens, mobile landscape controls and keyboard movement.
- Reconnection attempts, optimized frame-budgeted pathfinding and reduced animation allocation overhead.

- Host-controlled game start automatically enters both connected players when their school assets finish loading. Browsers may require a tap to grant fullscreen.
- In two-player rooms a captured player crawls without being detected. Their teammate has four minutes to revive them at close range; expiration or both players being captured advances the shared day. Solo capture still advances the day immediately.
- The third bathroom-area room is locked; its low vent opens using the crowbar. Refined doorway opening and nearby side vision; head tracking and hammer-grip adjustment.
- Skin-weighted, bent-limb crouch and crawl animations are generated from the existing player model at load time, without an extra asset upload.

- Chase music and detection cues play only for the pursued player. Three humming recordings and four idle speech clips rotate with silent intervals. Detection and noise investigations have occasional alternate speech cues; the electric lever plays before the temporary power-restored sound, and the impact cue is delayed by one second after capture.
- The original-quality event audio update is loaded from `public/nun-audio-events.zip` without extraction.

- Pause screen includes Resume and Menu; returning to the main menu leaves the current session after confirmation.
- Nun navigation uses collision-checked movement segments, failed-route memory, backtracking, progress monitoring and alternative patrol targets. Multiplayer clients synchronize whether she is stationary while replanning.

- Day introductions use a real-time deadline, and prior-day captures and Nun poses cannot interrupt the next day. Day five is titled The Last Day; failing the fifth day ends the shared game.
- Game over uses a six-second silent cinematic at the existing prayer marker, with an inverted camera effect and a fade to the black Game Over screen and Back to menu button.
- Navigation retains usable routes, limits reversals, smooths turning and acceleration, and uses stricter crawl clearance checks.

- Build 15 moves the Nun's initial spawn upstairs into the kitchen, restricts crawling to low-clearance vent areas, and reduces pathfinding hesitation. Entering the detected kitchen floor opening triggers a brief first-person fade and advances the shared day (or ends the last day). The menu checks the deployed server build number.

- Build 16 uses the original level3 Ritual Room markers for the ending and fire audio, separate from the Skeleton Room puzzle. The upstairs hole uses the original collider footprint and the Nun cannot traverse it. The Nun begins with a collision-checked kitchen patrol.

## Controls

- Desktop: WASD or arrow keys to move; drag to look; E to interact, Q to drop, C to crouch.
- Mobile: joystick to move, swipe to look, Hand to interact, Drop and Crouch buttons.
- Use Hide near a supported hiding place, Exit to leave it, and Revive when close to a downed teammate. Downed players may crawl but cannot stand or interact until revived.

## Status and limitations

The project is a playable 3D browser adaptation, no longer a 2D prototype. Solo escape and two-player online play have been reported working in gameplay tests. The original-school environment, puzzles, sound effects, character animations and difficulty modes are implemented. The project is actively being refined.

- Performance depends on browser, device and network conditions. Temporary frame stalls may still occur on some phones despite recent optimizations.
- AI navigation, furniture hiding camera angles, head tracking and audio timing may still need refinement in live gameplay.
- Multiplayer uses a host-driven Nun AI and server-managed room and puzzle state; it is not a production-grade anti-cheat system. Reconnection is best-effort.
- The latest audio and gameplay changes have passed code-level checks, but not all combinations of devices, modes and multiplayer scenarios have been fully tested.
- This is an unofficial fan project, not an official release or endorsement by the original developers. Original and third-party assets remain subject to their respective rights and licenses. See the credits; redistribution permissions for all original assets have not been independently verified.

## Deployment

The live project uses Cloudflare Workers, a Durable Object and static assets.

1. Install Wrangler: `npm install -g wrangler`.
2. Run `wrangler login`.
3. Run `wrangler deploy` from the repository folder.
4. Open the Worker URL to play or test multiplayer.

The launcher is `public/index.html`, the 3D client is `public/school.html`, and the multiplayer adapter is `public/multiplayer-adapter.js`. The Worker configuration is in `wrangler.toml`. Keep the school and supplemental asset packs in the public directory; the original-quality recordings and inspection animation can be loaded directly from `nun-inspection-update.zip` (previous packs remain fallbacks). The new crawling animations are generated locally from the existing player model; no additional animation archive is required.
