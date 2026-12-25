# Roadmap

1. **Foundation 0.2:** modular code, dependable movement, original procedural character graphics, mobile input, tests.
2. **Combat feel:** v0.3 implements body collisions, attack windups, kicks, guard, dive/tackle, hit reactions and a spawn menu. v0.3.2 simplifies touch combat, disables sprint, adds contextual dive/roll and gun aim/release. v0.3.3 adds automatic crouch guard, short aim reticle, and knockdown/recovery. v0.3.4 adds carry-until-landing takedowns, directional sword thrusts and upright pistol aiming, and removes unarmed combat. Idle Dive is reserved for a future move. v0.4.2 adds blended directional character poses, expressive jump/landing motion. v0.4.3 corrects side-facing eyes and separates mobile firearm aim, fire, and cancel. v0.4.4 adds live rifle burst steering and collision-aware grenade aim guides. v0.4.5 restores normal movement when the aim joystick is released. v0.4.6 restores release-to-fire with optional Fire and Cancel buttons. Next: mobile playtesting and balance, weapon balance, physical ragdolls and object balance.
3. **World systems:** v0.4.1 adds movable props, blast chains and resource nodes. Next: ladders, slopes, water, map/object schema, destructible terrain and editable level loading.
4. **Items (v0.4.0 foundation):** complete item catalog, actual six-slot hotbar, stackable inventory, pickups/drops, ammo/reload, basic melee tools, grenades and potion. v0.4.1 adds tree/stone harvesting into the item system. v0.4.2 adds recipe transactions, four craftable structures, snapped previews and placement collision. Next: dismantling, durability, support, persistence, equipment and recipe progression.
5. **Creation tools:** map, item/weapon and character editors with import/export and immediate playtest.
6. **Adventure:** enemy behaviors/pathfinding, procedural biomes, quests, survival and progression.
7. **Networking:** host-authoritative simulation, state snapshots, input sequence numbers, local/co-op/competitive modes, security and latency testing.
8. **Distribution:** evaluate native packaging or Godot migration only as needed; preserve portable data and simulation specifications.

Each milestone should preserve playability on GitHub Pages and be tested on mobile. Avoid adding major systems until movement and combat feel right.
