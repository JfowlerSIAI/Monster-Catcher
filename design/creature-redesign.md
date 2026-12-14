# Creature redesign (v0.33 data, Rob 12-14)

Rule: no plain real animals; every species needs fantastical features. Steel = living creatures with grown metal plating, never objects (signs, towers, tanks, cannons).
Ids, names, types, stats unchanged. Art brief per species = monsters.json `look` (stripped from data.js; tools/ai_prompts.py uses look > NOTES > desc). Scripts: source/tools/roster/redesign.py then gator.py (gator line identity: ambush predator in tea-dark water + ancient dragon-king; new moves marsh_lunge, lie_low, aeon_jaws; ability murk_lurk).

## Redraw list

| Id | Name | Types | Look |
|---|---|---|---|
| 5 | Fluffinch | Normal/Flying | round puff of cream down with no visible legs, two oversized leaf-shaped wing tufts, a crest of white dandelion-seed filaments, tiny beak |
| 6 | Galefinch | Normal/Flying | slim bird with three long ribbon tail streamers curling like wind currents, swirl markings on its wings, a weathervane-shaped plume crest |
| 13 | Gullit | Water/Flying | stocky seabird chick wearing a cap of white shell scutes, a fish-fin tail instead of tail feathers, wave-curl crest, webbed fin-wings |
| 14 | Gulloft | Water/Flying | big seabird with fin-tipped wings, a tall foam-white wave crest, a tail like a fish fluke, shell plates on its brow |
| 20 | Shellhatch | Water/Ground | hatchling whose shell is packed sand studded with tiny shells, moon-pale glowing spots, spade-shaped flippers, face clearly visible |
| 21 | Duneback | Water/Ground | big creature whose shell is a little sand dune with sea oats sprouting from it and barnacle clusters, spade flippers, face clearly visible |
| 22 | Paleclaw | Ground/Ghost | pale sand-coloured crab spirit, eyes on tall stalks glowing pale blue, legs fading into wisps of smoke, one oversized claw (solid, not see-through) |
| 25 | Manawee | Water/Fairy | big gentle grey-blue sea cow, paddle fins shaped like flower petals, a soft pink blossom mark on its back, a halo of floating seagrass ribbons, whiskered snout |
| 26 | Podling | Water/Psychic | small floating creature shaped like a teardrop, its body made of swirling solid violet-blue water, two fin-like ear flaps, a glowing third eye on its forehead, a forked comet tail; NOT a realistic dolphin |
| 27 | Podsage | Water/Psychic | larger dolphin-like sage, a fin crest that drapes like a hood, two long glowing whisker feelers, a third-eye gem on its brow |
| 29 | Pouchbill | Flying/Water | pelican-like bird whose throat pouch glows with a swirl of water inside, wave-patterned wings, a crest of three feather spikes |
| 35 | Juicejaw | Bug | beetle whose shell is a glossy orange-rind dome with fruit-segment lines, mandibles curled like peeled zest, green leaf wings |
| 36 | Canekit | Normal | small rabbit with long ears shaped like sugarcane leaves, body striped with cane-stalk joint rings, a cane-tassel tail |
| 37 | Marshare | Normal/Water | hare with ears that fold back into fins, webbed feet, a rippling blue water pattern on its fur, a frond-like tail rudder |
| 40 | Slowhorl | Water | snail whose shell is a spiralling whirlpool of water, eyes on tall stalks, translucent-looking but solid blue body |
| 41 | Broodhorl | Water/Poison | snail whose whirlpool shell is studded with bright pink egg-like orbs, toxic violet drips on its foot |
| 44 | Hooklet | Normal/Flying | fluffy raptor chick with an oversized sickle-shaped hook beak, spiral-shell markings in its eyes |
| 45 | Hookwing | Flying/Water | hovering raptor with spiral-shell patterns on its wings, a sickle hook beak, a fish-fin tail |
| 46 | Rillpup | Water | small round water-droplet-shaped creature with a whiskered otter-like face and tiny paws, a smooth river pebble set in its forehead, a bubble collar, its tail a flowing ribbon of water; NOT a realistic otter |
| 47 | Riverlash | Water/Fighting | upright brawler creature with a chest and knuckles armoured in river-stone plates, sleek blue-grey body, a wave-crest mane, a tail ending in a fist-shaped knot of water; NOT a realistic otter |
| 48 | Basklet | Water/Rock | small turtle whose shell is a stack of smooth river stones, a sun-disc marking on its head |
| 49 | Logback | Water/Rock | turtle with a mossy rock-slab shell bristling with small crystals and a spiky stone ridge |
| 50 | Dartling | Bug/Water | dragonfly nymph with an oversized hinged scoop jaw folded under its face, water-droplet gems along its back |
| 51 | Glidedart | Bug/Flying | dragonfly with four stained-glass wings, tail ending in a dart point, big ringed compound eyes, speed-streak markings |
| 54 | Garling | Water/Dark | thin needle-snouted fish with fins of drifting shadow smoke and one glowing red eye |
| 55 | Armorgar | Water/Dark | armoured fish plated in obsidian-black diamond scales, a needle jaw lined with teeth, fins of dark shadow |
| 56 | Skinklet | Ground | tiny lizard with stubby limbs, sand-coloured, a shimmering blue tail ending in a shovel tip, goggle-like eye scales |
| 57 | Sandswim | Ground/Bug | legless sand-swimmer with beetle-shell plates on its back, feeler antennae, a long flicking tongue |
| 58 | Jayskit | Normal/Flying | bold blue bird with an oversized shield-shaped crest, barred wings with white star tips |
| 59 | Cachejay | Normal/Flying | blue bird with a crown of acorn caps for a crest and a pouch-like tail full of acorns |
| 60 | Perchspark | Electric/Flying | fluffy chick whose static-charged down stands on end, a lightning-bolt crest, feet like ceramic insulator cups |
| 61 | Pylosprey | Electric/Flying | osprey-like raptor, wings edged in crackling yellow stripes, zigzag bolt tail feathers, sparking eyes |
| 62 | Platepup | Normal | armadillo pup with banded shell plates studded with rivet-like knobs, oversized dish-shaped ears, springy hind legs |
| 63 | Bandroll | Normal/Rock | armadillo creature banded with granite plates and quartz studs, its tail a spiked stone knob |
| 64 | Burrowee | Ground | cookie-sized tortoise with shovel-shaped front claws and a shell like a little dome of earth with a sprout on top |
| 65 | Tunnelback | Ground | tortoise with tunnel openings in the sides of its earthen shell and shovel claws |
| 66 | Burrowkeep | Ground/Grass | huge ancient tortoise with head and legs, its shell a mossy grassy mound with wildflowers growing in it, a long moss beard; the shell is one smooth unbroken mound |
| 67 | Pairmite | Bug | two tiny black bugs joined at the tail, heart-shaped red wing markings, a glowing red joint |
| 68 | Loveswarm | Bug/Poison | large beetle-like bug with a rounded red-and-black shell, glowing red joints, acid-green drips from its mandibles |
| 69 | Signit | Steel | small living lizard-like creature with reflective orange-and-white metal plates grown into its hide, a flat plated crest it raises like a warning, an arrow-shaped tail. NOT a sign or object |
| 70 | Detourne | Steel/Dark | larger plated reptile with three arrow-shaped metal crest plates fanning in different directions, dark shadow markings, sly face. NOT a signpost or object |
| 71 | Horncalf | Normal | small calf-like beast with hide of dusty brown stone plates, oversized lasso-curled horns glowing orange at the tips, glowing brand-like sigils on its flanks, a whip tail with a flame-shaped tuft; NOT a realistic calf |
| 72 | Ranchhorn | Normal/Ground | bull with horns as wide as a gate, boulder-like hooves, plates of packed earth on its shoulders |
| 73 | Stiltchick | Flying | leggy rust-brown chick on very long stilt legs with jointed rings, a flame-shaped crown patch |
| 74 | Rustcrane | Flying/Fighting | crane with feathered wingtips bunched like fists, a red crown shaped like a headband, kicking pose |
| 75 | Holehoot | Ground/Flying | tiny owl on long legs with goggle-like eye rings and shovel-shaped ear tufts |
| 76 | Burrowl | Ground/Flying | owl with stone-plated wings, lantern-glowing eyes, earth-brown with tunnel-stripe markings (no fire) |
| 80 | Pitlurk | Ground/Bug | antlion larva with funnel-shaped sand jaws, a cone-shaped sandy body |
| 81 | Pitwing | Bug/Flying | lacewing with lace wings patterned like sand drifts and glowing amber eyes |
| 82 | Scrubcub | Normal | bear cub with honeycomb-patterned fur patches, sticky honey-gold paw pads, antenna-like ear tufts |
| 83 | Sandbruin | Normal | huge bear with bark-like plates in its fur, claws like sand-pine branches, honey-amber eyes |
| 84 | Silklurk | Poison | spider with a round body shaped like a trapdoor lid, many glowing violet eyes, silk threads like hair |
| 85 | Scrubwidow | Poison/Bug | spider with a glowing red hourglass, thorny-spiked legs, a cape-like web shroud |
| 86 | Chirpling | Bug | pale cricket with long curved bow-shaped hind legs and two thin antennae with tiny forked tips |
| 87 | Nightchirp | Bug/Dark | cricket with shadow-dark body, wings rippled with sound-wave patterns, moon-white eyes |
| 90 | Springimp | Normal | impish round creature that bounces on a coiled spring-shaped tail, oversized hands for feet, a banana-yellow fringe mane, huge round ears with swirl markings; NOT a realistic monkey |
| 91 | Chatterjab | Normal/Fighting | upright imp brawler with oversized fur-wrapped fists like boxing mitts grown from its arms, a coiled spring tail, a tall yellow mohawk mane, stern face; NOT a realistic monkey |
| 92 | Coldfin | Water/Ice | pale fish with fins of ice crystal and frosty vapour trailing from its gills |
| 95 | Lunkerling | Water | young bass with a glowing lure dangling from its brow, green scales with gold rings, oversized jaw |
| 96 | Lunkmaw | Water | huge bass with a cavernous maw, a glowing lure, a spiny dorsal fin like a crown |
| 97 | Snapling | Water/Dark | small draconic gator hatchling, dark tea-brown and swamp green with shadow stripes, stubby nub horns, a row of sawgrass-blade spines down its back, big glowing marsh-fire green eyes, wary ambush crouch, whole body visible, floating on background |
| 98 | Marshjaw | Water/Dark | young draconic gator that looks like a dark mossy log: bark-textured back, swept-back horns, a frill of sawgrass-blade spines, a pool of violet shadow clinging to its belly and tail, glowing marsh-fire eyes, low lurking pose, whole body visible, floating on background |
| 99 | Gladewyrm | Dark/Dragon | regal ancient dragon-crocodile king: a crown crest of curved horns, a long mane of sawgrass blades, sail-like fins along its spine, dark scales with glowing green seams like old runes, marsh-fire eyes, shadow drifting from its jaws, majestic and menacing |
| 102 | Keenling | Flying/Water | brown wading chick speckled with glowing white star spots, a long curved probing bill |
| 103 | Wailstilt | Flying/Ghost | ghostly wading bird with ragged smoky wings, a wisp tail, hollow glowing eyes, long curved bill |
| 104 | Spinskim | Bug/Water | whirligig beetle with split eyes (one pair on top, one below), a spiral-patterned shell, ripple rings around it drawn as solid blue |
| 107 | Knocklet | Normal/Flying | black-and-white chick with a tiny red streak and a beak shaped like a drill bit |
| 108 | Sapdrill | Flying/Grass | woodpecker bird (not a bug) with a spiral drill beak, leaf-green wing patch, amber sap gems in its red crest |
| 109 | Siltbarb | Water/Dark | whiskered fish with long faintly glowing barbels, eyes hidden under a brow ridge, tea-brown smoky fins |
| 110 | Blackbarb | Water/Dark | black catfish with fin spines like wasp stingers and glowing whisker tips |
| 113 | Shoalsnap | Ground/Water | huge turtle with a jagged rock-ridge shell, beaked jaws open, a glowing pink worm-lure tongue |
| 114 | Knotling | Dark | young python with knot-shaped shadow patterns, glowing eyes, coiled in a loose knot |
| 115 | Gladecoil | Dark/Poison | giant constrictor with a hood-like frill and toxic violet diamond patterns |
| 118 | Spoonlet | Flying/Water | pale pink puffball creature on two thin stilt legs with a big flat spoon-shaped bill, a crest of curled shrimp-tail feathers, tiny stub wings; NOT a realistic bird chick |
| 119 | Pinkspoon | Flying/Water | elegant pink wading creature with a branching coral antler crest, wings of fanned coral plates, a glowing flat spoon bill, long stilt legs; NOT a realistic spoonbill |
| 120 | Shadekit | Dark | spotted kitten with palmetto-frond-shaped ears and shadow spots that drift off its fur |
| 121 | Gladeprowl | Dark | panther with a mane of shadow, glowing rosette spots, a smoke-wisp tail tip |
| 122 | Cleatling | Water/Steel | small crab whose grown steel shell has two horn-like prongs like a dock cleat, rope-like tendrils on its legs, barnacles. NOT an object |
| 123 | Docklurk | Water/Steel | big plated lurker whose back is a row of plank-shaped steel plates like a dock, a hidden wide mouth with steel teeth, stubby legs. A creature, NOT a dock |
| 124 | Gossipet | Normal/Flying | bright green parrot chick with a big puffed-out throat sac that glows soft cream, short ruffled crest feathers, curious eyes |
| 125 | Mimicaw | Normal/Flying | large parrot with a huge flared ruff of feathers around its head like a frilled lizard, mirror-sheen wing feathers, multicolour crest |
| 126 | Surfmole | Ground/Water | small mole-crab with a smooth flat oval shell with one fin ridge down its middle, digging claws, feathery antennae |
| 127 | Zebraling | Bug | striped caterpillar with spiky passionflower-tendril horns |
| 128 | Silkcase | Bug | hanging chrysalis with gold rivet spots arranged like clockwork and a sleepy face |
| 129 | Stormwing | Bug/Flying | butterfly with long striped wings with lightning-shaped edges and a hurricane-eye swirl on each wing |
| 130 | Spearneck | Water/Flying | serpentine water-bird creature with an extremely long scaled snake-like neck coiled in an S, a spearhead-shaped bill, fin-like wings with wave stripes, a finned tail; NOT a realistic bird |
| 131 | Forkite | Flying | black-and-white raptor with a forked tail like two blades and diamond kite patterns on its wings |
| 132 | Gapelet | Poison | banded young snake with a glowing lure tail tip |
| 133 | Gapefang | Poison/Water | snake with a glowing cotton-white mouth, fin-like hood, toxic dripping fangs |
| 134 | Maskit | Normal/Dark | masked kit with a mask of living shadow, hand-like paws, a ringed tail |
| 135 | Ringbandit | Normal/Dark | bandit beast with a shadow-cloak tail of glowing rings and lockpick-like claws |
| 136 | Keyfawn | Normal/Fairy | tiny fawn-like fairy creature with oversized leaf-shaped ears, a glowing keyhole-shaped mark on its forehead, sea-glass sparkle spots, a fluffy cloud-like tail, tiny hooves; NOT a realistic deer |
| 137 | Keystag | Normal/Fairy | tiny stag with velvet antlers shaped like old keys and dotted with blossoms, sea-glass eyes |
| 138 | Chickspur | Fighting | scrappy chick with blade-like spurs and a headband-shaped crest |
| 139 | Crowbrawl | Fighting/Flying | rooster brawler with wing feathers bunched like boxing gloves, a flame-mohawk comb, blade spurs |
| 140 | Conchlet | Water/Rock | small conch with a rock-spiked spiral shell, eyes on stalks, a claw-like foot |
| 141 | Queenconch | Water/Rock | large spiral conch snail with a crown of tall spikes on its shell, a glowing pink shell opening, stern eyes on stalks |
| 142 | Corsawing | Flying/Dark | dark seabird with a big red balloon-like throat pouch, ragged black wings with holes like torn sails, a hooked beak, a white mask-shaped marking on its face feathers |
| 143 | Glintfry | Water | silvery fry with mirror scales and bubble gills |
| 144 | Leapscale | Water | tarpon-like fish with huge mirror-plate scales and a crown-shaped dorsal fin |
| 147 | Coinclaw | Steel/Water | hermit crab whose shell is grown from fused gold coin plates, metal-plated claws |
| 148 | Hoardclaw | Steel/Water | big crab whose back is a mound of fused coin plates and gem studs, heavy plated claws |
| 149 | Beakfin | Water | parrotfish with a beak, geometric rainbow scales, a crest fin |
| 150 | Riglet | Electric/Steel | small beetle-like creature with steel girder plating on its back, a radio-mast antenna, tread-like legs. A creature, NOT a tower or machine |
| 151 | Gantrix | Electric/Steel | tall praying-mantis insect with a green-grey exoskeleton, riveted steel plates grown over its forelimbs, glowing blue coil-like joints, fierce insect face with mandibles |
| 152 | Junksat | Steel/Flying | bird-like creature with metal wings plated like solar panels grown from its body, a dish-shaped crest, a blinking antenna. A creature, NOT a satellite |
| 153 | Frostcask | Ice/Steel | round creature with a frost-crusted banded steel shell like a fuel tank, frost vapour venting from its back, stubby legs. A creature, NOT a tank |
| 154 | Bucketling | Steel/Ground | small mole with scoop-shaped steel claws and a plated snout. A creature, NOT a bucket |
| 155 | Dragliner | Steel/Ground | huge plated beast with a long boom-like neck ending in a steel bucket jaw, tread-plated feet. A creature, NOT a machine |
| 156 | Toothshard | Rock/Ghost | small ghostly shark fry whose body is a black fossil tooth with ghostly fins and tail, hollow eyes |
| 159 | Seankit | Psychic | kitten with a glowing third-eye gem, a twin-tipped tail that floats, crystal-ball eyes |
| 160 | Seancat | Psychic/Ghost | ghostly cat with candle-flame tail tips and a third-eye gem |
| 163 | Porchglow | Ghost | moth-like spirit whose glowing body hangs inside a cage of iron ribs it grew, like a lantern, dusty wings, hollow eyes. A creature, NOT a lantern |
| 164 | Salvoghast | Ghost/Steel | ghostly beast with iron-plated hide and a cannon-bore mouth, smoke trailing from it, eerie eyes. A creature, NOT a cannon |
| 167 | Climbgoby | Water/Fighting | small goby with a sucker belly, fists for pectoral fins, a headband-stripe |
| 170 | Whinelet | Bug/Poison | wriggling larva with a snorkel tail that glows, buzzing ripples |
| 171 | Bloodwhine | Bug/Poison | mosquito with a crimson glass-like abdomen, a rapier needle, sound-wave patterned wings |
| 173 | Palefin | Rock/Water | pale cavefish with stone plates, no eyes but glowing crystal sense pits along its body |
| 175 | Sootwing | Water/Flying | tern with soot-black wave-tipped wings, smoke-trail tail streamers, sea-foam rings around its eyes |
