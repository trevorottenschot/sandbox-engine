# Sandbox Engine · v0.3.6

An original mobile-first 2D side-view combat playground built with standard HTML, Canvas and JavaScript modules. No runtime dependencies, build service, or paid hosting required.

**Play:** https://trevorottenschot.github.io/sandbox-engine/

## Controls

| Action | Touch | Keyboard / mouse |
| --- | --- | --- |
| Move | Left stick | A/D or left/right |
| Jump | Jump button or push left stick up | Space / W / Up |
| Crouch / guard | Hold left stick down | S / Down |
| Drop through a floating platform | Down + jump, or two downward stick pushes | S + Space / Down + Space |
| Dive / roll | DIVE while moving; ROLL when crouching; upright idle does nothing | K or L (same context) |
| Sword | Aim and thrust with right stick | Mouse aim, click/hold or J/F |
| Gun | Hold right stick toward target, release to fire one shot | Hold click to aim, release to fire; J/F also works |
| Select weapon | Tap hotbar | 1/2 or E |
| Interact / equip pickup | Quick tap center of right stick | R |
| Reset / tune / spar / spawn | Top buttons | Top buttons |

Bots start idle so you can test movement safely. Turn on **Spar** when ready. A quick center tap equips a nearby weapon pickup or restores a nearby training dummy (same as R). With nothing nearby it does nothing. Only the Spar button toggles sparring, and only the Spawn button opens the spawn menu. Aiming a gun caps movement at 25% of normal speed by default; Tune can adjust it. Sprint is disabled. Canceling a touch, switching weapons, opening a panel, rotating or losing focus cancels aim without a shot. Settings pause the simulation and resume on Done. Reset preserves tuned values for this session; restore defaults resets tuning.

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
- `game/combat/tackle.js`: dive contact, carried-actor attachment, terrain-aware landing and takedown recovery.
- `game/ai/bot.js`: simple AI command generation using the same movement and attack simulation.
- `game/controls/input.js`: keyboard, mouse and multitouch intent sampling.
- `game/render/`: Canvas rendering only; character visuals separated from simulation.
- `game/ui/hud.js`: live tuning, weapon selection display and playground controls.

To adjust movement, edit defaults/tuning or use the panel. To add a weapon, add a data entry (the current hotbar exposes the two existing weapons). To alter the arena, edit its platform and spawn arrays; solid terrain collides on all sides, one-way platforms allow jumping through and dropping down. To replace the art, update the renderer and pose layers, not collision state.

## Deployment

The root index and all module imports use relative paths, so the existing GitHub Pages project path remains valid. Keep Pages publishing from main / root. No compilation required.

## Current limitations

The simulation is fixed-step but not network synchronized; multiplayer, controller support, inventory/crafting, resource gathering, full terrain destruction, and editors are later milestones. AI is simple local pursuit, not general pathfinding, and crates are breakable but not rigid bodies. Knockback and defeats have procedural hit poses, not a full ragdoll simulation. Touch protections are designed for Safari, not guaranteed to suppress operating-system gestures outside the page. Test on physical iPhone Safari before declaring mobile controls final.

### Mobile rotation and input recovery

The game continuously matches Canvas backing dimensions to the actual rendered CSS box and visual viewport (including Safari's delayed rotation layout). Rotating, hiding the page or losing focus releases all held actions and joystick contacts. Native touch identifiers keep the two sticks independent on iPhone; pointer capture and window-level release listeners cover other devices.

## Combat playground v0.3
- The default weapon is the sword; fists and unarmed kicks are no longer selectable. The sword thrusts straight along the selected direction, with a wind-up and a locked direction for each strike. A hit can interrupt the wind-up. Gun aiming is held separately from firing; release fires once, the pistol grip stays centered in the hand and below the slide when aiming against movement, and a short crosshair sits just ahead of the muzzle.
- A single Dive action dives in the movement direction when upright, rolls when crouched, and is reserved when upright and idle. Moving aerial dives also work. A dive costs stamina and automatically finishes with a roll on landing. Dive speed is 430 units/s with 80% regular gravity; rolls use 360 units/s over 0.48 seconds. Both speeds, dive gravity and roll duration are adjustable in Tune. Contact grabs one enemy per dive and carries them until ground or platform contact. The victim lands knocked down without damage while the diver finishes their landing roll. A knocked-down fighter cannot move or attack, and recovers after landing and lying flat for 0.9 seconds (adjustable in Tune). Training dummies can also be carried and recover at their new location.
- Living upright character bodies separate horizontally, and solid terrain limits separation. Training dummies are anchored except during a carry or airborne knockdown; defeated, carried and knocked-down characters are non-solid. The dummy starts behind the player so rightward movement is clear.
- Crouching automatically guards, reducing front-facing damage and knockback at a stamina cost. Rear attacks are not blocked. Attacking or aiming temporarily lowers guard; a guarded tackle still carries and knocks down but with a reduced landing skid.
- Spawn opens a paused playground panel: place training bots, dummies, breakable crates, sword and pistol pickups nearby. A center tap of the right stick equips pickups; the training hotbar still provides every weapon. Restore health/stamina or clear only spawned objects.
- Ammo, reloading, rigid-body objects, advanced AI and physical ragdolls are planned rather than implemented.
