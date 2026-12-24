# Sandbox Engine · v0.2.1

An original mobile-first 2D side-view combat playground built with standard HTML, Canvas and JavaScript modules. No runtime dependencies, build service, or paid hosting required.

**Play:** https://trevorottenschot.github.io/sandbox-engine/

## Controls

| Action | Touch | Keyboard / mouse |
| --- | --- | --- |
| Move | Left stick | A/D or left/right |
| Jump | Jump button or push left stick up | Space / W / Up |
| Crouch | Hold left stick down | S / Down |
| Drop through a floating platform | Down + jump, or two downward stick pushes | S + Space / Down + Space |
| Sprint | Run toggle | Hold Shift |
| Roll | Roll | K |
| Aim and attack | Right stick aims and attacks while displaced; Hit button attacks forward or toward current aim | Mouse aim, click/hold, or J/F |
| Select weapon | Tap hotbar | 1/2/3 or E |
| Interact | Use | R |
| Reset / tune / spar | Top buttons | Top buttons |

Bots start idle so you can test movement safely. Turn on **Spar** when ready. Use near the training dummy restores its health; elsewhere it toggles sparring. The Run button is a toggle to free the second thumb for aiming. Settings pause the simulation and resume on Done. Reset preserves tuned values for this session; restore defaults resets tuning.

## Development

Serve the repository root over HTTP; ES modules are not intended to run from a local file preview.

```sh
npm run serve
# Open http://localhost:8000/
npm test
```

No npm installation is required for the game or simulation tests. Node 18+ and Python 3 are sufficient. Optional browser smoke test: install Playwright with its Chromium browser separately, start the server on port 8000, then run `node tests/browser-smoke.cjs` (set CHROMIUM_PATH if necessary).

## Architecture

- `index.html`, `game/ui/game.css`: shell, landscape controls, safe-area layout.
- `game/engine/main.js`: browser orchestration only; fixed 60 Hz simulation steps, rendering and camera.
- `game/engine/simulation.js`: pure game-state construction, reset and stepping; inputs are plain command objects.
- `game/data/config.js`: numeric settings and weapon definitions.
- `game/data/arena.js`: serializable terrain, spawn points and objects.
- `game/world/world.js`: world state and actor inventory.
- `game/characters/actor.js`, `movement.js`, `animation.js`: actor state, movement and independent local body poses.
- `game/physics/collision.js`: AABB collision, one-way platforms, swept segments.
- `game/combat/combat.js`: damage, weapon cooldowns, projectile and crate interactions.
- `game/ai/bot.js`: simple AI command generation using the same movement and attack simulation.
- `game/controls/input.js`: keyboard, mouse and multitouch intent sampling.
- `game/render/`: Canvas rendering only; character visuals separated from simulation.
- `game/ui/hud.js`: live tuning, weapon selection display and playground controls.

To adjust movement, edit defaults/tuning or use the panel. To add a weapon, add a data entry (the current hotbar exposes the three existing weapons). To alter the arena, edit its platform and spawn arrays; solid terrain collides on all sides, one-way platforms allow jumping through and dropping down. To replace the art, update the renderer and pose layers, not collision state.

## Deployment

The root index and all module imports use relative paths, so the existing GitHub Pages project path remains valid. Keep Pages publishing from main / root. No compilation required.

## Current limitations

The simulation is fixed-step but not network synchronized; multiplayer, controller support, inventory/crafting, resource gathering, full terrain destruction, and editors are later milestones. AI is simple local pursuit, not general pathfinding, and crates are breakable but not rigid bodies. Touch protections are designed for Safari, not guaranteed to suppress operating-system gestures outside the page. Test on physical iPhone Safari before declaring mobile controls final.

### Mobile rotation and input recovery

The game continuously matches Canvas backing dimensions to the actual rendered CSS box and visual viewport (including Safari's delayed rotation layout). Rotating, hiding the page or losing focus releases all held actions and joystick contacts. Native touch identifiers keep the two sticks independent on iPhone; pointer capture and window-level release listeners cover other devices.
