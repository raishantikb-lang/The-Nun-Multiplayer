# The Nun Multiplayer

An independent browser-based two-player school-horror prototype. It uses original prototype geometry and code; it does not contain extracted assets or code from the commercial game.

## Included in this prototype
- Public room browser and public room creation.
- Private rooms with six-character uppercase A–Z / 0–9 codes.
- Server-side WebSocket room capacity check (maximum two connected players).
- Top-down school map, roaming Nun pursuit AI, key and exit objectives.
- Keyboard and mobile touch movement.
- Player position and basic objective events synchronized through WebSockets.
- Host-only manual Start Game button, including solo starts.
- Automatic game start when the second player joins.
- Basic tile collision checks for the player and Nun.

## Deploy on Cloudflare Workers
This project uses a Cloudflare Worker, Durable Object, and static assets.

1. In a computer terminal, install Wrangler: `npm install -g wrangler`.
2. In the repository folder, run `wrangler login`.
3. Run `wrangler deploy`.
4. Open the Worker URL on two devices or browser tabs to test joining the same room.

The static client is in `public/index.html`. The Durable Object migration is declared in `wrangler.toml`.

## Controls
- Desktop: WASD or arrow keys to move; E to interact.
- Mobile: on-screen directional pad and Interact button.

## Status and limitations
This is an early 2D playable prototype, not a finished 3D remake. The Nun uses simple pursuit movement, and the map is a compact test layout. Sound, animation, advanced pathfinding, robust reconnection, and production anti-cheat are not included yet. The game is not online until the Worker is deployed.
