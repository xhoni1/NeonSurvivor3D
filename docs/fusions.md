# Infusions & fusions

Old weapons are **infusions** (src/fuse.ts). Attach one to a technique (1–9); it fires **at the aim point** (`G.tgt` = cursor, or the auto-aim target when F is on) every time that technique is used, and it modifies the LMB-hold channel when attached to technique 1.

| id | Infusion | On technique use (at aim point) | While holding LMB (slot 1) |
|---|---|---|---|
| chain | Storm Lightning | strikes the aim point, chains 3+lv enemies | arcs leap off the beam to enemies in a cone |
| meteor | Meteor | meteor lands at the aim point | meteors rain on the aim point |
| frost | Frost | frost zone: slows, ticks, shatters | slows enemies the channel touches |
| well | Gravity | gravity well drags, then implodes | pulls enemies toward the aim point |
| seek | Seekers | 2+lv homing orbs launch toward the aim | steady orb stream |
| shock | Shockwave | ring at aim, knocks back + stuns | rings collapse inward, pulling enemies to aim | forward tremor wave (wide arc) |
| aegis | Aegis | shield (−55% damage taken) + 30% damage overcharge | channel hits 35% harder |
| bolt | Arcane Bolts | bolt fan | rapid stream | railgun beam through everything in line |
| spear | Spectral Spears | spears line up beside you, launch one by one | long lance thrusts | spiral rain closing inward + big centre spear |

## Fusion rule (applies to every pair, and to triples)
When 2+ infusions share a technique, each infusion's **impact points carry the others as payloads** (`payload()` in fuse.ts): a payload fires a small (45% strength) copy of the other infusion at that point, never recursively. Aegis in a fusion amplifies the others ×1.35. Entities are capped (`room()`) to keep the screen readable.

## All 36 named fusions
| Pair | Name | What you see |
|---|---|---|
| chain + meteor | Thunderfall | each meteor impact calls lightning |
| chain + frost | Cryoshock | lightning hits leave frost, frost shatter chains |
| chain + well | StormCore | well ticks arcs to enemies inside |
| chain + seek | ArcOrbs | orbs chain on burst |
| chain + shock | Tempest | lightning hits release shock rings |
| aegis + chain | Faraday | shielded, amplified lightning |
| bolt + chain | PlasmaArc | bolt hits arc between enemies |
| chain + spear | Lightlance | spear hits arc |
| frost + meteor | Glacier | meteors leave frost zones |
| meteor + well | Collapse | meteors open gravity wells |
| meteor + seek | Starfall | meteors release homing orbs |
| meteor + shock | Cataclysm | meteors release shock rings |
| aegis + meteor | BulwarkFall | shielded, amplified meteors |
| bolt + meteor | CometVolley | bolt hits call small meteors |
| meteor + spear | Skypiercer | spear hits call meteors |
| frost + well | ColdSingularity | well implosion leaves frost |
| frost + seek | SnowSeekers | orbs freeze on burst |
| frost + shock | Shatterwave | frost shatter → ring |
| aegis + frost | IceAegis | shielded frost |
| bolt + frost | IcicleVolley | bolts freeze on hit |
| frost + spear | Frostlance | spears freeze on hit |
| seek + well | EventHorizon | orbs open wells |
| shock + well | GravityWave | well implosion → ring |
| aegis + well | Anchor | shielded well |
| bolt + well | BentBolts | bolts spawn wells |
| spear + well | TetherLance | spears spawn wells |
| seek + shock | PulseOrbs | orbs release rings |
| aegis + seek | GuardianOrbs | shielded orbs |
| bolt + seek | SwarmVolley | bolt hits release orbs |
| seek + spear | HunterLances | spear hits release orbs |
| aegis + shock | Repulsor | shielded rings |
| bolt + shock | RippleBolts | bolts release rings |
| shock + spear | QuakeLance | spears release rings |
| aegis + bolt | OverchargeVolley | shielded, amplified bolts |
| aegis + spear | ValorLance | shielded, amplified spears |
| bolt + spear | Barrage | bolts and spears carry each other |

## Rules for adding an infusion
1. Add to `WD` in fuse.ts; implement in `fire()` (cast), `fuseHold()` (hold), and the matching entity tick in `tickFuse()`.
2. Every entity needs `pl` (payload list) and must call `payload()` at its impact.
3. Everything spawns at `tgt()` / the aim point or at the entity's own position — never around the player and never at a random enemy.
4. Add its 8 pair names to `FUS` and to the table above.

## Three modes per infusion (v0.27)
Each infusion behaves differently by input: **TAP** (technique used), **LMB HOLD** (slot 1 stream), **RMB HOLD** (slot 2 charged release; shows a target preview while charging).
| Infusion | Tap | LMB hold | RMB hold (charged) |
|---|---|---|---|
| Storm Lightning | chain at aim | live arc channel to aim | storm of sky bolts |
| Meteor | meteor(s) | hail of small meteors | colossal meteor + burning field |
| Frost | frost zone | frost cone, freezes after 1.1 s | freeze nova locks, then shatters |
| Gravity | gravity well | well follows aim | singularity, huge pull + blast |
| Seekers | homing orbs | steady stream | swarm bursts from aim |
| Shockwave | ring at aim | rapid small pulses | 3 stacked quake rings |
| Aegis | shield | held shield + outward pulses | bastion, bursts when it ends |
| Arcane Bolts | bolt fan | rapid stream | railgun beam |
| Spectral Spears | spears | heavy lance thrusts | spears fall on aim |
