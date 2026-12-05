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

## Recent updates — Build 36.3

- Mobile fullscreen/landscape entry where supported, opening fan-project disclaimer, main menu credits and settings access.
- Menu-only click sound and confirmed item pickup sound, using the supplied audio without re-encoding.
- Maximum 10 concurrent online rooms, two players per room; capacity and service quota notices, reconnect handling and expired-room cleanup.
- Optional solo bot friend (beta); expanded credits and rights information.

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

## Full credits and rights information

### About this project

The Nun Multiplayer is an unofficial, non-commercial fan project inspired by The Nun / Evil Nun. It adapts the original school and selected game assets for a custom browser-based implementation, with solo play and two-player cooperative multiplayer. It is free to play. It is not an official release, sequel or multiplayer edition from Keplerians.

### Original game and creative foundation

Keplerians and the original development team are credited for The Nun / Evil Nun, its original concept, characters, school environment, visual identity, gameplay, animations, music and sound design. These contributions are distinct from the fangame's own programming. Individual original production credits have not been fully established; no names have been invented.

### Fangame development

Brother Alex — project creator and director: creative direction, feature requests, asset selection, interface feedback, gameplay testing and bug reports. ChatGPT (OpenAI) — AI-assisted programming, browser implementation, multiplayer logic, debugging and documentation. This acknowledgement is not a sponsorship, partnership or endorsement by OpenAI.

### Third-party model contributors

The Nun | Nun — wub; Ancient key — purpura98; evil nun 2 key — dallas.wilkerson; evil_nun_1_map is8 — yaroslavchernogalow12. These four attributions use supplied CC BY 4.0 information. Models may have been adapted for browser rendering. The source licences and any underlying rights in characters and original game content have not all been independently verified.


### Build 38 story model contributors

- **[Ice-scream-rod-sullivan](https://skfb.ly/oXwEZ)** — nitasarkar360; [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Supplied file: `rod.glb`. Intended use: Rod / Ice Cream Man; rigged, 23 animation clips.
- **[Evil Nun 2 \| Sister Enda](https://skfb.ly/ouXqw)** — Vince Louis; [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Supplied file: `enda.glb`. Intended use: Sister Enda; rigged, 24 animation clips; intended for four of eight sisters.
- **[Evil Nun \| Sister Philippa](https://skfb.ly/pANTn)** — Kai; [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Supplied file: `phillipa.glb`. Intended use: Sister Philippa; rigged, 12 animation clips; intended for four of eight sisters.
- **[Baby (Fully Rigged)](https://skfb.ly/oGoqo)** — omermedia; [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Supplied file: `baby_fully_rigged.glb`. Intended use: Baby; rigged, no authored animation clips.
- **[Evil Nun 2 \| Sister Madeline](https://skfb.ly/opNWz)** — Vince Louis; [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Supplied file: `young_evilnun.glb`. Intended use: Young Madeline; rigged, 21 animation clips.

These credits describe supplied Build 38 story assets, now bundled as verified Base64 text files in the game. Licence information was supplied by the project director: CC BY 4.0 permits commercial and non-commercial reuse subject to its conditions, including attribution, licence link and indicating modifications. The source listings and underlying character rights have not been independently verified; no endorsement is implied. No changes to these source models are claimed yet.

### Audio, artwork and typography

Original game recordings, music, sound effects, character models, textures, animations, interface references and fonts remain subject to their respective rights. Menu click and item pickup recordings were supplied to the project; their source licences have not been independently verified. Where an individual asset creator is unknown, we acknowledge that gap rather than assign a false credit.

### Technology and community

Custom browser-based 3D client using JavaScript, HTML and CSS; Cloudflare Workers and Durable Objects for online rooms; GitHub for source management. Thank you to everyone who has tested the game, reported bugs or offered feedback. These service acknowledgements do not imply endorsement.

### To the Keplerians Team

If you are reading this, thank you for creating the game that inspired this project. The original game and its atmosphere are the reason this fangame exists. Our intention is to celebrate your work and explore cooperative gameplay, not to claim your creations as our own or to impersonate your studio. We encourage players to support your official games. We want to be transparent about the use of original assets and respectful of your rights. If you have questions, corrections, concerns or licensing requirements, we welcome communication through the project repository or Brother Alex channel. We will consider your concerns in good faith and take appropriate action, including removing or replacing material if necessary. We do not claim that you have approved or endorsed this project. Thank you for your time and for inspiring this work.

### Rights and licensing

Original and third-party intellectual property remains with its respective rights holders. No affiliation, sponsorship or endorsement by Keplerians is claimed. Attribution, free access and good intentions do not themselves grant permission to use or redistribute protected assets. Permission for all original assets, audio and fonts has not been verified. No blanket licence is asserted for the repository or its bundled assets. This notice does not override applicable law.

Model sources: [evil nun 2 key](https://skfb.ly/oFCxK), [evil_nun_1_map is8](https://skfb.ly/oXq6C), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Contact: [project repository](https://github.com/raishantikb-lang/The-Nun-Multiplayer) or [Brother Alex channel](https://www.youtube.com/@brother-alex).

### Project Support & Rights Holder Contact

For bug reports, technical support, feedback, attribution corrections and intellectual property concerns, contact the project maintainer. Please do not send passwords, private account details or other sensitive information. This is a fangame support address, not official Keplerians support.

Email: [testrai032@gmail.com](mailto:testrai032@gmail.com)

### Build 38 development revision 2 (not a finished release)

Experimental solo and two-player Nun roles, walk/run and third-person controls, tag-based round progression, and an explicitly labeled View Story storyboard preview. The supplied 3D models are credited above but not yet distributed with the game. Live gameplay tests remain outstanding.

### Build 38 cinematic development (revision 4)

The View Story renderer loads the five supplied GLB models from `public/story-assets.zip`, validates their original sizes and SHA-256 checksums and uses their authored rigs/animations in the school. Source models are unmodified; display scale, placement and animation playback are adapted. If the archive is not installed, users can select the original archive locally for testing. The story renderer uses Three.js 0.160.1 (MIT licence), loaded on demand from jsDelivr. The archive is not yet committed; this branch is a development candidate, not a tested production release.

Build 38 revision 5 also accepts the five original GLBs uploaded separately into `public/`, without renaming. The ZIP is optional. Each asset is verified against its original size and SHA-256 before playback.

Revision 6 accepts Base64 text representations `rod.txt`, `enda.txt`, `phillipa.txt`, `baby_fully_rigged.txt`, and `young_evilnun.txt` in `public/` as a lossless alternative to GLB uploads. Do not merely rename a GLB file to .txt; use the encoded files. Original model attribution remains unchanged.

### Build 38 revision 7 — public test candidate

All five text models were uploaded into `public/` and their Git blob hashes match the original lossless text archive. The original decoded GLB hashes also match the cinematic manifest. Previous development notes above are historical. The new modes, story assets and story renderer are now included in this candidate. JavaScript syntax and simulated role authorization have been checked; actual Android/WebGL rendering, autonomous bot puzzle completion and two-phone gameplay still require playtesting. The story is a non-graphic fan interpretation and the ending is a prayer scene.
