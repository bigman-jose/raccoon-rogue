# Raccoon Rogue — Architecture & Design Guide

*Raccoon Rogue* is a browser-based 3D stealth action-platformer inspired by *Sly Cooper 2 & 3*, built with **vanilla Three.js (r128)**, procedural cel-shaded geometry, Web Audio procedural foley, and iPad-first multi-touch controls.

## Non-Negotiable Rules for AI Agents
1. **Stay Vanilla Three.js + Native ES Modules:** Do NOT rewrite the game in React, Vue, Next.js, or wrap the Three.js loop in framework state. Keep it static HTML/CSS/ES modules so it runs directly in AI Studio Preview, GitHub Pages, and iPad Safari with zero bundler friction.
2. **Primary Target = iPad at 60 FPS:** Preserve simultaneous multi-touch controls (`#joy`, `#pad`, camera look-around), zero-GC hot loops, batched GPU sparkles (`THREE.Points`), and the live Low/High Graphics toggle (`#gfxBtn`). Maintain desktop keyboard/mouse support.
3. **Dense Parkour Flow & Clean UI:** Keep rooftops, wires, spires, pendulum hooks, spin-bars, launch ramps, and interiors tightly interconnected so players can chain movements effortlessly. **Never add intrusive mid-screen UI pop-ups**—use subtle toasts, diegetic world cues, and the Sly oval HUD meter.
4. **Preserve Tuned Feel & Audio:** Keep tuned physics arcs (including 45-degree upward pendulum hook releases, rail boot-sliding, ball-roll ramp launches, cane combo timing, hitstop, and foley SFX like glass bottle shatters, crate timber snaps, safe metallic clinks, and guard knockouts).
5. **Never Truncate or Drop Existing Features:** When refactoring or adding features, preserve all existing districts, interiors, enemies, ThiefNet upgrades, gadgets, and all 6 Cooper Van Jobs.

## Shorthand Command
- **"keep polishing"** — Run a focused, high-craft refinement pass across character models, animations, physics/parkour arcs, hitboxes, map assets, foley audio, and bug fixes without breaking existing mechanics.

## Current Codebase & Target Modular Layout
Currently the entire game lives in a single ~13,000-line `index.html`. The first architectural milestone in Google AI Studio is splitting it into clean ES modules (`<script type="module" src="./src/main.js">`):

| File | Responsibility |
| :--- | :--- |
| `index.html` + `styles.css` | HUD markup, Sly oval meter SVG, glass UI styling, iPad touch layout |
| `src/audio.js` | Procedural Web Audio `SFX` synthesizer + YouTube `BGM` controller |
| `src/materials.js` | `celGrad4`, `applyMoonRim`, `addInkOutline`, cached procedural canvas textures (`slate`, `facade`, `sparkleTex`, paintings) |
| `src/core/state.js` | Central `P` player state, physics constants, `localStorage` save/load |
| `src/core/input.js` | iPad multi-touch `#pad`, joystick, camera drag, keyboard/mouse |
| `src/world/city.js` | Rooftops, streets, Smuggler Tunnels, launch ramps, sky-bridges, skyline, weather |
| `src/world/interiors.js` | Smashable Laser Vaults, Grand Cooper Vault, Clockwork Archive, Palais d'Art |
| `src/world/traversal.js` | Spires, wires/ziplines, pipes, lamp hooks, spin-bars, springs, cannons, boost rings, movers |
| `src/world/props.js` | Clue bottles (30), crates, safes, hiding barrels, searchlights/relays, pigeons, fireworks, landmarks |
| `src/entities/sly.js` | Lofted Sly rig, Cooper cane, paraglider, live-deformed tail, combat smear/ribbon |
| `src/entities/enemies.js` | Weasel Gendarmes, Bulldog Brutes, Crow Snipers, Inspector Foxx + Blimp air support |
| `src/systems/physics.js` | Collision, ramp slopes, rotating gears/gondolas, traversal state machine, ledge/wall-run |
| `src/systems/combat.js` | Cane combos, air/uppercut/spin attacks, parries, gadgets (smoke/lure), pickpocketing, takedowns |
| `src/systems/missions.js` | Cooper Van Job Board (6 jobs), ThiefNet shop, Binocucom scanner, HUD/compass |
| `src/main.js` | Three.js scene setup, module wiring, `respawn()`, and `frame()` loop |

## Key Gameplay Features to Preserve
- **World:** 23+ Parisian rooftops, playable cobblestone streets (`STREET_Y = -9.6`), 3 underground Smuggler Tunnels, 3 smashable skylight Laser Vaults, plus 3 grand walk-in interiors (*Grand Cooper Vault*, *Grand Clockwork Archive*, *Palais d'Art Museum*).
- **Traversal:** Double-jump (Triple-Jump unlocked at 30/30 Clue Bottles), Paraglider + Thermal Updrafts, Blue-Sparkle Ninja Spires, Dual-Mode Tightropes/Ziplines (walk or boot-slide), Vertical Pipes, Streetlamp Pendulum Grapple-Swings, 360° Flagpole Spin-Bars, Ball-Roll Launch Ramps, Bistro Spring Canopies, Pneumatic Launch Cannons, Boost Rings, Sky-Gondolas, and Hiding Barrels.
- **Stealth & Combat:** Cane 3-hit combo, Uppercut launcher, Air Slam, Spin Attack, Shock-Bolt Parry, Pickpocketing, Silent Dive Takedowns, Smoke Bomb, Lure Coin, Binocucom Scope with Target Tagging, and ThiefNet Upgrades.
- **Boss & Jobs:** Inspector Foxx (2-phase rooftop rival + Interpol Blimp Air Support) and 6 selectable Cooper Van Jobs.
