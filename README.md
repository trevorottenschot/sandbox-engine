# Sandbox Engine · v0.8.1

An original mobile-first collection of 2D combat, platforming and exploration prototypes built with standard HTML, Canvas and JavaScript modules. No runtime dependencies, build service, or paid hosting required.

**Play:** https://trevorottenschot.github.io/sandbox-engine/

## Game selection hub · v0.7.0

The root GitHub Pages URL opens a selection screen for **Wildroot Explorer**, **Sunridge Trail**, **Multiplayer Arcade**, and **Training Grounds**. The previous side-scrolling interface is now at `play.html`; original `?course=1` links redirect there. Use **Games** to return to the hub. For LAN play, choose Multiplayer Arcade first, then create or join a room as before.

## Wildroot Explorer · top-down exploration prototype

Open [Wildroot Explorer](https://trevorottenschot.github.io/sandbox-engine/explore.html). This is an original, independent portrait-friendly prototype that uses the Sandbox character design in four directions. A seeded 54×54 tile island contains diggable soil, stone and grass patches, wooded groves, shoreline, enemies and a guardian. Touch anywhere on the playfield to anchor a floating movement joystick, drag to move, and release to hide it (or use WASD/arrows); stop over a marked square to dig, approach trees and rocks to gather automatically, and fight enemies automatically when they come into range (combat takes priority). Camp heals you and is the place you return to after defeat; materials are retained. Tools start overhead and sweep through a wide downward-only arc, holding the impact pose before resetting. Dug resource squares disappear into ordinary grass and return in place after an independently randomized 3–5 minute real-time delay. Trees and rock nodes still stay depleted.

Open **Menu** (C/I or touch) to see Inventory, Bag and Crafting. Equipment slots flank the character portrait. Tap an owned item to inspect or equip it; craftable gear is added to held inventory, while the best owned pick is automatically used for gathering. Berry tonics are stored in Bag and used when injured. The crafting grid shows unavailable recipes in gray and tapping them reveals costs and stats. Six slots have real stats: helmet, armor, shoes, gloves, weapon and trinket. The v3 save format migrates previous auto-equipped gear into the correct slots. Dig site respawn deadlines, cumulative dig count, materials, upgrades, defeated enemies and current position are saved locally on the device every few seconds; **Menu → New island** creates a new seed and resets progress after confirmation. Moving enemies' exact positions/partial health are regenerated on reload. Multiplayer and full survival/building mechanics are intentionally not part of this prototype yet.

The independent simulation lives in `game/explore/world.js`, renderer in `game/explore/render.js` and browser controls/UI in `game/explore/main.js`. It shares the existing Canvas shape helpers without altering the side-scrolling simulation. No paid services or external assets.

## Sunridge Trail · single-player platforming playground

Open [the course directly](https://trevorottenschot.github.io/sandbox-engine/?course=1), or choose **Arcade → Sunridge Trail**. This original course is an untimed, left-to-right platforming test using the Crystal Rush movement profile. Explore four gaps, elevated and optional routes, three patrolling bud enemies, 25 gems, a bonus block, a slam-breakable slab, a spring pad, two checkpoints and a finish gate. Gems are optional; reaching the finish completes the course. Side contact or pit falls restart at the most recent checkpoint while preserving collected items, defeated enemies and activated/broken blocks. Reset restores the entire course.

**Controls:** left stick or A/D, Jump or Space, Burst/Slam or K/L, and down + jump to drop through one-way platforms. Weapons are disabled. The course does not change the four multiplayer modes or require a server. Its terrain and objective definitions live in `game/course/level.js`, and its mechanic rules in `game/course/course.js`.

## Arcade multiplayer (v0.6)

The Arcade menu offers four original competitive modes. They share the movement, physics, animation, UI and combat systems, but have distinct objectives and maps:

| Mode | Objective | First map |
| --- | --- | --- |
| Crystal Rush | Race for a single relocating crystal; stomp or slam rivals to spill their haul; first to six | Skyroot Circuit |
| Foundry Brawl | Three lives each; last survivor wins | Foundry Yard |
| Flag Raid | Blue vs. Red, steal the enemy flag, carry it home while your own is safe; three captures wins | Twin Outposts |
| Ridge Run | Pass four checkpoints, use boost pads and clear hurdles; first across the finish wins | Ridge Relay |

**Crystal Rush / star chase (v0.6.1):** a weaponless platform chase on an original, looping 2,000-unit arena. Pick up the gold crystal, track the next target and rival positions on the radar, and use aerial stomps to dislodge one carried crystal. The loose crystal bounces and can be recovered by anyone after a short grace period (the previous owner waits a little longer). Start with a two-player duel against a bot, or select three or four contestants. On touch, move with the left stick, **JUMP** to vault onto platforms, and use **BURST** while moving on the ground or **SLAM** in the air; on keyboard, use A/D, Space and K/L. Down + jump drops through one-way platforms. Passing the marked loop gates re-enters at the opposite end. First to six or highest score at two minutes wins; ties are draws. The chase movement profile is separate from training combat.

All four are playable as practice against bots on GitHub Pages. For human multiplayer (2–4 participants), run the free LAN server on a computer:

1. Install Node.js 20 or newer if it is not already installed. Download/clone this GitHub repository and open a terminal in its root folder.
2. Run `npm run lan`. There are no package dependencies to install.
3. The terminal normally prints a local address such as `http://192.168.1.42:8080`. On each phone or computer connected to the same Wi-Fi, open that actual address in its web browser. On the host computer, `http://localhost:8080` also works. If no LAN address is printed, look up the host computer’s IPv4 address in its network settings and append `:8080`.
4. Choose **Multiplayer Arcade** from the game hub (or tap **Arcade** inside a side-scrolling game) on the host, choose a mode, enter a name and select **Host LAN room**. Share the five-character room code. Other players enter their names and code, then tap **Join room**.
5. Host taps **Start match**. With Fill empty slots enabled, bots occupy unfilled seats. Disable it for a human-only match (Flag Raid requires 2 or 4 entrants).
6. The host can open Arcade and select Rematch after a match ends. Leave the room and start another to change modes. The host computer's terminal needs to remain open.

If connection fails, check that all devices share the same local network, use the IP and port printed by the host, allow the local server through your private-network firewall, and confirm the Wi-Fi is not a guest network with client isolation. GitHub Pages is static and cannot host LAN rooms; open the host's HTTP address directly. This experimental server is for trusted local networks only; **do not forward port 8080 or expose it on the public internet**. Internet play, matchmaking, encryption, reconnect/resume across page reloads, split-screen and server authentication are later milestones.

The Node HTTP server owns the 60 Hz simulation. Browser clients send sanitized held inputs and latched button edges at up to 30 Hz; the server distributes authoritative world snapshots over Server-Sent Events at 30 Hz. Every client has its own camera and touch/desktop controls. Inputs expire after 650 ms. Match rules and maps are in `game/match/`; `server/lan.js` is transport and room management only. No paid hosting or third-party signaling service is required. No client prediction/interpolation yet; fast Wi-Fi recommended.

## Controls

| Action | Touch | Keyboard / mouse |
| --- | --- | --- |
| Move | Left stick | A/D or left/right |
| Jump | Jump button or push left stick up | Space / W / Up |
| Crouch / guard | Hold left stick down | S / Down |
| Drop through a floating platform | Down + jump, or two downward stick pushes | S + Space / Down + Space |
| Dive / roll | DIVE while moving; ROLL when crouching; upright idle does nothing | K or L (same context) |
| Melee weapon / tool | Aim and attack with right stick | Mouse aim, click/hold or J/F |
| Gun | Hold right stick to aim; release to fire and lower gun; Fire / Cancel above movement stick | Hold click or J/F to aim; release to fire; Escape or right-click cancels |
| Grenade | Drag right stick and release to throw | Hold click or J/F and release to throw |
| Select item | Tap one of six hotbar slots | 1–6 or E |
| Inventory | Tap Bag; tap item then destination | I / Escape |
| Drop item | Bag → item → Drop one / Drop stack | Q drops selected hotbar stack |
| Reload | Reload button above hotbar | X |
| Health potion | Move potion to hotbar, select, deflect right stick | Select, click or J/F |
| Interact / collect pickup | Quick tap center of right stick | R |
| Craft and build | Tap Craft → Craft piece → Build | B opens menu; click world to target, Enter or Place to confirm; Esc cancels |
| Reset / tune / spar / spawn | Top buttons | Top buttons |

Bots start idle so you can test movement safely. Turn on **Spar** when ready. A quick center tap collects a nearby item pickup or restores a nearby training dummy (same as R). With nothing nearby it does nothing. Only the Spar button toggles sparring, and only the Spawn button opens the spawn menu. Aiming a gun or grenade caps movement at 25% of normal speed by default; Tune can adjust it. Sprint is disabled. For mobile firearms, aim is active only while holding the right joystick. Releasing it fires once (or starts a rifle burst), lowers the gun and restores normal movement speed. Fire also shoots while the aim stick is held, subject to normal weapon cooldowns; pressing Cancel first ends aim and prevents the release shot. Both buttons sit above the left stick; the movement stick remains independent. Reloading, diving, rolling, getting stunned, canceling an aiming touch, switching weapons, opening a panel, rotating or losing focus cancels aim without an extra shot. Inventory, Craft, Spawn, Maps and Tune pause the simulation and resume on Done. Reset restores the active map and starter inventory but preserves tuned values for this session; restore defaults resets tuning.

## Inventory and item foundation

- Six actual hotbar slots and twelve additional bag slots. Items stack up to their catalog limit; weapons occupy individual slots and retain their loaded ammunition when moved or dropped.
- Starter hotbar: sword, pistol, axe, pickaxe, rifle and four grenades. The bag has three health potions, eight wood, eight stone and 80 reserve rounds. These are a testing loadout, not permanent grants.
- Tap a bag item, then another slot to swap or merge; drop a single unit or the entire stack. Items fall onto terrain or solid props and remain in the world until collected. If the inventory fills, any uncollected remainder stays in the world.
- Pistol: 8-round magazine, one shot per Fire button press (or desktop release). Rifle: 25-round magazine, up to five rounds per Fire press or desktop release. Move the right stick or desktop cursor during the burst to redirect subsequent rounds; rounds already fired retain their velocity. If aim input stops, the burst finishes at the last supplied direction. Both draw from the shared starter ammo stack; reload transfers reserve rounds on completion. Changing equipment, diving, rolling or getting hit interrupts reloading and bursts.
- Grenades show a short curved first-flight guide while aiming (up to 0.45 seconds or the first terrain/prop collision), throw on aim release, bounce and explode after a short fuse; damage nearby characters (including the player) and props, blocked by solid terrain. Health potions heal up to 35 HP per use. Axe breaks crates faster; broken crates drop wood. Axe and pickaxe harvest their matching resource nodes.
- Spawn offers every catalog item and the existing training objects. Reset restores the starting loadout. Character inventory and runtime world state are not saved.

## Interactive environment

- Crates and red explosive barrels are movable, solid, axis-aligned physics objects. Walk against one to push it slowly, jump onto it, or strike it to impart momentum. They obey gravity, friction, solid walls and one-way platform landings. Fast impacts can injure nearby characters; resting or slow contact does not. Object friction is adjustable in Tune.
- Crates have three durability points; when destroyed, they drop two wood. Axes remove two points per hit. Barrels detonate when damaged, with radial damage and impulses, and may trigger adjacent barrels. Solid terrain blocks blasts; sufficiently hard impacts can detonate a barrel.
- Trees and stone deposits are nonblocking resource nodes rather than destructible terrain. Equip the axe for a tree or pickaxe for stone, approach and aim the right joystick at it. Four hits deplete the node, dropping six wood or five stone. Tap Use near the drop to collect it. Other weapons cannot harvest nodes.
- The arena includes examples of each object type; Spawn adds more. Reset restores the original objects and resources; Clear spawned removes only spawned objects and pickups.

## Crafting and building

Open **Craft** (B on keyboard). Each recipe shows its cost and how many pieces are in your bag. Crafting is atomic: invalid recipes, insufficient materials, or no room for the output never consume ingredients. Then select **Build**, tap/click a spot in the world or deflect the right joystick to move the snapped preview, and press **Place** (Enter on keyboard). Green means the placement is valid; red shows why it is blocked. Cancel or Escape returns to normal combat. You can move/jump while building, but combat is suppressed until leaving build mode.

| Piece | Cost | Collision |
| --- | --- | --- |
| Wood platform | 2 wood | One-way; jump through from below |
| Wood wall | 3 wood | Solid |
| Stone platform | 2 stone | One-way |
| Stone wall | 3 stone | Solid |

Placement snaps to a 16-unit grid relative to the arena floor, requires a nearby target and clear space, and consumes one crafted item only on success. Pieces are ordinary platform surfaces, so actors, projectiles, props, grenades and pickups interact with them through the existing systems. This is a creative construction foundation: both walls and platforms may float, with structural support, dismantling, destruction and saving planned later. Reset removes all placed structures and returns starter materials.

## Maps and level editor (v0.5)

Open **Maps** to select the original Training Grounds or **Hollow Trail**, a larger map with caves, elevated terrain, ladders, resource nodes and training bots. To climb, press up or down on the movement joystick (W/S or arrow keys) near a ladder. Let go to hang in place, move sideways to dismount or press Jump/Space to jump off. Reset restores the selected map, not the original arena.

Choose **New map** or **Copy & edit** on a built-in map. The editor pauses gameplay and uses the same world renderer:
- Select **Solid terrain**, **Platform** or **Ladder**, then drag on the canvas to draw a piece. A tap creates a default-sized piece. Terrain uses a 16-unit grid. Ladders must have a clear vertical path, but can cross one-way platforms.
- Select Player spawn, Crate, Barrel, Tree, Stone, Bot or Dummy and tap near a supporting surface. Objects snap to the surface; overlapping placements are rejected. Erase removes an object or terrain beneath the pointer.
- Pan by dragging with the Pan tool or with the arrow buttons. Zoom with +/−. Map width and height can be resized (640–12,000 wide, 500–2,400 high). Undo/Redo covers up to 50 edits.
- **Save** stores the definition in this browser (up to 20 maps). **Playtest** starts a fresh game on a copy of the draft; **Maps → Resume editor** returns to the draft. Save before refreshing.
- **Export** downloads a JSON file. The Maps list also offers JSON to copy, and its Import / export section accepts pasted JSON. Import opens a new editable copy. Built-ins cannot be overwritten. Export important maps as a backup before clearing browser storage.

Map definitions have a versioned schema, bounded dimensions and entity counts, platform and ladder rectangles, and supported spawn coordinates. The editor verifies player-spawn clearance before playtesting. Runtime inventory, damaged terrain/objects, crafted structures and player progress are not persisted. The initial editor supports rectangular terrain only, not slopes, water or mining/destruction of terrain. Bots retain their simple combat AI, so they do not navigate ladders independently yet.

## Procedural character animation

The original resting face and independently rendered body parts remain. A smoothly blended side profile moves the eyes and mouth toward the direction of travel or locked combat aim, narrows the forward eye (the one toward the facing direction), head and torso, layers the far hand and shoe, and adds forward lean, arm swing and toe motion. Jumping transitions from a tucked ascending pose through the apex to extended landing feet, followed by a brief visual squash and dust puffs; movement physics and combat hit frames are unchanged. Existing dive, roll, crouch, knockdown and weapon-grip behavior are retained.

## Development

Serve the repository root over HTTP; ES modules are not intended to run from a local file preview.

```sh
npm run serve
# Open http://localhost:8000/
npm test
```

No npm installation is required for the game or simulation tests. Node 18+ and Python 3 are sufficient. Add `?touch=1` to the game URL to preview the touch HUD with a desktop mouse. Optional browser smoke test: install Playwright with its Chromium browser separately, start the server on port 8000, then run `node tests/browser-smoke.cjs` (set CHROMIUM_PATH if necessary).

## Architecture

- `index.html`, `game/ui/game.css`: shell, landscape controls, safe-area layout.
- `game/engine/main.js`: browser orchestration only; fixed 60 Hz simulation steps, rendering and camera.
- `game/engine/simulation.js`: pure game-state construction, reset and stepping; inputs are plain command objects.
- `game/data/config.js`: numeric physics settings.
- `game/data/recipes.js`, `game/building/`: portable recipes, transactional crafting, snapped placement geometry and validation.
- `game/data/objects.js`: reusable object definitions, durability, mass, loot and matching harvesting tools.
- `game/world/objects.js`: object state and collision-surface queries.
- `game/physics/props.js`: swept prop movement, terrain collisions, stacking, riders, pushing and impact feedback.
- `game/data/items.js`: stable item IDs, stack caps, weapon/tool stats, ammo and consumables.
- `game/items/inventory.js`: inventory and per-instance state, adding/removing, slot swaps and equipment selection.
- `game/items/ground.js`: dropping, collecting and terrain-aware item movement.
- `game/data/arena.js`: original arena.
- `game/world/levels.js`: portable versioned map definitions, validation, built-in maps.
- `game/editor/`: pure placement/resize/history operations and browser storage.
- `game/ui/levels.js`: map browser, editing canvas, import/export and playtest.
- `game/characters/ladder.js`: ladder traversal without making ladders solid terrain.
- `game/world/world.js`: world state and actor inventory.
- `game/characters/actor.js`, `movement.js`, `animation.js`: actor state, movement and independent local body poses.
- `game/physics/collision.js`: AABB collision, one-way platforms, swept segments.
- `game/combat/combat.js`: damage, weapon cooldowns, magazines, reloading, bursts, projectile and environment interactions.
- `game/combat/environment.js`: durability, harvest loot, impulses and queued explosion chains.
- `game/combat/grenades.js`: throwable physics, shared first-flight trajectory preview and blast events.
- `game/combat/tackle.js`: dive contact, carried-actor attachment, terrain-aware landing and takedown recovery.
- `game/ai/bot.js`: simple AI command generation using the same movement and attack simulation.
- `game/controls/input.js`: keyboard, mouse and multitouch intent sampling.
- `game/render/`: Canvas rendering only; character visuals separated from simulation.
- `game/ui/hud.js`: live tuning and playground controls.
- `game/ui/crafting.js`: recipe menu and placement controls.
- `game/ui/inventory.js`: hotbar, ammo readout, bag screen, swapping and dropping.

To adjust movement, edit defaults/tuning or use the panel. To add an item, define it in the item catalog; implement a new use behavior or renderer only if its type requires it. The hotbar reads the selected inventory slot. To alter the arena, edit its platform and spawn arrays; solid terrain collides on all sides, one-way platforms allow jumping through and dropping down. To replace the art, update the renderer and pose layers, not collision state.

## Deployment

The root index and all module imports use relative paths, so the existing GitHub Pages project path remains valid. Keep Pages publishing from main / root. No compilation required.

## Current limitations

The simulation is fixed-step but not network synchronized; multiplayer, controller support, inventory persistence, crafting, procedural resource placement, full terrain destruction, and editors are later milestones. AI is simple local pursuit, not general pathfinding, and solid props use axis-aligned simulation rather than general rotating rigid bodies. Resource nodes do not regenerate yet. Knockback and defeats have procedural hit poses, not a full ragdoll simulation. Touch protections are designed for Safari, not guaranteed to suppress operating-system gestures outside the page. Test on physical iPhone Safari before declaring mobile controls final.

### Mobile rotation and input recovery

The game continuously matches Canvas backing dimensions to the actual rendered CSS box and visual viewport (including Safari's delayed rotation layout). Rotating, hiding the page or losing focus releases all held actions and joystick contacts. Native touch identifiers keep the two sticks independent on iPhone; pointer capture and window-level release listeners cover other devices.

## Combat playground v0.3
- The default weapon is the sword; fists and unarmed kicks are no longer selectable. The sword thrusts straight along the selected direction, with a wind-up and a locked direction for each strike. A hit can interrupt the wind-up. Gun aiming is held separately from firing; mobile Fire fires a shot or rifle burst while holding aim, releasing the aim stick fires and exits aim unless mobile Cancel was pressed first, desktop release still fires, the pistol grip stays centered in the hand and below the slide when aiming against movement, and a short crosshair sits just ahead of the muzzle.
- A single Dive action dives in the movement direction when upright, rolls when crouched, and is reserved when upright and idle. Moving aerial dives also work. A dive costs stamina and automatically finishes with a roll on landing. Dive speed is 430 units/s with 80% regular gravity; rolls use 360 units/s over 0.48 seconds. Both speeds, dive gravity and roll duration are adjustable in Tune. Contact grabs one enemy per dive and carries them until ground or platform contact. The victim lands knocked down without damage while the diver finishes their landing roll. A knocked-down fighter cannot move or attack, and recovers after landing and lying flat for 0.9 seconds (adjustable in Tune). Training dummies can also be carried and recover at their new location.
- Living upright character bodies separate horizontally, and solid terrain limits separation. Training dummies are anchored except during a carry or airborne knockdown; defeated, carried and knocked-down characters are non-solid. The dummy starts behind the player so rightward movement is clear.
- Crouching automatically guards, reducing front-facing damage and knockback at a stamina cost. Rear attacks are not blocked. Attacking or aiming temporarily lowers guard; a guarded tackle still carries and knocks down but with a reduced landing skid.
- Spawn opens a paused playground panel: place training bots, dummies, crates, barrels, resource nodes and any item pickup nearby. A center tap of the right stick collects pickups into actual inventory slots. Restore health/stamina or clear only spawned objects.
- Full rotating rigid bodies, persistent world resources, crafting, advanced AI and physical ragdolls are planned rather than implemented.
