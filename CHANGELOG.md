# Changelog

## 0.8.1 — Wildroot downward-only tool strikes

- Tools start raised and sweep downward only. The impact pose holds until the next strike or the tool is hidden, without an animated upswing. Interrupted gathering hides its tool rather than reversing the stroke.

## 0.8.0 — Wildroot equipment menu

- Replaced Craft with a three-tab Menu: Inventory, Bag, Crafting. Includes an actual character portrait with six gear slots, original item icons, and tap-to-inspect detail views showing stats and recipe requirements.
- Added gear for all six slots, functional equip/unequip, automatic best gathering tool, and consumable tonics in the Bag. Crafting creates owned items instead of automatically equipping gear or instantly healing.
- Added v3 local saves while migrating legacy weapon and armor upgrades as equipped; unchanged world progress, respawns, and other game modes.

## 0.7.2 — Wildroot overhead swings

- Tools now lift beside and above the head, then sweep in a broad outward arc before following through. Northward attacks also have a wide windup. Damage, gathering and respawn timing remain unchanged.

## 0.7.1 — Wildroot touch and resource polish

- Floating joystick anchors exactly at the initial playfield touch, with release/cancel/focus/rotation cleanup and no interference with the crafting menu.
- Tools pivot at the animated gripping hand, face their target, wind up, strike, and recover.
- Harvested material squares disappear into grass and individually respawn after a random 3–5 minute real-time delay at their original location. Local saves preserve deadlines, progress, and migrate v1 island saves.

## 0.7.0 — Game hub and Wildroot Explorer

- Added a startup selection screen with live-engine preview art for four game experiences; legacy course links continue working.
- Added an independent, original top-down island exploration prototype with 360° movement, directional square-headed sprites, dig sites, resource groves, enemy combat, crafting, equipment, a safe camp and local saves.
- Preserved all side-scrolling games and LAN rooms; updated public static routing and regression coverage.

## 0.6.2 — Sunridge Trail platforming test course

- Added an original standalone single-player level with optional upper routes, four gaps, gems, stompable patrol buds, spring launch, bonus block, slam-breakable slab, checkpoints and finish gate.
- Shares the chase movement profile and touch controls; accessible directly with `?course=1` or from Arcade. No changes to LAN match rules.
- Added regression coverage for all course interactions, falls and checkpoint preservation, and a full scripted traversal without teleporting.

## 0.6.1 — Crystal Rush platform chase

- Replaced the first crystal arena with the original Skyroot Circuit, featuring looping edge gates, lower and elevated routes, and a dedicated fast platforming movement profile.
- Changed Crystal Rush to a weaponless chase: one relocating target, first to six, stomp knockback, airborne slam and recoverable bouncing crystals. Other arcade modes retain their loadouts and movement.
- Added a live radar for contestants and collectibles, large Jump/Burst/Slam touch buttons, and a 2–4 player practice selector.
- Updated objective-seeking bots and added regressions for target relocation, stomp recovery, wraparound and complete rounds.

## 0.6.0 — Arcade modes and LAN multiplayer

- Added four original modes and levels: Crystal Rush, Foundry Brawl, Flag Raid and Ridge Run. Practice versus bots on GitHub Pages, or 2–4 human participants over a local network.
- Zero-dependency Node LAN server with host-created rooms, invite codes, optional bot fill, 60 Hz authoritative simulation and 30 Hz state snapshots. Independent touch/keyboard inputs, camera, inventory and match scores for each device.
- Shared match lifecycle, countdowns, respawns, scoring, team rules, checkpoints, race boosts, and match results. Training/editor modes remain available.
- Added rule, multi-actor, input buffer and two-client LAN integration tests. Current LAN limitations: trusted local networks only, no public-internet deployment, no split-screen, no cross-refresh reconnection, no snapshot interpolation.

## 0.5.0 — Level editor and map playground

- Added a Maps menu, original Training Grounds, and Hollow Trail with vertical exploration and ladders. Reset restores the current map.
- Added touch-friendly editor for solid terrain, one-way platforms, ladders, player spawn, props, resources and training actors. Grid placement, map resizing, pan/zoom, erase, undo/redo and immediate playtest.
- Added portable validated map JSON, local saves, import/export, deletion, and unsaved-draft protection. Built-in maps are immutable; runtime changes are not persisted.
- Added vertical camera tracking, ladder movement and climb poses. Existing combat, aiming, crafting, and inventory behavior remain intact.
- Added map/editor, storage, ladder, reset and camera regression tests.

## 0.4.6 — Release to fire, Cancel to safely lower

- Mobile firearms fire on normal joystick release and immediately restore normal movement. Fire remains available for shots while aiming; Cancel clears the contact so lifting it cannot shoot. Normal weapon cooldowns and burst rules still apply.
- Interrupted/missing touches, incapacitation, reload, weapon changes and menus still cancel without a release shot. Center tap remains interaction. Explicit Fire and a lift in the same simulation frame coalesce into one shot.
- Added tests for rifle release/cancel, ammo, movement and interruption.

## 0.4.5 — Release firearm aim to restore movement

- Mobile firearm aim lasts only while the right stick is held. Releasing it clears aim, hides Fire/Cancel and restores normal walking acceleration without firing.
- Fire and Cancel remain available while aiming; an already-started rifle burst finishes using its last direction when the aim stick is released. Grenade and desktop release-to-fire behavior are unchanged.
- Added regressions for independent movement, late/missing touch events and explicit Fire pressed just before release.

## 0.4.4 — Live rifle burst aim and grenade trajectory

- Each newly fired rifle round follows the latest aim; existing rounds retain their velocity. Touch aim remains latched and desktop cursor steering works after release until the burst ends.
- Grenade aiming replaces the crosshair with a short outlined dashed arc, using the same launch, gravity and collision step as a real throw. The guide stops at the first collision or 0.45 seconds, without changing the actual throw, fuse or bounce behavior.
- Added simulation, input and trajectory regressions.

## 0.4.3 — Latched mobile gun aim and directional eyes

- Corrected side-facing eye geometry: the forward eye narrows while the rear eye retains its full width, mirrored in both directions. Idle is unchanged.
- Touch firearms now lock their last aim direction after the right stick is released, without firing. Fire and Cancel buttons appear above the movement joystick; Fire keeps aiming, Cancel exits aim without an extra shot. Grenades and desktop hold/release remain unchanged; desktop Escape/right-click cancels.
- Aim clears on reload, dive, roll, hitstun, weapon changes, input interruption and panels. Added an opt-in desktop touch-HUD preview (`?touch=1`) and regression tests for simultaneous move/aim/fire/cancel.

## 0.4.2 — Crafting, building and expressive movement

- Added configurable wood/stone platform and wall recipes with atomic material consumption and inventory output.
- Added the Craft menu, explicit tap/click target and confirm flow, green/red snapped previews, reach/occupancy checks and solid/one-way surface placement.
- Added original side-facing movement poses, slimmer torso and shifted facial features, arm/foot motion, jump ascent/descent, landing squash and dust. Resting pose and combat timings remain unchanged.
- Build mode suppresses combat and resets cleanly; floating pieces are allowed for now. Saving, dismantling, support and destruction remain future work.

## 0.4.1 — Interactive environment and harvesting

- Crates and explosive barrels have mass-scaled impulses, gravity, friction, swept terrain/prop collisions, standing support, stack collisions, and damaging high-speed impacts.
- Added barrel chain explosions using a shared blast queue with solid-terrain shielding; grenades bounce off props and can ignite barrels.
- Added trees and stone deposits, correct-tool harvesting, depleted visuals, wood/stone drops and collection through the inventory.
- Added object types to the training arena and Spawn menu, a Tune setting for object friction, and automated object/harvesting regressions.
- Motion remains axis-aligned rather than a general rotating rigid-body solver. Crafting and resource persistence are future steps.

## 0.4.0 — Item and inventory foundation

- Added a shared item catalog, six-slot hotbar and 18-slot inventory total with stack limits, slot swaps, partial pickup, dropping and per-instance magazine state.
- Added axe, pickaxe, five-round-burst rifle, throwable grenades, health potions, wood, stone and shared reserve ammo; expanded the spawn menu.
- Pistol and rifle consume loaded rounds and reload from reserve. Grenades bounce and explode, potions heal, crates drop wood.
- The mobile hotbar now lives between the joysticks; Bag pauses the playground and allows touch-based moving, stacking and dropping.
- Reset restores the test loadout. Mining, recipes, persistent inventory, advanced object physics and multiplayer remain future work.

## 0.3.6 — Slower dives and rolls

- Reduced dive speed from 540 to 430 and roll speed from 460 to 360 units/s; lengthened roll duration from 0.38 to 0.48 seconds.
- Dive gravity is now 80% of regular gravity (adjustable in Tune), giving the dive longer airtime and roughly preserving its reach without affecting ordinary jumps.
- Stamina costs, carry-and-landing takedowns, and automatic landing rolls are retained.

## 0.3.5 — Use joystick fix

- Center-tap Use and keyboard R no longer toggle sparring when nothing is nearby. Pickups and dummy restoration are unchanged; the Spar and Spawn buttons retain their own actions.

## 0.3.4 — Carry takedowns and directional weapons

- Dive contact carries a target until the ground or platform is reached, then the target lies knocked down while the diver rolls and recovers. Terrain-safe attachment, interruption handling and dummy carrying.
- Removed fists and airborne kicks from the hotbar; sword is the default, pistol is slot 2.
- Sword thrust animation and hit detection follow the chosen aim direction, on the ground or in the air.
- Pistol grip and aim geometry stay upright when the fighter moves opposite their shot.
- Added automated coverage for attachment, recovery, thrust accuracy and pistol orientation.

## 0.3.3 — Compact movement and takedowns

- Shortened walking foot travel by a third, reduced foot lift and body bob while retaining distance-based direction-correct gait.
- Replaced the long aim line with a compact crosshair slightly ahead of the pistol muzzle.
- Removed the guard button and B binding; crouching automatically guards, except during attacking/aiming or incapacitation.
- Dive contact now knocks fighters down without damage. They fall, slide, lie flat, and recover after landing; training dummies tip over at their anchor. Adjustable recovery duration, non-solid knocked-down body separation and recovery input lock.

## 0.3.2 — Simplified combat controls

- Disabled sprint and consolidated dive/roll into one context action; idle standing press is reserved.
- Removed USE and HIT buttons. Right-stick deflection attacks; center tap interacts.
- Fists and aerial kicks hit straight ahead instead of following the aim stick. Sword remains directional.
- Gun aim slows movement (default 25% speed) and fires once on a normal release; aborted contacts and weapon switches cancel without firing.
- Pistol slide, grip and trigger guard align with the holding hand and the aim line.

## 0.3.1 — Directional gait

- Grounded feet sweep back relative to travel and lift forward; walking and running use distance-based strides.
- Stronger forward lean and directional head/torso offsets. Reverse movement and aiming opposite travel keep the gait oriented to velocity.
- Passive desktop cursor no longer makes an unarmed runner face backward; active aiming still works.
- Cache-bust the HTML entry and JavaScript imports for mobile refreshes.

## 0.3.0 — Combat playground

- Wall-safe actor body collisions, directional melee wind-ups, airborne kicks and interruptible attacks.
- Stamina-based dives that land in rolls, non-damaging tackle knockback and hit reactions.
- Front-facing hold-to-guard, combat feedback and new dive/tackle tuning.
- Paused spawn menu with enemies, dummies, crates, pickups, restore and clear commands.
- Mobile controls retained, with added GUARD and context-sensitive ROLL/DIVE.

 
## 0.2.1 — Mobile rotation and touch reliability

- Match the actual visible viewport and canvas backing buffer every animation frame, including delayed Safari rotation layout.
- Use native touch identifiers on iPhone and independent pointer/global release fallbacks elsewhere. Clear active inputs when rotation, page interruption, or focus loss occurs.
- Keep camera re-centering and on-screen control sizing synced to the new viewport.


## 0.2.0 — Engine foundation

- Split the single HTML prototype into modules, with fixed-step simulation, intent-based input, rendering and level data.
- Smooth acceleration, friction, air control, jump buffering, coyote time, crouch, sprint exhaustion and stamina-based rolls.
- Solid collision and one-way platform drop-through.
- Independently animated cartoon body parts, weapon poses, impact feedback and swept projectile collisions.
- Dual pointer-controlled sticks, direct hotbar, sprint toggle, jump/roll/use/hit, safe-area layout and gesture protections.
- Larger training playground, resettable dummy, optional sparring bots, breakable crates, live physics settings.
- Unit tests and optional desktop/mobile browser smoke test.

## 0.1 — Initial prototype

- Side-scrolling arena, cartoon player, fists/sword/pistol, enemy, breakable crates, keyboard and touchscreen controls.
- Added dual-stick input and iOS text-selection protections.
