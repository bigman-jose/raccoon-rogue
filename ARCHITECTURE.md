# Sloppy Sly — Architecture & Design Guide

*Sloppy Sly* is a browser-based 3D stealth action-platformer inspired by *Sly Cooper 2 & 3*, built with **vanilla Three.js (r128)**, procedural cel-shaded geometry, Web Audio procedural foley, and iPad-first multi-touch controls served by a lightweight static Express server (`server.js`).

## Non-Negotiable Rules for AI Agents
1. **Stay Vanilla Three.js (r128) + Native ES Modules:** Do NOT rewrite the game in React, Vue, Next.js, or wrap the Three.js loop in framework state. Keep static HTML/CSS/ES modules loading `window.THREE` (r128 APIs such as `T.sRGBEncoding`) directly.
2. **Primary Target = iPad at 60 FPS:**
   - **Static Batching:** `batchStaticWorld(G)` (`src/world/batch.js`) merges static world meshes by material/shadow flags after world build; register any animated or mutable meshes/materials in `dynSet` / `dynMats`.
   - **Spatial Hash Collisions:** Never loop over the full `solids` array per frame or per guard—use `G.querySolidsBox(minX, maxX, minZ, maxZ, out)` (16m grid in `src/systems/physics.js`).
   - **Zero-GC Hot Loops & Draw Call Discipline:** Pool/reuse scratch vectors and buffers (e.g. `trailPool`), keep ink outlines (`ol > 0`) on main silhouette parts only (`0` on trim/buttons/laces/tiny props), and preserve `#gfxBtn` (`low`/`high`) + software-WebGL fallback (`isSoftwareGl`).
3. **Dense Parkour Flow & Clean UI:** Keep rooftops, wires, spires, pendulum hooks, spin-bars, black launch ramps, and interiors tightly interconnected. **Never add intrusive mid-screen UI pop-ups**—use subtle toasts, diegetic world cues, the Sly oval meter, and PlayStation-style ghostly white outline HUD buttons.
4. **Preserve Tuned Feel, Controls & Persistence:**
   - Preserve PlayStation pad glyphs (`✕` Jump, `□` Cane Swing, `△` Paraglide / Ball-Roll / Stand-on-wire, `○` Interact / Hook / Zip, `LB` Uppercut, `RB` Hold for wire sprint & glide boost) alongside iPad multi-touch (`#joy`, `#pad`) and keyboard/mouse controls.
   - Preserve tuned mechanics: 45°+ upward pendulum swings on hooks and flat ziplines, wire boot-sliding & `△` lift-to-walk, ball-roll ramp launches & high-speed knockouts (one-shot standard / half-HP heavy), stealth-only one-shot uppercuts, 0.5s-delayed pneumatic cannons, tall thermal towers, and **Clue Bottle persistence** across resets.
5. **Never Drop Existing Content:** Preserve all districts, interiors, enemies, ThiefNet upgrades, gadgets, red laser systems, and all 6 Cooper Van Jobs.

## Shorthand Command
- **"keep polishing"** — Run a focused, high-craft refinement pass across character models, animations, physics/parkour arcs, hitboxes, map assets, foley audio, and bug fixes without breaking existing mechanics.

## Modular Codebase Layout

| File | Responsibility |
| :--- | :--- |
| `server.js` | Express static asset server on port 3000 (blocks internal/dotfile paths) |
| `index.html` + `styles.css` | HUD markup, Sly oval meter SVG, PlayStation `#pad` SVG glyphs, FPS badge, glass UI, iPad layout |
| `src/audio.js` | Procedural Web Audio `SFX` synthesizer + YouTube `BGM` controller |
| `src/materials.js` | `celGrad4`, `applyMoonRim`, `addInkOutline`, `buildLoft`, `toFaceted`, cached procedural textures |
| `src/core/state.js` | Central `P` player state, physics/combat constants, graphics toggle, `localStorage` persistence |
| `src/core/input.js` | iPad multi-touch `#pad` (`✕/□/△/○/LB/RB`), joystick, camera drag, keyboard (`KeyI` RB, etc.) |
| `src/world/city.js` | Rooftops, cobblestone streets (`STREET_Y = -9.6`), Smuggler Tunnels, dark/black launch ramps, sky-bridges, skyline, weather |
| `src/world/interiors.js` | Smashable Laser Vaults (red lasers), Grand Cooper Vault, Clockwork Archive, Palais d'Art Museum |
| `src/world/traversal.js` | Spires, dual-mode wires/ziplines, pipes, sky-line hooks, spin-bars, springs, delayed cannons, tall thermals, movers |
| `src/world/props.js` | Clue bottles (30), crates, safes, hiding barrels, searchlights (angled air cone + ground pool), pigeons, fireworks, landmarks |
| `src/world/batch.js` | `batchStaticWorld(G)` static geometry merger & dynamic-node exclusion registry (`dynSet`, `dynMats`) |
| `src/entities/sly.js` | Lofted Sly rig, Cooper cane, smooth blue-and-white nose-emblem paraglider, pooled tail/trail |
| `src/entities/enemies.js` | Weasel Gendarmes, Bulldog Brutes (ground vision spots), Crow Snipers, Inspector Carmelita Foxx (w/ Shock Pistol) + Blimp |
| `src/systems/physics.js` | 16m `solidGrid` spatial hash (`G.querySolidsBox`), collisions, ramp slopes, traversal state machine, ledge/wall-run |
| `src/systems/combat.js` | Cane 3-hit combos, stealth one-shot uppercut, ball-roll damage, parries, smoke/lure gadgets, pickpocketing |
| `src/systems/missions.js` | Cooper Van Job Board (6 jobs), ThiefNet shop, Binocucom scanner, HUD/compass, animated sparkles |
| `src/main.js` | Three.js renderer setup, software-GL detection, DAG module wiring, `respawn()`, and `frame()` + FPS counter |

## Key Gameplay & Visual Systems
- **World & Visuals:** 23+ Parisian rooftops, playable cobblestone streets, 3 Smuggler Tunnels, 3 smashable skylight Vaults, 3 walk-in grand interiors, dark/black ramps, clean sky-line hooks, and red lasers throughout vaults and exteriors.
- **Traversal:** Double-jump (Triple-Jump at 30/30 Clue Bottles), Cooper nose-emblem Paraglider (`RB` boost) + tall Thermal Updrafts, Blue-Sparkle Ninja Spires, Wires/Ziplines (walk with longer stride, slide, `△` lift onto wire, `RB` sprint, 45°+ flat-zipline swings), Vertical Pipes, Pendulum Hooks, 360° Flagpole Spin-Bars, Springs, 0.5s Pneumatic Cannons, Sky-Gondolas, and Hiding Barrels.
- **Stealth, Combat & Boss:** Sneak (+75% base speed), Cane combos, Stealth-only one-shot Uppercut (`LB`), Air Slam, Spin Attack, High-Speed Ball-Roll KO/half-HP Brute hit, Shock-Bolt Parry, Pickpocketing, Smoke Bomb, Lure Coin, Binocucom Tagging, ThiefNet Upgrades, Inspector Carmelita Foxx duel + Blimp air support, and 6 selectable Cooper Van Jobs.
