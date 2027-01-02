# R4NCūN3

Vertical space shooter with a saved role-playing layer: one autonomous page, `index.html`, drawn in real time as an engraved manga. This file only holds what the code and `docs/` do not say. Start with `docs/ARCHITECTURE.md`, which gives the modules, the reasons behind them and where to change what.

## Commands

- Build the page: `npm run build`. Never edit `index.html` by hand, change `src/`.
- Quick check, 10 seconds: `npm test`. One test: `node --test --test-name-pattern="part of its name" tests/rules.test.mjs`.
- Whole journeys in a browser, two minutes each: `npm run test:e2e`, `npm run test:a11y` (every menu). One journey: `node tests/e2e.mjs "part of its name"`. After a failure, run that one again, not the whole suite: the owner asked for it. Run them one after the other: both need the processor.
- Difficulty: `npm run test:bots -- 24 [fight or all] [tale, fair, cruel or dawnless]` plays with three robots and prints how they end.
- Survival: `npm run test:survival -- 50` plays it with the three robots, and `npm run test:survival -- 40 perks` weighs each reinforcement, and `npm run test:survival -- 20 pilots` tells how each weapon plays.
- Crossing: `node tests/ferry.mjs 20 fair` plays whole nights, once without caring for the ferry and once with care; `pilots` or `register` after the level for the four weapons or the register.
- Sky: `npm run test:crowd` counts the enemies hidden behind another one in every fight.
- Play: `npm start`, then the address shown.
- Icon: `node tools/icons.mjs` after a change of `src/js/mark.js`. Letters of the title and font of the names: `python3 tools/lettering.py` (needs numpy, shapely, fonttools, brotli), then the icon; never `src/js/lettering.js` or `lame.woff2` by hand.
- Art book and pictures of the README: `node tools/artbook.mjs [part of a name]` after a change of the picture, then look at every plate. Fonts: `tools/fonts.py`, only for a missing letter.
- Music: `node tools/music.mjs folder [name]` writes each theme of `src/js/scores.js` as an mp3 and counts the clipped samples (`CHROMIUM_PATH` when the browser of Playwright is missing).
- Enemies, ships, limbs, walls, matters, smoke, fire and water: `MAKEHUMAN=folder PYTHON=python npm run forge -- [work folder]` with `bpy` (Blender 5) rebuilds `forge.bin` and `textures.bin`, about three quarters of an hour. One body alone: `python tools/forge/foes.py folder bell`, then `python tools/forge/pack.py folder`, which keeps the rest. Mantaflow is broken in the module of Blender until `tools/forge/fluid.py` repairs it: import it first.
- Strokes of the engraver: `python tools/forge/engrave.py` (numpy, scipy, pillow, libigl, opencv-python-headless) engraves every body again in a few seconds, without Blender. `pack.py` calls it.
- People, hair and coats: `MAKEHUMAN=folder npm run people -- [name]` (Python with numpy, scipy, scikit-image, fast-simplification and `bpy`, which is Blender, and a clone of MakeHuman). Never run code from that clone, only its data are read.

## Done means

- Code: build, then the three suites pass. Documentation alone: `npm test` passes.
- Rules or numbers: the robots were run before and after, the change was compared, and the table of `docs/EQUILIBRAGE.md` was updated.
- Story: what the player says has a cost on both sides, and `docs/SCENARIO.md` still tells the truth. After any change of text, run `npm run script`: it writes `docs/SCRIPT.md` from the code.
- Thread of the story: the answer of each night is said in a scene that every player sees (`main: true`, or in front of the star). `tests/thread.test.mjs` listens to 3 000 games: add a rule to it when a line leans on a new fact.
- A new place: its page in `src/js/pages.js`, its call in `src/js/calls.js`, and its fact in `FACTS` when the plot moves.
- Delivery: the steps of `docs/LIVRAISON.md` were followed.
- Picture: the changed moment was looked at, on a computer and at phone size, not only the resting screen.
- Docs: `README.md`, `docs/` and `CHANGELOG.md` are updated in the same commit and describe the present state.
- Until the player has the version in hand, say "ready", not "done".
- Report what was not tried: Firefox, Safari, a real phone, real speed, the sound heard by a person.

## Traps

- Whatever listens to a fight goes through `relay()` (`relay.js`): an error in a sound once left the events in the list, and the same blow came back for ever. `node` tests never hear a sound: the real one refuses a number that is not finite.
- A machine without a graphics card draws one picture in about half a second. It says nothing about speed on a phone, and three drawn pages at once make every test time out: the journeys therefore receive the 3D orders without carrying them out.
- `src/js/world.js` and what it imports never touch the screen, the clock or `Math.random`. The day one of them does, replays and robots lie.
- `src/js/director.js` reads the fight and never changes it. Its own chance is `Math.random`, on purpose.
- A new effect must stay legible: enemy shots are drawn after the ink, red with a black outline whatever the colour of the night. Keep them there.
- The colour of a place belongs to `airs.js`, the matter of a body to `pigments.js`. If a new colour does not show in the game, look at the ink program first: it once turned every colour into black and bone.
- Red cuts across a picture are for screens without danger only.
- The limbs of a star are enemies of kind `limb`: a table indexed by kind must know them. `tests/director.test.mjs` plays every fight in front of a blank stage to catch it.
- A line of dialogue that describes a rule ("cut the one who stretches the threads") must be true in the rules: nothing checks it.
- A change of shape in the save needs its conversion in `save.js` and a test on a save of the former version: a game in progress is never lost.
- Every push needs a new title at the head of `CHANGELOG.md`, documentation included: the hook only renumbers a title that is not on `origin/main` yet. Run `npm test` before pushing, it checks the number.
- The day exchanges ink and paper: a colour written by hand in the style sheet disappears there. Use the variables.
- A list that can be taller than a small phone is never centred with `justify-content`: its top becomes unreachable.
- A new attack needs its name and its answer in `causes.js`, and its danger or shot must carry `from`: the screen of the defeat reads them.
- A rule about needles must hold for the four weapons (`arms.js`). `w.shots` is empty for three pilots out of four: ask `wound()` or the marks, never the needles.
- Whoever stays out of reach of a short blade locks the survival of Nova. After any change of the places of the enemies, play `npm run test:survival -- 20 pilots nova`.
- A phone held upright shows ten units across. After a change of size, of weapon or of effect, look at a crowded fight at phone size: the needles of the player once hid more than the enemies did. `r` (what is hit) and `size` (what is drawn) of an enemy change together.
- The challenge of the day reads `GUEST` in `daily.js`, never the save: one value of the player in it, and two players no longer have the same sky.
- `windup()` in `counter.js` is the only source of the moment before an attack: the drawing and the counter both read it. A new enemy needs its line in `WINDS`, and a danger it announces needs `by: its id`, or the counter leaves the danger behind. It also needs its spoil in `LEFT` (`spoils.js`) with a drawing in `glyphs.js`, and its first night: a new enemy comes alone the first time (`alone` in `fights.js`), then among others.
- An enemy sent again and again by a turn of the place needs `stray: true`, or the beat waits for ever for an empty sky.
- Each place has three acts (`place` in `fights.js`): a turn in the second one, a breath between them, and a new enemy alone the first time. `tests/battle.test.mjs` plays all of them.
- A bench or a plate that draws only some images must still draw the one where `look.keep` is true, or the sky that breaks has nothing to show.
- During the scene of a power the director holds back the events of the rules (`withhold`) and lets them out at the blow. Whatever listens to the fight reads what `watch()` gives back, never `w.events`, or it speaks before the picture does. `tests/cinema.test.mjs` checks that each one comes out once.
- A screen that has a way back marks its button with `data-back`: the gesture of the phone and the escape key press it (`back.js`). Without the mark, a gesture made twice leaves the game.
- A key that leaves a flight without danger must be stopped (`preventDefault`): the same press would reach the button that started it, once back.
- A rule that hurts, pays or drops something must know `w.drill`, the flight without danger.
- The state of the spoils is `w.boons` (steps from 0 to 3) and `w.clock`: read them with `worn()`, `stepOf()` and `isWhole()`, never one by one.
- The lights of a flight (`#radio .light`) are buttons that only the keyboard presses: a ship chooses by staying in them. In a journey, use `light()` of `tests/browser.mjs`, which waits for the choice. PHOTOS draws for real and makes a journey ten times slower.
- `save.waiting` and `save.aside` hold whole stories: whoever cleans or reads the save goes through `stories()` and `treasures()` (`reopen.js`).
- Everybody on the ferry is counted: whoever leaves a list of `crossing.js` or `boat.js` must enter another one.
- The giant star (`giant.js`) and her nerves are in `STARS`, not in `KINDS`: a table indexed by kind must know `nerve` and `stayed`.
- Impact pictures go through `strike()`, which allows three bright ones per second at most. Never flash the screen another way.
- A body that wears a picture has no normals in `forge.bin`: only the sign of their depth is kept. A new body needs its name in `FOES` or `SMALL` of `pack.py`. The first two bytes of these normals carry the joints of the eight bodies of `joints.js`, and must stay empty for the others: `tools/forge/joints.py` writes them, under the same names.
- `brick()` of `tools/forge/flesh.py` takes one centre and one size: to bend a shape, bend the point instead.
- `MUSCLES` in `faces.js` and in `tools/people.py` have the same order. The hairline is written twice, in `faces.js` and in `Dummy.line` of `tools/wardrobe.py`: change both.
- The paint of a face is placed on the average face (`vRest`), not on the person: a mark drawn from someone's own shape slides on the others.
- Ink strokes on skin are straight and all go the same way: bent or level, they read as wrinkles and age the face. Strokes in the shadow of a face were tried on 01/01/2027: the owner saw scratches. Hair and clothes carry them, never skin.
- Blending is off while faces are drawn: the alpha of their colour carries the matter for the ink.
- The site serves only the files named in `_config.yml`: a new file that the game loads must be added there, or it answers 404 online while it works here.
- The build refuses a page over 7.5 MB. Make room first; raising the limit is the owner's decision. Finer reliefs cost much and show little: spend the weight on the outline of the bodies.
- Prettier breaks `src/index.html`: format with `npx prettier@3 --write` on scripts and styles only.

## Settled decisions

Reopen one only for a new fact, and name that fact.

- The name is written R4NCūN3, exact case. The repository, the files and the key of the save keep `rancune`: renaming the key would lose every game.
- Letters, 02/01/2027: the owner wanted the writing of the title stronger and everywhere. The font `Lame`, cut by the same tool, is for names and shouts only (modes, screens, places, stars, powers); sentences, answers and questions stay in Shippori and Barlow, or they become slow to read.
- Home screen, 02/01/2027: the ship is seen whole on a common phone held upright; under 600 pixels high, the menu still covers its tail. The modes stay in one low block, and a piece of news takes the place of the motto, never of the ship.
- Links between scenes, 30/12/2026: the owner still found the story hard to follow. `links.js` holds a legend in four pictures, what happened the night before and who each star is; `calls.js` says why one goes to each place. It repeats, it never carries a new fact. The fifth star stays unnamed.
- Story in flight, 02/01/2027: the owner played more survival than story, found it flat and skipped the dialogues. The city is the map and the radio calls: two places compete, the one left alone changes (`calls.js`). Voices speak in flight, never under fire, and a choice is a light to fly into. Faces stay for the opening, the revelation (`REVEALED` in `voyage.js`) and the star. No place is only read: four gestures, no more (`passage.js`), because twenty games would be twenty rules. Each place lends a reinforcement for the night. Never add text to explain. Reading is half of what it was: eight lines at most for a place.
- Starting again, 02/01/2027: the night or the whole story, from the settings, and the story in progress waits (`reopen.js`, three at most). Survival, records, settings and books stay. Erasing everything is a separate button.
- Story, 27/12/2026: the plot must be clear first. One new fact per scene, in plain words, then the emotion. The owner found the former version confusing.
- The last two nights and the false end are a surprise: README, manifest and announcements never mention them.
- The world of the game is its own: names, characters and drawings are ours. The manga that inspired it gives a tone, never an element.
- Only the technical structure comes from Heure de perm, nothing of its story or its look.
- The weight limit of Heure de perm (310 KB) does not apply here: the owner asked to raise it for this game.
- Adults, grief and debt: no jokes for children, no comic onomatopoeia.
- The story is about a lie, not about good and evil: no moral label, no visible morality score, no character who is simply right.
- Difficulty never closes a place, a rite or an ending.
- One gesture in a fight, 27/12/2026: the thumb put back strikes with three marks, pierces with less. It replaces the dodge by a flick, which the owner found rare in this kind of game and badly placed. Never add a second gesture for it on a touch screen.
- Powers on a phone, 31/12/2026: raising the thumb is an order in itself, so a button that needs a raised thumb asks for two orders at once. The owner settled it: rites and eye in one column on a touch screen, on the side chosen in the settings, for the thumb that does not fly. For one hand, a raised thumb still flies and fires for `GRACE` seconds, then a thumb that stays on a button flies from there. Refused by the owner: a power called by where the ship or the thumb goes, because one flies there to shoot. `call()` in `controls.js` is the only way in for a button of the fight.
- Fly into the circle, 29/12/2026: the owner kept missing the riposte, because the thumb is already on the glass and lifting it freezes time. Flying at an enemy that is about to attack, or at a door, now launches the ship by itself, whatever the marks. The pale circle means a riposte and nothing else, the crack of light belongs to doors, the green ring to an open enemy, which is safe to touch. Right click and shift pierce at any time: two shortcuts that the owner accepted on 29/12/2026, for the computer only.
- Signs of the riposte, 29/12/2026: the owner could not tell a riposte from a breakthrough. A crack of light means "fly here"; gold cuts an attack, white goes through a door; four hooks close at the right distance. Gold belongs to the riposte, pale to the breakthrough, in the drawing, the sound and the words. Shape carries the meaning as much as colour. The clear ring cut in three still means a marked enemy.
- Beginning, 01/01/2027: a fall of half a minute comes first, two years earlier, without danger and without saying who flies. It reopens the decision of 28/12/2026, whose rest stands: one scene of about a minute (fourteen lines and 210 words at most), then the five gestures learnt by making them. The rest of the prologue comes in pieces of six lines at most between two moments of play. The owner found twenty-five lines in a row far too long, then six lines too brutal: each thing needs its cause, and a character is seen arriving before speaking.
- Breakthrough, 28/12/2026: the direction of the movement decides, and the automatic target only serves whoever does not move.
- Powers, 28/12/2026: one card for all of them, in `cards.js` (effect, how much, when). The notebook never shows what is left to find.
- Music, 01/01/2027: some instruments wait for a gesture, and each star has a chorus after two empty beats. The fight never follows the beat: the band chosen must not change the difficulty. The notes do not move.
- Music, 28/12/2026: one theme per star, sixty seconds at least without a repeat, and the next part comes with a wave or a phase. The owner found a loop of fifteen seconds monotonous.
- Calm hunger, 29/12/2026: the hold is the fuel of the dark powers, so no shard, relic or oath empties it by itself. The shard of the owner did, and closed those powers.
- Bands, 29/12/2026: the player chooses who plays, first version, Shatta Bouyon, Drill, Reggae or Soca, at the request of the owner. Snares and basses of the other bands are tuned on D, and their bass stays between 49 and 92 Hz: lower, a phone gives nothing. Mix, 29/12/2026: kick and bass stay dry and in the middle, the kick ducks the bass, nothing low enters the rooms. The seats are in `desk.js`. The notes and the rhythm of the first version do not change. The melodies stay the same to the note, and the first version is the one of the story.
- Look, 27/12/2026: painted colours under ink, several airs in one night, faces that act. The owner found the former picture monotonous and the bone ship soft.
- Bodies, 30/12/2026: the owner asked for sharper and more realistic enemies, ships, people and cities, made with Blender. Fine sculptures are engraved on light ones, and the page may weigh 7.5 MB for it. The silhouettes, the names and the faces do not change.
- Light, 30/12/2026: the owner saw no difference after finer sculptures, then approved realistic faces. Skin, hair, ships, limbs, stars and, at the owner's request, enemies have a soft light, their own relief and hardly any ink. The city follows since 31/12/2026: small parts wear a plain tone, never a picture, which made their edges look ragged. Judge a change of the picture at the size of a phone, in a real scene, before spending weight on details. Ink stays for shots, outlines and impacts.
- Engraving, 01/01/2027: reopens the last sentence above, because the owner asked the production chain to lift everything at once. One pen for all, `engrave()` and `rows()` in `shaders.js`, led by the light of the moment: bodies, ships, limbs, stars, city, sky, hair, clothes. Change it there, never for one family alone. Skin stays out.
- Ships, 28/12/2026: each one is built on what its pilot has lost, and the hull of Ilan carries every decision of the player. Recognisable by its black shape alone.
- Limbs, 28/12/2026: three per star, one attack each. Cutting removes the attack, flying through grafts it until the next wound. One graft at a time, no new gesture. An ally cannot be hurt.
- Dark powers, 29/12/2026: the hold is a fuel. The higher it is, the deeper the power, and calling it empties it: the player waits for enough, never for a hundred. Four degrees for each pilot (murmur, reverse, closed sky, bare sky), learnt with the stars beaten. The owner missed the feeling of a power that goes further than its limit.
- Scenes of the powers, 31/12/2026: the owner found the dark power weaker on screen than a strike. Order of strength: rite, strike, dark power, sky. A scene before the blow grows with the degree, is played in full once per fight, then in short, and each enemy gets its own blow. All pilots and stars at the same level, never one alone. The first two degrees end on a burst of their own (`CROWNS` in `heavens.js`), because an ordinary strike looked as strong; it is gone when the fight comes back. Nothing is copied from the games that gave the idea.
- Fury, 02/01/2027: the owner still found the powers too weak at their last degree, for all the effort they ask, and asked for violence, rewards, chains and sound. Under one's own sky (degrees 3 and 4) the player acts: everybody is marked, strikes follow each other, a count climbs by three steps, the same eye brings the sky down, and the fall pays. Same gestures as everywhere, nothing new to learn. The bare sky no longer empties the reserve. The picture itself breaks, in one way for each pilot (`ruin.js`). No graphics library: the ink program does it, and the page stays under 7.5 MB.
- Eye of the button, 31/12/2026: the owner accepted red outside danger for this eye only, because it is the eye of the title.
- Skies of the stars, 29/12/2026: each one is a precise night with one law in one sentence, two seconds to read it, and always three ways out: follow the law, cut the knot, answer with one's own sky or reverse. A new power or sky comes with its origin in `docs/LORE.md`. The notebook gives no sheet for the last star.
- Spoils, 02/01/2027: replaces the limit of three effects. Different ones add up, the same one goes up to three steps, one clock holds them all (a pickup or a riposte fills it), a wound takes half. One spoil per strike, two steps when strong. A point changes the weapon, a shield the hull, a drop the wake (`regalia.js`), each step can be told by eye, and the three together transform the ship. Never red, always under the enemy shots. The owner asked for something hard won, that lasts and can be lost. Masks and horned ones stay under 35 % of the ordinary enemies.
- Figure, 01/01/2027: an enclosed enemy counts as a mark and gives reserve back. Double damage inside was measured and refused: it rewarded five marks in any case.
- Defeat, 01/01/2027: resume, pay Algol, or let the night end without the player, who always chooses. Never the third one in front of a star, nor in the places that carry the thread.
- Crossing, 01/01/2027: a third way after the third star, apart from the story. Its people belong to nobody's past. Nothing is sent by its link except the night itself. Killing the one who aims only changes who aims: a riposte or a figure protects.
- Fights, 28/12/2026: two thirds of a game, 1 min 45 for a place and 2 min 15 for a star. The length comes from what happens, never from the life of ordinary enemies. The owner wants fights that make you want another one.
- Survival, 28/12/2026: no dialogue, two touches to start, only what the game has already shown, and nothing that goes to the story or comes from it except the powers. No measurement leaves the device: records stay in the save.
- Points, 31/12/2026: the owner asked for a multiplier. It counts different gestures, eight seconds each, and lives in `interest.js`. Only the survival and the challenge of the day have points, and points never change a fight. The story keeps its ranks. A new gesture that counts needs its line in `GESTURES`.
- Preparation of the survival, 29/12/2026: the ship is never covered, because it is what the player chooses. One tab at a time (pilot, rites, shards, paint), and what does not change the ship stays on the last lines. The rules open by themselves once.
- Menus, 31/12/2026: settings, notebook and "how to play" are cut into tabs (`tabbed()` in `panels.js`) that hold on about one phone screen each, five names at most so that they fit in 320 pixels. The settings only show the hands that the device has.
- Pilots, 28/12/2026: four weapons that fire by themselves, one gesture for all. Nova, Suri and the Watcher only fly in survival, once met in the story. In the story the hull of Ilan carries his decisions and never a paint.
- Sizes, 29/12/2026: the owner played on a phone and found the sky too full. Hull, stars and big enemies lost 18 %, the others 13 %, and the needles fade on their way. Enemy shots keep their size. Since 01/01/2027, a star alone fills the sky at her last act, with fewer shots: her globe may be three times larger, her limbs never more than that, they turn smooth.
- Speed of the game, 29/12/2026: one setting, 70 to 100 %, that makes fewer steps and never changes the rules. The hand keeps its speed, the challenge of the day ignores it, a record of survival tells it.
- Ranks, 28/12/2026: ripostes, true strikes and wounds, never the time. In front of a star the rank waits in the notebook, because the story speaks first. A fight played again changes its rank and nothing else.
- Challenge of the day, 28/12/2026: no server and no ranking. The date of the device chooses the sky, and the picture leaves only if the player shares it.
- The art book never shows the last two nights: no `ash` nor `noon` air, no spoil of an enemy that only lives there.
- Faces, 27/12/2026: the heads start from MakeHuman (public domain, CC0) and are prepared in Blender, at the request of the owner, who found the ones sculpted by formulas erratic and Nova not feminine. Real proportions first, then one exaggerated feature per person. Only its data, never its code (AGPL). The features approved in 3.4.0 stay the reference; their light is the realistic one of 30/12/2026.
- Everything is drawn and synthesised by the page. No audio file, and the only pictures are matters and simulations made here with Blender (`textures.bin`), since 28/12/2026, at the request of the owner.
- No runtime dependency, no measurement of the player, no compulsory account. One other site is allowed since 27/12/2026, at the request of the owner: the Google Drive of the player, only if `site.json` carries an identifier and only when the player asks. Never a server of ours, never a wider right than `drive.appdata`, never a client secret in the repository.
- The version number is computed at each commit by `hooks/pre-commit`, from the share of code changed since `origin/main`: never write it by hand. Under 1 % the last number moves, because the owner saw small changes announced as novelties (29/12/2026). `npm install` enables the hook.

## Git

- Small change: commit on `main`. Larger subject: a branch named after it, such as `feat/antares`, merged then deleted.
- No branch named after a tool, a model or a session, even as a backup.
- Author and committer are the owner, with the masked address of GitHub (`4404049+TonyEight@users.noreply.github.com`), never another one: the repository is public. No `Co-Authored-By`, no session link, no mention of an AI, in commits, pull requests or releases.
- Message in English: `type(scope): summary`, a blank line, then `-` bullets separated by blank lines that explain what changes and why.
- Push to `main` when the owner has asked for the result, after saying so. If a push is refused, stop and report it. No pull request unless asked.
- No amend, no force push, no history rewrite.

## Working with the owner

- Transparency, sobriety, no over-engineering: they apply to the method as much as to the result. When a step breaks one, say so and correct it.
- The owner expects a game that impresses, not a demonstration of technique. Judge a change by what the player feels.
- Improve a subject everywhere at once, by small steps, rather than one boss or one screen after the other.
- An objection to one point changes that point, not the whole plan.
- Answer in plain French, the answer first, and what it changes for the player. State a fact about the code only after opening the file, and cite it.
- The owner has no copy of the repository. Show results with an online address, one self-contained file or images.
- Do everything possible here, then list once what only the owner can do. Never ask for a passphrase, a code or a key.

## Writing

- Comments in English: `tests/documentation.test.mjs` requires a description per module and JSDoc with every parameter. Explain the reason, not the line.
- Interface and documentation in French, for people who do not code: straight quotes, simple hyphen, "et" in full, no needless capitals. The company is written "GREEN Conseil".
- Accessibility and sobriety results are self-assessed: say so, and give what is missing.

Add a line here when the same correction comes twice, or for a trap the code does not show. Remove it when it stops being true.
