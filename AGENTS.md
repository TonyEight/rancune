# Rancune

Vertical space shooter with a saved role-playing layer: one autonomous page, `index.html`, drawn in real time as an engraved manga. This file only holds what the code and `docs/` do not say. Start with `docs/ARCHITECTURE.md`, which gives the modules, the reasons behind them and where to change what.

## Commands

- Build the page: `npm run build`. Never edit `index.html` by hand, change `src/`.
- Quick check, 10 seconds: `npm test`. One test: `node --test --test-name-pattern="part of its name" tests/rules.test.mjs`.
- Whole journeys in a browser, under a minute each: `npm run test:e2e`, `npm run test:a11y` (every menu). One journey: `node tests/e2e.mjs "part of its name"`. Run them one after the other: both need the processor.
- Difficulty: `npm run test:bots -- 24 [fight or all] [tale, fair, cruel or dawnless]` plays with three robots and prints how they end.
- Play: `npm start`, then the address shown.
- Models: `npm run sculpt` rebuilds `src/models/models.bin` (Python with numpy, scipy, scikit-image and fast-simplification).

## Done means

- Code: build, then the three suites pass. Documentation alone: `npm test` passes.
- Rules or numbers: the robots were run before and after, the change was compared, and the table of `docs/EQUILIBRAGE.md` was updated.
- Story: what the player says has a cost on both sides, and `docs/RECIT.md` still tells the truth.
- Delivery: the steps of `docs/LIVRAISON.md` were followed.
- Picture: the changed moment was looked at, on a computer and at phone size, not only the resting screen.
- Docs: `README.md`, `docs/` and `CHANGELOG.md` are updated in the same commit and describe the present state.
- Until the player has the version in hand, say "ready", not "done".
- Report what was not tried: Firefox, Safari, a real phone, real speed, the sound heard by a person.

## Traps

- A machine without a graphics card draws one picture in about half a second. It says nothing about speed on a phone, and three drawn pages at once make every test time out: the journeys therefore receive the 3D orders without carrying them out.
- `src/js/world.js` and what it imports never touch the screen, the clock or `Math.random`. The day one of them does, replays and robots lie.
- `src/js/director.js` reads the fight and never changes it. Its own chance is `Math.random`, on purpose.
- A new effect must stay legible: enemy shots are drawn after the ink, red with a black outline whatever the colour of the night. Keep them there.
- A line of dialogue that describes a rule ("cut the one who stretches the threads") must be true in the rules: nothing checks it.
- A change of shape in the save needs its conversion in `save.js` and a test on a save of the former version: a game in progress is never lost.
- Impact pictures go through `strike()`, which allows three bright ones per second at most. Never flash the screen another way.
- The build refuses a page over 4 MB. Make room first; raising the limit is the owner's decision.
- Prettier breaks `src/index.html`: format with `npx prettier@3 --write` on scripts and styles only.

## Settled decisions

Reopen one only for a new fact, and name that fact.

- The world of Rancune is its own: names, characters and drawings are ours. The manga that inspired it gives a tone, never an element.
- Only the technical structure comes from Heure de perm, nothing of its story or its look.
- The weight limit of Heure de perm (310 KB) does not apply here: the owner asked to raise it for this game.
- Adults, grief and debt: no jokes for children, no comic onomatopoeia.
- The story is about a lie, not about good and evil: no moral label, no visible morality score, no character who is simply right.
- Difficulty never closes a place, a rite or an ending.
- Everything is drawn and synthesised by the page: no image and no audio file. It is what keeps the picture in one hand and the weight low.
- No runtime dependency, no request to any other site, no account, no measurement of the player.
- The version number is computed at each commit by `hooks/pre-commit`, from the share of code changed since `origin/main`: never write it by hand. `npm install` enables the hook.

## Git

- Small change: commit on `main`. Larger subject: a branch named after it, such as `feat/antares`, merged then deleted.
- No branch named after a tool, a model or a session, even as a backup.
- Author and committer are the owner. No `Co-Authored-By`, no session link, no mention of an AI, in commits, pull requests or releases.
- Message in English: `type(scope): summary`, a blank line, then `-` bullets separated by blank lines that explain what changes and why.
- Push to `main` when the owner has asked for the result, after saying so. If a push is refused, stop and report it. No pull request unless asked.
- No amend, no force push, no history rewrite.

## Working with the owner

- Transparency, sobriety, no over-engineering: they apply to the method as much as to the result. When a step breaks one, say so and correct it.
- The owner expects a game that impresses, not a demonstration of technique. Judge a change by what the player feels.
- An objection to one point changes that point, not the whole plan.
- Answer in plain French, the answer first, and what it changes for the player. State a fact about the code only after opening the file, and cite it.
- The owner has no copy of the repository. Show results with an online address, one self-contained file or images.
- Do everything possible here, then list once what only the owner can do. Never ask for a passphrase, a code or a key.

## Writing

- Comments in English: `tests/documentation.test.mjs` requires a description per module and JSDoc with every parameter. Explain the reason, not the line.
- Interface and documentation in French, for people who do not code: straight quotes, simple hyphen, "et" in full, no needless capitals. The company is written "GREEN Conseil".
- Accessibility and sobriety results are self-assessed: say so, and give what is missing.

Add a line here when the same correction comes twice, or for a trap the code does not show. Remove it when it stops being true.
