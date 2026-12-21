# Gym leader strategies (DEV NOTES: per-leader specifics are spoilers, keep them out of replies to Rob and the public doc)
Rule (Rob v0.21): every leader runs a strategy beyond their type; 3-5 gym trainers battle only when spoken to and hint at the strategy after losing. Teams scale with badges held (any order).
Engine: trainers.json `strategy` {setup:{stat:goal}, heal:hpFrac, status:'poison'|...}, `sets` per species (legal moves only), aceItem, teamItem [minBadges, item].

**Unbuilt gyms (Bigwater, Prairieton, Sawgrass Landing, Farthest Key): `design/specs/areas/` is final and replaces the rows below** (types follow the design doc's town table).

| # | Town | Type focus | Strategy | Needs |
|---|---|---|---|---|
| 1 | Beacon Inlet (Bea) | Rock/Water | FORTRESS: Harden + Grit Wall to stack DEF/SpD, Brine Soak to heal under 50%, grind with Rock Slam/Shell Crush; Mend Berry ace | built v0.21 |
| 2 | Bigwater | Water/Grass (lake) | ATTRITION SWAMP: chip status (poison/frostbite) + drain moves, heal while foe ticks | more drain/status mons |
| 3 | Grovepoint (Clem, built v0.25) | Bug/Grass (citrus) | SWARM SPEED: Limber Up/Zip Buzz to SPE+2, then HAND OFF the boosts (strategy.relay, once per mon, chains); priority KO when slower (strategy.priority); heal under 40% (Nectar Sip/Sun Soak). Last Leaf ace, Hive Wax team at 3+ badges. Pool: Rindlet/Zestral, Blossbee (hand_off Lv29), Juicejaw | built |
| 4 | Cape Halcyon (Vega, built v0.29) | Electric/Flying (space coast) | LAUNCH: setup members GLOW CHARGE to SpA+2, then nuke (Storm Lance 120/70, Jet Stream 110/75, Arc Flare). From 2 badges non-ace members hold STAR LENS (special Choice x1.5; engine: Choice holders never set up). Ace STATIC COIL. Pool (far-away): Riglet/Gantrix + Junksat (Launch Range), Strikepine (Cowpen Prairie), Forkite (Tamiami), Sootwing (Dry Tortugas). Support: Juno (setup hint), Rigel (Choice hint), Lyra (low-accuracy hint). Gift: GLOW CHARGE seed | built |
| 5 | Starlight City | Normal/Dark (theme park) | TRICKSTER: evasion + accuracy drops, crit fishing, pivots to break momentum | evasion/acc moves |
| 6 | Prairieton | Ground/Fighting-style Normal | STAMPEDE: recoil hitters + Last Leaf sashes, all-out offense, no switching | ground species |
| 7 | Sawgrass Landing | Poison/Dragon-like swamp | HAZARD WEB: field hazards + phazing / forced switches to stack chip | hazards (future) |
| 8 | Farthest Key | Ice/Water (reef) | WEATHER: team built around a weather condition and its abusers | weather (future) |
Which monsters gain weather/hazard/screen/baton access stays a surprise for Rob.
