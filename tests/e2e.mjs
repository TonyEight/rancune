/** Whole journeys in a real browser: from the first launch to an ending. PHOTOS=folder keeps pictures. */
import { dayOf, newDaily } from "../src/js/daily.js";
import { newRun } from "../src/js/survival.js";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { NIGHTS } from "../src/js/nights.js";
import { fromCode } from "../src/js/save.js";
import { EDGE } from "../src/js/world.js";
import { address, alone, city, close, light, menu, open, problems, saved, screen, skipTo, through } from "./browser.mjs";
import { serve } from "./serve.mjs";

const photo = async (page, name) => process.env.PHOTOS && page.screenshot({ path: `${process.env.PHOTOS}/${name}.png` });
const reads = (page, selector) => page.locator(selector).first().innerText();
const kept = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("rancune")));
/** Words that only a programming mistake writes. */
const clean = async (page) => assert.doesNotMatch(await page.locator("body").innerText(), /\bundefined\b|\bnull\b|\bNaN\b|\[object/);
const click = (page, name) => page.getByRole("button", { name }).click();

/** A pilot strong enough to win without skill: the journey checks the path, the robots check the fight. */
const strong = (more) =>
  saved((s) => {
    Object.assign(s, { step: "map" });
    Object.assign(s.hero, {
      level: 30,
      qualities: { power: 10, rate: 10, reflex: 10, will: 10 },
      rites: { swarm: 1, grasp: 1 },
      slots: [3, 3],
      worn: ["swarm", "grasp"],
    });
    s.settings.level = "tale";
    more?.(s);
  });

/** Places that call now, without the star. */
const calls = async (page) => {
  await city(page);
  await page.locator('#radio .light:not([data-key="star"])').first().waitFor({ timeout: 40000 });
  return page.locator("#radio .light").evaluateAll((l) => l.map((e) => e.dataset.key).filter((k) => k !== "star"));
};

/** Answers the first call that leads to a fight, and goes straight to it. Gives the name of the place. */
async function battle(page, night) {
  const keys = await calls(page);
  const key = keys.find((k) => NIGHTS[night - 1].places[k].fight);
  assert.ok(key, `a fight among ${keys}`);
  await light(page, key);
  await page.locator("#radio .pass").click();
  await page.locator("#lives i").first().waitFor();
  return key;
}

/** Plays with the mouse until the fight ends: sweeps under the enemies, stops time, strikes. */
async function pilot(page, until, limit = 170) {
  const { width, height } = page.viewportSize();
  const end = Date.now() + limit * 1000;
  for (let i = 0; Date.now() < end; i++) {
    if (await page.locator(until).count()) return;
    await page.mouse.move(width * (0.5 + 0.34 * Math.sin(i * 0.5)), height * 0.78);
    if (i % 9 === 8) {
      await page.mouse.down();
      await page.waitForTimeout(500);
      await page.mouse.up();
    }
    if (i % 24 === 12) await page.keyboard.press(i % 48 === 12 ? "Digit1" : "Digit2");
    await page.waitForTimeout(110);
  }
  await photo(page, "stuck");
  throw new Error(`${until} never came`);
}

/** A hand on the game: what the thumb, the mouse and the keyboard do for the same gesture. */
async function hand(page, mode) {
  const { width, height } = page.viewportSize();
  const unit = height / 18.4;
  const wait = (ms) => page.waitForTimeout(ms);
  const { keyboard, mouse } = page;
  if (mode === "keys") {
    const hold = async (key, ms) => (await keyboard.down(key), await wait(ms), await keyboard.up(key));
    let turn = 0;
    return {
      start: () => 0,
      /** Without eyes, the keyboard sweeps the whole field, line after line. */
      async fly() {
        turn++;
        if (turn % 24 === 1) await hold("ArrowDown", 900);
        await hold(turn % 2 ? "ArrowLeft" : "ArrowRight", 800);
        await hold("ArrowUp", 130);
      },
      mark: async (k) => hold(k % 2 ? "ArrowLeft" : "ArrowRight", 800),
      strike: () => hold("Space", 900),
      async pierce() {
        await keyboard.down("ArrowUp");
        await hold("Space", 60);
        await wait(300);
        await keyboard.up("ArrowUp");
      },
      // Shift goes for the circle by itself: without eyes, the keyboard cannot line up under it.
      counter: async () => (await hold("ShiftLeft", 60), await wait(250)),
    };
  }
  const thumb = mode === "touch" && (await page.context().newCDPSession(page));
  let at = [width / 2, height * 0.77];
  let me = [0, -5];
  const send = (type) => thumb.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: at[0], y: at[1] }] });
  const fly = thumb ? () => send("touchStart") : () => mouse.up();
  const freeze = thumb ? () => send("touchEnd") : () => mouse.down();
  const go = async (x, y) => {
    if (!thumb) return mouse.move(width / 2 + x * unit, height / 2 - y * unit, { steps: 4 });
    at = [at[0] + ((x - me[0]) * unit) / 1.35, at[1] - ((y - me[1]) * unit) / 1.35];
    me = [x, y];
    await send("touchMove");
  };
  /** After a breakthrough the thumb no longer knows where the ship is: a corner of the field tells it again. */
  const settle = async () => {
    if (!thumb) return;
    await send("touchEnd");
    await wait(60);
    at = [width - 12, 250];
    await send("touchStart");
    at = [12, height - 12];
    await send("touchMove");
    await wait(120);
    me = [-EDGE.x, EDGE.low];
  };
  const flick = async () => (await freeze(), await wait(70), await fly());
  const along = (places) => async (k) => (await go(...places[k % 3]), await wait(450));
  return {
    start: fly,
    fly: along([
      [-2.6, -3.4],
      [2.7, -1.6],
      [0, -5.4],
    ]),
    mark: along([
      [-3.1, -5],
      [0, -5],
      [3.1, -5],
    ]),
    strike: async () => (await freeze(), await wait(900), await fly()),
    async pierce() {
      await settle();
      await go(0, -4.2);
      await wait(500);
      await go(0, -2.7);
      await flick();
      await wait(400);
    },
    // Up into the circle, the hand still down, then back under the enemy.
    async counter() {
      await settle();
      await go(0, -3.5);
      await wait(700);
      await go(0, 1.5);
      await wait(350);
    },
  };
}

/** From the very first launch to the first fight, by making the five gestures for real. */
async function beginning(mode) {
  const page = await open({ touch: mode === "touch", size: mode === "touch" ? [390, 780] : [1100, 760] });
  await screen(page, "warning");
  await clean(page);
  await click(page, "Réduire les éclats");
  await screen(page, "title");
  await click(page, "Comment jouer");
  await click(page, "Fermer");
  await click(page, "Signer");
  // Two years earlier: a short flight, without danger, that can be skipped.
  await page.locator("#coach .step strong", { hasText: "Vole" }).waitFor();
  assert.match(await page.locator("#coach").innerText(), /Deux ans plus tôt/);
  await photo(page, "fall");
  await click(page, /^Passer/);
  await screen(page, "dialogue");
  assert.match(await page.locator(".words .sr").textContent(), /le dernier vaisseau de Port-Sel/);
  for (let i = 0; i < 12 && !/Une étoile qui meurt/.test((await page.locator(".words .sr").textContent()) ?? ""); i++)
    await click(page, "Suite");
  // The legend comes next: what a falling star is, who stops it, and where the five of this week will fall.
  assert.match(await page.locator(".words .sr").textContent(), /Une étoile qui meurt tombe/);
  assert.equal((await reads(page, ".count")).split("/").pop().trim(), "4", "four images before the first scene");
  for (let i = 0; i < 40 && !/Port-Sel, un soir/.test((await page.locator(".words .sr").textContent()) ?? ""); i++)
    await click(page, "Suite");
  assert.match(await page.locator(".words .sr").textContent(), /Port-Sel, un soir de pluie/);
  // One touch shows the whole line, the next one goes on.
  for (let i = 0; i < 40 && !(await page.locator(".who:visible").count()); i++) await click(page, "Suite");
  assert.equal(await reads(page, ".who"), "Capella Dorn");
  assert.match(await reads(page, ".before"), /une femme en uniforme/i, "the previous line stays in sight");
  await click(page, "Réplique précédente");
  assert.match(await page.locator(".words .sr").textContent(), /une femme en uniforme/i);
  await click(page, "Relire");
  assert.match(await page.locator("dialog .log").innerText(), /Port-Sel, un soir de pluie[\s\S]*Capella Dorn/);
  await click(page, "Fermer");
  assert.equal((await reads(page, ".count")).split("/").pop().trim(), "12", "one short scene before flying");
  for (let i = 0; i < 80 && (await page.locator("#screen.dialogue").count()); i++)
    await page
      .getByRole("button", { name: "Suite" })
      .click({ timeout: 2000 })
      .catch(() => {});

  // The five gestures, in the words of the hand that plays.
  await page.locator("#coach .step").waitFor();
  await page.waitForTimeout(2500);
  if (mode === "keys") (await page.keyboard.press("ArrowUp"), await page.waitForTimeout(500));
  const player = await hand(page, mode);
  await player.start();
  const word = { touch: /pouce/i, mouse: /souris|cli/, keys: /flèche|espace/ }[mode];
  const moves = { Vole: "fly", Marque: "mark", "Fige et frappe": "strike", Perce: "pierce", Riposte: "counter" };
  const met = [];
  for (let k = 0, end = Date.now() + 240_000; Date.now() < end; k++) {
    // The words stay in the page after the flight: only its end hides them.
    if (await page.locator("#hud").isHidden()) break;
    const name = await page
      .locator("#coach .step strong")
      .textContent({ timeout: 1500 })
      .catch(() => null);
    if (!name) break;
    if (moves[name] && !met.includes(name)) {
      met.push(name);
      const how = await page
        .locator("#coach .how")
        .textContent({ timeout: 1500 })
        .catch(() => "");
      if (name !== "Marque" && how) assert.match(how, word, name);
    }
    if (moves[name]) await player[moves[name]](k);
    else await page.waitForTimeout(200);
  }
  assert.deepEqual(met, Object.keys(moves));

  await screen(page, "dialogue");
  assert.equal(await page.locator(".count").innerText(), "1 / 3");
  await skipTo(page, "choice");
  await click(page, /^Récit/);
  await skipTo(page, "dialogue");
  await click(page, "Passer");
  assert.match(await page.locator(".recap").innerText(), /rancunes/);
  await click(page, "Continuer");
  // The city is the map: one call for the thread, and the menus under the thumb.
  await city(page);
  await page.locator("#radio .light", { hasText: "L'embarcadère" }).waitFor();
  assert.equal(await page.locator("#radio .light").count(), 1, "the first call comes alone");
  await photo(page, `city-${mode}`);
  await clean(page);
  const s = await kept(page);
  assert.deepEqual([s.started, s.told, s.settings.calm, s.settings.level, s.hours, s.step], [true, 2, true, "tale", 4, "map"]);
  assert.ok(s.learned.strike > 0 && s.learned.pierce > 0 && s.learned.counter > 0, "what was learnt is known");
  await light(page, "quay");
  await page.locator("#radio .pass").click();
  await page.locator("#hud:not(.drill)").waitFor();
  assert.ok(await page.locator("#lives i").count(), "this time lives count");
  await clean(page);
}

const journeys = {
  "first launch to first fight, with the thumb": () => beginning("touch"),
  "first launch to first fight, with the mouse": () => beginning("mouse"),
  "first launch to first fight, with the keyboard": () => beginning("keys"),

  async "whoever skips everything still knows the story, and can fly again later"() {
    const page = await open();
    await screen(page, "warning");
    await click(page, "Réduire les éclats");
    await click(page, "Signer");
    await page.locator("#coach button").click();
    await screen(page, "dialogue");
    await click(page, "Passer");
    assert.match(await page.locator(".recap").innerText(), /Personne ne dira qui pilotait/);
    await click(page, "Continuer");
    await click(page, "Passer");
    assert.match(await page.locator(".recap").innerText(), /Les Veilleurs l'arrêtent en plein ciel/);
    await click(page, "Continuer");
    await click(page, "Passer");
    assert.match(await page.locator(".recap").innerText(), /sa soeur Nova/);
    await click(page, "Continuer");
    await page.locator("#coach .step").waitFor();
    await page.locator("#coach button").click();
    await screen(page, "dialogue");
    assert.equal((await kept(page)).told, 1);
    await skipTo(page, "choice");
    await click(page, /^Récit/);
    await skipTo(page, "dialogue");
    await click(page, "Passer");
    await click(page, "Continuer");
    // From the settings, then back to the same dialog, at the same place.
    await menu(page, "settings");
    await page.getByRole("tab", { name: "Gestes" }).click();
    await click(page, "Refaire le premier vol");
    await page.locator("#coach .step").waitFor();
    await page.waitForTimeout(3500);
    await page.keyboard.press("Enter");
    await page.locator("dialog", { hasText: "Sensibilité" }).waitFor();
    await clean(page);
    await click(page, "Fermer");
    await city(page);
  },

  async "a rite is tried from the notebook, and nothing of the story moves"() {
    const page = await open({
      save: saved((s) => Object.assign(s, { step: "map", place: "clinic", done: { "1.quay": 0 } })),
      size: [1000, 700],
    });
    await click(page, "Reprendre");
    await through(page, "#radio nav:not([hidden])");
    assert.ok(Object.keys((await kept(page)).hero.rites).length, "the place has given its rite");
    await menu(page, "book");
    assert.doesNotMatch(await page.locator("dialog").textContent(), /\[object/, "every sheet is drawn");
    await page.getByRole("tab", { name: "Pouvoirs" }).click();
    await page.locator("dialog summary", { hasText: "Rites" }).click();
    assert.match(await page.locator("dialog details[open] .power").first().innerText(), /Effet[\s\S]*Combien[\s\S]*Quand/);
    assert.doesNotMatch(await page.locator("dialog").innerText(), /inconnu|ligne blanche|pas vue/);
    await click(page, /^Essayer/);
    await page.locator("#coach .step").waitFor();
    await page.locator("#coach button").click();
    await page.locator("dialog details[open] .power").first().waitFor();
    await click(page, "Fermer");
    const before = await kept(page);
    await menu(page, "book");
    await click(page, "Fermer");
    await city(page);
    const after = await kept(page);
    for (const k of ["lives", "grip", "hours", "ashes", "done"]) assert.deepEqual(after[k], before[k], k);
  },

  async "a whole night is flown: calls, a fight, a gesture, a choice, then the star"() {
    const page = await open({ save: strong((s) => Object.assign(s, { told: 2 })) });
    await click(page, "Reprendre");
    await light(page, "quay");
    await through(page, "#lives i");
    await pilot(page, "#radio:not([hidden])");
    // The voices speak above the city, then the choice is a place to fly to.
    await through(page, '#radio .light[data-key="2"]');
    await photo(page, "flown-choice");
    await light(page, "2");
    const seen = [];
    for (let i = 0; i < 3; i++) {
      await through(page, "#radio nav:not([hidden])");
      const keys = await calls(page);
      assert.ok(keys.length === 1 || keys.length === 2, "one call of the thread, or two that compete");
      seen.push(keys);
      await clean(page);
      // A place without a fight when there is one: the other call is left alone.
      const calm = keys.find((k) => !NIGHTS[0].places[k].fight);
      await light(page, calm ?? keys[0]);
      if (calm) await through(page, "#radio nav:not([hidden])");
      else {
        await through(page, "#lives i");
        await pilot(page, "#radio:not([hidden])");
      }
    }
    await city(page);
    await page.locator('#radio .light[data-key="star"]').waitFor({ timeout: 40000 });
    const s = await kept(page);
    assert.deepEqual([s.hours, Object.keys(s.done).length], [0, 4]);
    assert.equal(s.missed.length, seen.filter((k) => k.length === 2).length, "each call left alone is remembered");
    assert.ok(s.aids.length > 0, "somebody has lent something");
    await light(page, "star");
    await through(page, "#lives i");
  },

  async "a dark power: the eye opens with the hold, and answers a key or the thumb"() {
    for (const touch of [false, true]) {
      const page = await open({
        save: saved((s) => Object.assign(s, { step: "map", night: 2, grip: 70, done: { "1.quay": 0 } })),
        size: touch ? [390, 780] : [1000, 700],
        touch,
      });
      await click(page, "Reprendre");
      await battle(page, 2);
      const eye = page.locator("#dark");
      await page.locator('#dark[aria-label^="Pouvoir obscur : "]').waitFor();
      await clean(page);
      // A flight begins under the thumb.
      const finger = touch && (await page.context().newCDPSession(page));
      const down = { x: 195, y: 600, id: 1 };
      if (finger) await finger.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [down] });
      await page.waitForTimeout(3000);
      if (finger) {
        const { x, y, width, height } = await eye.boundingBox();
        await finger.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [down, { x: x + width / 2, y: y + height / 2, id: 2 }],
        });
      } else await page.keyboard.press("KeyF");
      await page.locator("#turn.ultimate span").waitFor({ state: "attached" });
    }
  },

  async "powers under the other thumb, or the same one, without a strike nor a breakthrough"() {
    const page = await open({
      // Ordinary needles, so that marked enemies live long enough to freeze time.
      save: saved((s) => {
        Object.assign(s, { step: "map", night: 2, grip: 70, done: { "1.quay": 0 } });
        Object.assign(s.hero, { rites: { suture: 1, witness: 1 }, worn: ["suture", "witness"] });
        s.settings.level = "tale";
      }),
      size: [390, 780],
      touch: true,
    });
    await click(page, "Reprendre");
    await battle(page, 2);
    const rites = page.locator("#rites button");
    const eye = page.locator("#dark");
    await rites.nth(1).waitFor();

    // One column, on the side chosen in the settings, and nothing on top of anything.
    const column = async () => {
      const boxes = [];
      for (const b of [rites.nth(0), rites.nth(1), eye]) boxes.push(await b.boundingBox());
      assert.equal(new Set(boxes.map((b) => Math.round(b.x + b.width / 2))).size, 1, "the three powers stand in one column");
      for (let i = 1; i < 3; i++) assert.ok(boxes[i].y + boxes[i].height <= boxes[i - 1].y, "one above the other");
      return boxes[0].x < 195 ? "left" : "right";
    };
    assert.equal(await column(), "left");
    // The pause only answers once the ship has arrived.
    for (let i = 0; i < 40 && !(await page.locator("#screen.paused").count()); i++) {
      await page
        .locator("#pause")
        .click({ timeout: 1000 })
        .catch(() => {});
      await page.waitForTimeout(250);
    }
    await click(page, "Réglages");
    await page.getByRole("tab", { name: "Gestes" }).click();
    await page.getByRole("radio", { name: /^À droite/ }).check({ force: true });
    await click(page, "Fermer");
    await click(page, "Reprendre");
    assert.equal(await column(), "right");

    const glass = await page.context().newCDPSession(page);
    const touch = (type, ...touchPoints) => glass.send("Input.dispatchTouchEvent", { type, touchPoints });
    const sweep = async (from) => {
      for (let i = 0; i <= 40; i++) {
        const near = Math.min(1, i / 25);
        await touch("touchMove", { x: from + (195 - from) * near + 30 * Math.sin(i / 4) * near, y: 600, id: 1 });
        await page.waitForTimeout(60);
      }
    };
    const held = () => page.locator("#rites button.held").count();
    // Only a finger that lands on the sky can strike or pierce: the first touch takes the ship, and must stay alone.
    await page.evaluate(() => {
      window.landed = 0;
      addEventListener("pointerdown", (e) => (window.landed += e.target.localName === "canvas"), true);
    });
    await touch("touchStart", { x: 195, y: 600, id: 1 });
    const met = { quick: 0, frozen: 0, both: 0, eye: 0 };
    for (let i = 0; i < 12 && (await page.locator("#lives i").count()); i++) {
      await sweep(195);
      // The eye may close, or the fight end, while the finger is on its way.
      const lid = i % 4 === 3 && (await eye.isEnabled()) && (await eye.boundingBox());
      const box = lid || (await rites.nth(i % 2).boundingBox());
      if (!box) break;
      const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      if (lid) met.eye++;
      if (i % 3 === 1) {
        // The other thumb: the first one never leaves the glass.
        met.both++;
        const last = { x: 195 + 30 * Math.sin(10), y: 600, id: 1 };
        await touch("touchStart", last, { ...at, id: 2 });
        await page.waitForTimeout(120);
        // The browser lifts the finger that is named.
        await touch("touchEnd", { ...at, id: 2 });
        assert.equal(await held(), 0);
        continue;
      }
      await touch("touchEnd");
      // The same thumb: quickly, or so late that time has stopped.
      if (i % 3 === 2) await page.waitForTimeout(600);
      if (await held()) met.frozen++;
      else if (i % 3 === 0) met.quick++;
      await touch("touchStart", { ...at, id: 1 });
      await page.waitForTimeout(700);
      assert.equal(await held(), 0, "time flows again under the thumb");
      await sweep(at.x);
    }
    const landed = await page.evaluate(() => {
      // A page put aside writes the gestures made so far.
      Object.defineProperty(document, "hidden", { value: true });
      document.dispatchEvent(new Event("visibilitychange"));
      return window.landed;
    });
    await page.waitForTimeout(500);
    const { learned, settings } = await kept(page);
    assert.equal(settings.side, "right");
    assert.ok(met.quick && met.both && met.eye, JSON.stringify(met));
    assert.ok(learned.rite > 1 && learned.dark, "the powers went off");
    assert.deepEqual([learned.strike, landed], [0, 1], JSON.stringify(met));
  },

  async "a place: fight, shard and question in flight, hour gone, then back later"() {
    const page = await open({ save: strong((s) => Object.assign(s, { oaths: ["fast"] })), size: [300, 520] });
    await click(page, "Reprendre");
    await light(page, "quay");
    await page.locator("#radio .pass").click();
    await page.locator("#rites button").nth(1).waitFor();
    await pilot(page, "#radio:not([hidden])");
    await through(page, '#radio .light[data-key="2"]');
    assert.match(await page.locator("#radio").innerText(), /C'est moi/);
    await light(page, "2");
    // Three shards wait in the sky: one is taken.
    await page.locator('#radio .light:not([data-key="2"])').nth(2).waitFor({ timeout: 40000 });
    await photo(page, "shards");
    await clean(page);
    await light(page);
    await city(page);
    await page.locator("#radio .light").first().waitFor({ timeout: 40000 });
    const s = await kept(page);
    assert.deepEqual([s.hours, s.done, s.place, s.oaths, s.flags], [3, { "1.quay": 2 }, null, [], ["confessed"]]);
    assert.equal(s.trust.suri, -1);
    assert.equal(s.hero.owned.length, 1);
    assert.ok(s.learned.rite + s.learned.set > 0, "the rites went off");
    await page.reload();
    await screen(page, "title");
    assert.match(await reads(page, ".way.story"), /Première nuit, 3 h avant Bételgeuse\. Niveau 3\d/);
  },

  async "the story starts again, and the former one waits in the settings with everything it had"() {
    const page = await open({
      save: saved((s) => {
        Object.assign(s, { night: 2, hours: 2, step: "map", ashes: 77, tale: 5, done: { "1.quay": 0, "2.tunnel": 0 } });
        s.best.night = 2;
        s.hero.rites = { swarm: 1 };
        s.survival.best = { fair: { wave: 9, kills: 80, longest: 20, time: 200 } };
      }),
      size: [320, 568],
    });
    await click(page, "Réglages");
    await page.getByRole("tab", { name: "Partie" }).click();
    await photo(page, "restart");
    // One touch is not enough: the consequences are read first, and the player can step back.
    await click(page, "Recommencer l'histoire");
    const asked = page.locator("dialog", { hasText: "Recommencer l'histoire ?" }).last();
    assert.match(await asked.innerText(), /premier soir[\s\S]*niveau 1[\s\S]*deuxième nuit, niveau \d+\) est mise de côté/);
    assert.doesNotMatch(await asked.innerText(), /effacée/, "nothing is lost while there is room");
    await clean(page);
    await photo(page, "restart-sure");
    await asked.getByRole("button", { name: "Annuler" }).click();
    assert.deepEqual([(await kept(page)).night, (await kept(page)).waiting?.length ?? 0], [2, 0]);
    await click(page, "Recommencer l'histoire");
    await click(page, /^Recommencer$/);
    await page.locator(".way.story", { hasText: "Première nuit, 4 h avant" }).waitFor();
    const fresh = await kept(page);
    assert.deepEqual([fresh.night, fresh.ashes, fresh.done, fresh.waiting.length, fresh.survival.best.fair.wave], [1, 0, {}, 1, 9]);
    // The first evening is told and flown, like the first time.
    await click(page, "Reprendre");
    await through(page, "#radio nav:not([hidden])");
    await menu(page, "settings");
    await page.getByRole("tab", { name: "Partie" }).click();
    await click(page, /^Reprendre : deuxième nuit/);
    await page.locator(".way.story", { hasText: "Deuxième nuit, 2 h avant" }).waitFor();
    const back = await kept(page);
    assert.deepEqual([back.night, back.ashes, back.hours, back.done], [2, 77, 2, { "1.quay": 0, "2.tunnel": 0 }]);

    // Three stories wait already: the window names the one that leaves.
    const full = await open({
      save: saved((s) => {
        Object.assign(s, { night: 2, step: "map", done: { "1.quay": 0 } });
        const { photos, settings, survival, ...state } = JSON.parse(JSON.stringify(s));
        s.waiting = [3, 4, 5].map((night) => ({ state: { ...state, night }, photos: {}, time: 60, tale: night, told: 4 }));
      }),
      size: [320, 568],
    });
    await click(full, "Réglages");
    await full.getByRole("tab", { name: "Partie" }).click();
    await click(full, "Recommencer l'histoire");
    assert.match(
      await full.locator("dialog").last().innerText(),
      /effacée[\s\S]*La plus ancienne \(troisième nuit, niveau \d+\) disparaît/,
    );
    await clean(full);
    await photo(full, "restart-full");
  },

  async "a page closed after a won fight comes back to its question"() {
    const page = await open({ save: strong((s) => Object.assign(s, { place: "market", done: { "1.quay": 0 } })) });
    await click(page, "Reprendre");
    await through(page, '#radio .light[data-key="1"]');
    assert.match(await page.locator("#radio").innerText(), /Prendre le courant/);
    await light(page, "1");
    await city(page);
    await page.locator("#radio .voice", { hasText: "cendres" }).waitFor({ timeout: 40000 });
    const s = await kept(page);
    assert.deepEqual([s.ashes, s.done["1.market"], s.hours], [40, 1, 3]);
  },

  async "survival: opened by a star, two touches to start, kept for later, a record, then again"() {
    const page = await open({
      save: strong((s) => {
        Object.assign(s, { night: 2, hours: 5, done: { "1.quay": 0, "1.market": 1 } });
        s.best.night = 2;
        s.settings.level = "tale";
      }),
      size: [300, 520],
    });
    const story = ({ survival, daily, feats, at, time, told, learned, settings, seen, ...s }) => s;
    const before = story(await kept(page));
    await click(page, "Survie");
    await clean(page);
    await click(page, "Se lancer");
    await page.locator("#wave", { hasText: "Vague 1" }).waitFor();
    assert.equal(await page.locator("#screen.dialogue").count(), 0, "no words before the fight");
    await pilot(page, "#screen.perk");
    await clean(page);
    const offer = (await kept(page)).survival.run.offer;
    await click(page, "Garder pour plus tard");
    await screen(page, "title");
    await page.reload();
    await click(page, "Survie");
    await click(page, /^Continuer/);
    await screen(page, "perk");
    assert.deepEqual((await kept(page)).survival.run.offer, offer, "the same three were waiting");
    await page.locator(".answer").first().click();
    await page.locator("#wave", { hasText: "Vague 2" }).waitFor();
    // A pause puts the attempt aside too.
    for (let i = 0; i < 20 && !(await page.locator("#screen.paused").count()); i++) {
      // While the ship arrives, there is nothing to pause yet.
      await page.waitForTimeout(700);
      await page.keyboard.press("Escape");
    }
    await screen(page, "paused");
    await clean(page);
    await page.close();
    assert.deepEqual(story(before), before);

    // The end of an attempt: one life left, and a ship that does not move.
    const last = await open({
      save: strong((s) => {
        Object.assign(s, { night: 2, hours: 5, done: { "1.quay": 0 } });
        s.best.night = 2;
        s.survival.run = {
          ...{
            seed: 5,
            level: "dawnless",
            worn: ["swarm", null],
            set: [],
            forms: ["fan", null],
            wave: 9,
            lives: 1,
            grip: 0,
            charge: 0,
            fervor: 0,
            graft: null,
          },
          ...{ perks: { point: 1 }, offer: null, kills: 200, strikes: 3, longest: 40, time: 300, stars: 1 },
        };
      }),
      size: [300, 520],
    });
    const left = story(await kept(last));
    await click(last, "Survie");
    await click(last, /^Continuer/);
    await last.locator("#wave", { hasText: "Vague 9" }).waitFor();
    await last.mouse.move(150, 330);
    await last.locator("#screen.over").waitFor({ timeout: 150000 });
    await clean(last);
    assert.equal(await last.locator("#whisper").textContent(), "", "even Algol keeps silent");
    const s = await kept(last);
    assert.deepEqual([s.survival.best.dawnless.wave, s.survival.run, s.survival.runs], [9, null, 1]);
    assert.deepEqual(story(s), left, "the story did not move");
    await click(last, "Rejouer");
    await last.locator("#wave", { hasText: "Vague 1" }).waitFor();
  },

  async "pilots: chosen and painted, kept, and the weapon evolves before the wave"() {
    const far = (run) =>
      strong((s) => {
        Object.assign(s, { night: 5, step: "map", feats: ["rank"], ranks: { "1.quay": "S" } });
        s.best.night = 5;
        for (const k of ["1.quay", "2.tunnel", "3.ferry", "4.camp", "4.patrol"]) s.done[k] = 0;
        s.survival.run = run;
      });
    const page = await open({ save: far(null), size: [300, 520] });
    await click(page, "Survie");
    const box = () => page.locator(".showcase").boundingBox();
    const height = Math.round((await box()).height);
    assert.ok(height >= 110, "the ship is in sight on the smallest phone");
    await page.locator('.chip[data-key="nova"]').click();
    for (const name of [/^Rites \d\/2$/, /^Éclats \d\/3$/, "Peinture"]) {
      await page.getByRole("tab", { name }).click();
      await clean(page);
      assert.equal(await page.getByRole("tabpanel").count(), 1);
      assert.equal(Math.round((await box()).height), height, "no tab covers the ship");
    }
    await page.getByRole("button", { name: "Or brossé" }).click();
    assert.equal(await page.locator(".showcase").getAttribute("aria-label"), "Ton vaisseau : Nova, peinture Or brossé");
    // The arrows go from one tab to the next, and the focus follows.
    await page.getByRole("tab", { name: "Peinture" }).press("ArrowRight");
    assert.equal(await page.evaluate(() => document.activeElement.id), "tab-pilot");
    assert.equal(await page.locator(".brief").count(), 1, "the rules open by themselves the first time");
    await page.reload();
    await click(page, "Survie");
    assert.equal(await page.locator(".brief").count(), 0);
    assert.equal(await page.locator(".showcase").getAttribute("aria-label"), "Ton vaisseau : Nova, peinture Or brossé");
    await click(page, "Se lancer");
    await page.locator("#wave", { hasText: "Vague 1" }).waitFor();
    const { survival, hero } = await kept(page);
    assert.deepEqual([survival.run.pilot, survival.kit.coat], ["nova", "gilt"]);
    assert.deepEqual(hero.forms, ["fan", "bounce"], "the story keeps its own weapon");
    await page.close();
    const run = { ...newRun(5, "fair", { worn: ["swarm", null], set: [], pilot: "nova" }), wave: 3, lives: 4 };
    const next = await open({ save: far(run), size: [300, 520] });
    await click(next, "Survie");
    await click(next, /^Continuer/);
    await next.locator(".forms").waitFor();
    await clean(next);
    await click(next, /^Estoc/);
    await next.locator("#wave", { hasText: "Vague 3" }).waitFor();
    assert.deepEqual((await kept(next)).survival.run.forms, ["lunge", null]);
  },

  async "the needles evolve after the first star, and the choice can be changed from the hull"() {
    const page = await open({
      save: strong((s) => {
        Object.assign(s, { night: 2, step: "map", done: { "1.quay": 0 } });
        s.hero.forms = [null, null];
        s.best.night = 2;
      }),
      size: [300, 520],
    });
    await click(page, "Reprendre");
    await page.locator(".forms").waitFor();
    await clean(page);
    await click(page, /^Vrille/);
    await city(page);
    assert.deepEqual((await kept(page)).hero.forms, ["twist", null]);
    await menu(page, "hull");
    await page.locator('.chip[data-key="fan"]').click();
    await clean(page);
    assert.deepEqual((await kept(page)).hero.forms, ["fan", null]);
  },

  async "the challenge of the day: one attempt that counts, a picture to keep, and the story untouched"() {
    const day = dayOf(new Date());
    const far = (run) =>
      strong((s) => {
        Object.assign(s, { night: 2, step: "map", done: { "1.quay": 0 } });
        s.best.night = 2;
        if (run) Object.assign(s.daily, { day, run });
      });
    const story = ({ survival, daily, at, time, told, learned, settings, seen, ...s }) => s;
    const page = await open({ save: far(null), size: [300, 520] });
    const before = story(await kept(page));
    await click(page, "Survie");
    await click(page, /^Défi du jour/);
    await page.locator("#wave", { hasText: "Vague 1" }).waitFor();
    assert.equal((await kept(page)).daily.run.wave, 1, "the attempt is written from its first second");
    await page.close();
    const last = await open({
      save: far({ ...newDaily(day), wave: 6, held: 5, points: 9000, kills: 80, lives: 1, forms: ["fan", null] }),
      size: [300, 520],
    });
    await click(last, "Survie");
    await last.getByRole("button", { name: /En cours, à la vague 6/ }).click();
    await last.locator("#wave", { hasText: "Vague 6" }).waitFor();
    await last.locator("#due b", { hasText: /^9.\d{3} points$/ }).waitFor();
    await last.mouse.move(150, 330);
    await last.locator("#screen.over").waitFor({ timeout: 150000 });
    await clean(last);
    const s = await kept(last);
    assert.ok(s.daily.score >= 9000 && s.daily.run === null && s.daily.days === 1);
    const { feats, ...rest } = story(s);
    const { feats: none, ...was } = before;
    assert.deepEqual(rest, was, "the story did not move");
    const [file] = await Promise.all([last.waitForEvent("download"), click(last, "Garder l'image du score")]);
    assert.match(file.suggestedFilename(), /^rancune-defi-\d{4}-\d\d-\d\d\.jpg$/);
    await click(last, "Revenir à la survie");
    await last.getByRole("button", { name: /^Défi du jour Fait : [\d\s]+ points/ }).waitFor();
  },

  async "a fight played again only changes its rank"() {
    const page = await open({
      save: strong((s) => {
        Object.assign(s, { night: 2, step: "map", done: { "1.quay": 0 } });
        s.best.night = 2;
        s.settings.level = "tale";
      }),
      size: [300, 520],
    });
    await click(page, "Reprendre");
    await city(page);
    const story = ({ ranks, feats, at, time, seen, learned, ...s }) => s;
    const before = story(await kept(page));
    await menu(page, "book");
    await page.getByRole("tab", { name: "Combats" }).click();
    await page.locator("dialog summary", { hasText: "Combats" }).click();
    await clean(page);
    await page.getByRole("button", { name: "Rejouer L'embarcadère" }).click();
    await pilot(page, "#screen.result");
    await page.locator(".rank").waitFor();
    await clean(page);
    const s = await kept(page);
    assert.match(s.ranks["1.quay"], /^[SABC]$/);
    assert.deepEqual(story(s), before, "only the rank moved");
    await click(page, "Revenir au carnet");
    await page.locator("dialog .fights").waitFor();
  },

  async "falling twice offers a gentler level, and costs no hour"() {
    const weak = saved((s) => Object.assign(s, { step: "map", hours: 0, done: { "1.quay": 0 } }));
    weak.settings.level = "dawnless";
    const page = await open({ save: weak, size: [300, 520] });
    await click(page, "Reprendre");
    await light(page, "star");
    await skipTo(page, "dialogue");
    await click(page, "Passer");
    // Whoever skips the talk in front of a star is still told the answer of the night.
    assert.match(await page.locator(".recap").innerText(), /quarante et un du quai/);
    await click(page, "Continuer");
    // The ship stays under the star and does nothing.
    await page.mouse.move(150, 250);
    await page.locator("#screen.defeat").waitFor({ timeout: 150000 });
    await photo(page, "defeat");
    await clean(page);
    assert.equal(await page.getByRole("button", { name: /Passer en/ }).count(), 0);
    await click(page, /^Reprendre/);
    await page.locator("#lives i").first().waitFor();
    await page.locator("#screen.defeat").waitFor({ timeout: 150000 });
    await click(page, /Passer en Cruel/);
    await page.locator("#lives i").nth(3).waitFor();
    const s = await kept(page);
    assert.deepEqual([s.best.falls, s.settings.level, s.step], [2, "cruel", "map"]);
  },

  async "a finished story has its plates, and one of its nights can be opened again"() {
    const page = await open({
      save: saved((s) => {
        Object.assign(s, { night: 7, step: "verdict", tale: 7, cycle: 1 });
        const photo = { ...structuredClone(s), night: 3, step: "opening", hours: 7, ashes: 55 };
        for (const k of ["photos", "past", "aside", "settings", "survival", "daily", "learned", "best", "shelf"]) delete photo[k];
        s.photos = { 3: photo };
        s.ashes = 400;
      }),
    });
    await click(page, "Reprendre");
    for (let i = 0; i < 40 && !(await page.locator("#screen button", { hasText: "Rendre le jour" }).count()); i++)
      await ((await page.locator(".skip").count()) ? page.locator(".skip") : page.locator("#screen .main"))
        .first()
        .click({ timeout: 2000 })
        .catch(() => {});
    await page.locator("#screen button:not([disabled])", { hasText: "Rendre le jour" }).first().click();
    await skipTo(page, "chapter");
    await click(page, "Lire ton histoire");
    await page.locator("dialog article.book h2").first().waitFor();
    await click(page, "Fermer");
    await click(page, "Revenir au premier soir");
    await page.waitForTimeout(600);
    assert.deepEqual([(await kept(page)).cycle, (await kept(page)).ashes], [2, 400]);
    // A night of that story, with what was in the purse then.
    await through(page, "#radio nav:not([hidden])");
    await menu(page, "book");
    await click(page, /^Nuit 3/);
    await page.waitForLoadState();
    await page.locator("#screen.title").waitFor();
    assert.deepEqual([(await kept(page)).night, (await kept(page)).ashes], [3, 55]);
    await click(page, "Reprendre");
    await through(page, "#radio nav:not([hidden])");
    await menu(page, "book");
    await photo(page, "reopened");
    await click(page, "Revenir à mon histoire");
    await page.waitForLoadState();
    await page.locator("#screen.title").waitFor();
    const s = await kept(page);
    assert.deepEqual([s.cycle, s.night, s.ashes, s.aside], [2, 1, 400, null]);
  },

  async "a fall leaves three ways out: start the act again, let the night end, or pay Algol"() {
    const page = await open({
      save: saved((s) => Object.assign(s, { night: 2, hours: 4, step: "map", lives: 1, tale: 2, done: { "1.quay": 0, "2.tower": 0 } })),
    });
    await click(page, "Reprendre");
    let place = null;
    const fly = async () => {
      place = await battle(page, 2);
      await page.mouse.move(195, 120);
      await page.locator("#screen.defeat").waitFor({ timeout: 150000 });
    };
    await fly();
    await photo(page, "ways-out");
    await click(page, /Payer Algol/);
    await photo(page, "price");
    await click(page, /Rien/);
    await click(page, /Payer Algol/);
    await click(page, /Le visage de Suri/);
    // The same fight goes on, and the loan is there.
    await page.locator("#lives i").nth(2).waitFor();
    await page.waitForTimeout(500);
    await photo(page, "stood");
    assert.deepEqual([(await kept(page)).sold, (await kept(page)).lent], [{ suri: 2 }, 2]);
    await page.mouse.move(195, 120);
    await page.locator("#screen.defeat").waitFor({ timeout: 150000 });
    assert.equal(await page.getByRole("button", { name: /Payer Algol/ }).count(), 0);
    await click(page, /Laisser la nuit finir/);
    await page.locator("#screen.dialogue").waitFor();
    await page.waitForTimeout(700);
    await photo(page, "without-you");
    for (let i = 0; i < 40 && !/regardes comme ça/.test((await page.locator(".words .sr").textContent()) ?? ""); i++)
      await click(page, "Suite");
    assert.match(await page.locator(".words .sr").textContent(), /regardes comme ça/);
    await page.waitForTimeout(900);
    await photo(page, "faceless");
    await through(page, "#radio nav:not([hidden])");
    await photo(page, "map-lost");
    const s = await kept(page);
    assert.deepEqual([s.lost, s.hours, `2.${place}` in s.done], [[`2.${place}`], 3, false]);
    await clean(page);
  },

  async "the choice in front of a star is final and opens the next night"() {
    const page = await open({ save: saved((s) => Object.assign(s, { step: "verdict", hours: 0, voices: ["serac"] })) });
    await click(page, "Reprendre");
    await through(page, '#radio .light[data-key="devour"]');
    await page.waitForTimeout(600);
    await photo(page, "verdict");
    await light(page, "devour");
    await skipTo(page, "gains");
    assert.match(await page.locator(".gains").innerText(), /Couronne[\s\S]*Un nom s'efface/);
    await click(page, "Continuer");
    await through(page, "#radio nav:not([hidden])");
    const s = await kept(page);
    assert.deepEqual([s.night, s.hours, s.hero.pacts, s.hero.worn, s.voices], [2, 4, { betelgeuse: "devour" }, ["crown", null], []]);
    assert.match(await page.locator("#card").textContent(), /Deuxième nuit/i);
  },

  async "after the fifth star the game pretends to end, then it is day"() {
    const page = await open({ save: saved((s) => Object.assign(s, { night: 5, hours: 0, step: "verdict" })) });
    await click(page, "Reprendre");
    await page
      .locator("#screen.chapter .closing")
      .waitFor({ timeout: 40000, state: "attached" })
      .catch(() => 0);
    for (let i = 0; i < 40 && !(await page.locator(".closing").count()); i++) {
      if (await page.locator(".skip").count())
        await page
          .locator(".skip")
          .click({ timeout: 2000 })
          .catch(() => {});
      await page.waitForTimeout(100);
    }
    assert.match(await page.locator(".closing").innerText(), /Merci d'avoir joué[\s\S]*Fin/);
    assert.ok(await page.locator("html.day").count(), "ink and paper changed places");
    assert.equal((await kept(page)).night, 6, "closing the page here loses nothing");
    await click(page, "Revenir à l'accueil");
    await page.locator(".title", { hasText: "Il fait jour. Tout va bien." }).waitFor();
    await click(page, "Reprendre");
    await through(page, "#radio nav:not([hidden])");
    await clean(page);
  },

  async "staying at the table is an end, a night before the last one"() {
    const done = Object.fromEntries(
      Object.keys(NIGHTS[5].places)
        .filter((k) => k !== "chair")
        .map((k) => [`6.${k}`, 0]),
    );
    const page = await open({ save: saved((s) => Object.assign(s, { night: 6, hours: 1, step: "map", place: "chair", done })) });
    await click(page, "Reprendre");
    const stay = NIGHTS[5].places.chair.answers.findIndex((a) => a.do?.end);
    await through(page, `#radio .light[data-key="${stay}"]`);
    await light(page, String(stay));
    for (let i = 0; i < 60 && !(await page.getByText("Lire ton histoire").count()); i++) {
      if (await page.locator(".skip").count())
        await page
          .locator(".skip")
          .click({ timeout: 2000 })
          .catch(() => {});
      await page.waitForTimeout(100);
    }
    assert.deepEqual((await kept(page)).endings, ["stay"]);
  },

  async "the last night closes some doors, and an ending becomes a book, then the story starts again"() {
    const page = await open({
      save: saved((s) =>
        Object.assign(s, { night: 7, hours: 0, step: "verdict", done: { "1.quay": 0, "1.market": 1 }, time: { story: 7500, all: 7500 } }),
      ),
    });
    await click(page, "Reprendre");
    await skipTo(page, "choice");
    assert.ok((await page.locator(".answer.closed").count()) > 2);
    assert.equal(await page.locator(".answer").count(), 9);
    await page.locator(".answer.closed").first().click({ force: true });
    assert.equal(await page.locator("#screen.choice").count(), 1, "a closed door stays closed");
    await click(page, /Laisser parler|Laisser venir la nuit/);
    for (let i = 0; i < 60 && !(await page.getByText("Lire ton histoire").count()); i++) {
      if (await page.locator(".skip").count())
        await page
          .locator(".skip")
          .click({ timeout: 2000 })
          .catch(() => {});
      await page.waitForTimeout(100);
    }
    await clean(page);
    assert.match(await page.locator(".tally").innerText(), /2 h 05[\s\S]*1 sur 10/);
    await click(page, "Lire ton histoire");
    const book = await page.locator(".book").innerText();
    assert.match(book, /Prologue[\s\S]*Nuit 1[\s\S]*L'embarcadère[\s\S]*La halle[\s\S]*Fin/);
    const [file] = await Promise.all([page.waitForEvent("download"), click(page, "Garder le livre")]);
    assert.match(file.suggestedFilename(), /^rancune-\d{4}-\d{2}-\d{2}-livre\.html$/);
    assert.match(await readFile(await file.path(), "utf8"), /^<!DOCTYPE html>[\s\S]*<h1>R4NCūN3<\/h1>[\s\S]*L'embarcadère/);
    await click(page, "Fermer");
    await click(page, "Revenir au premier soir");
    await through(page, "#radio nav:not([hidden])");
    const s = await kept(page);
    assert.deepEqual([s.cycle, s.night, s.endings, s.shelf.length], [2, 1, ["night"], 1]);
    await menu(page, "book");
    await page
      .locator("dialog")
      .getByRole("button", { name: /1re histoire/ })
      .click();
    await page.locator(".book").waitFor();
  },

  async "the speed of the game changes during a pause, is kept, and is told beside a record"() {
    const page = await open({
      save: strong((s) => {
        Object.assign(s, { night: 2, hours: 5, done: { "1.quay": 0 } });
        s.best.night = 2;
        s.survival.level = "fair";
        s.survival.best = { fair: { wave: 9, kills: 80, longest: 20, time: 200, flow: 0.85 } };
      }),
      size: [300, 520],
    });
    await click(page, "Survie");
    assert.match(await reads(page, ".record"), /vague 9 \(jeu à 85 %\)/);
    await click(page, "Se lancer");
    await page.locator("#wave", { hasText: "Vague 1" }).waitFor();
    for (let i = 0; i < 20 && !(await page.locator("#screen.paused").count()); i++) {
      await page.waitForTimeout(700);
      await page.keyboard.press("Escape");
    }
    await click(page, "Réglages");
    const speed = page.locator("label.range", { hasText: "Vitesse du jeu" }).locator("input");
    await speed.fill("0.7");
    await clean(page);
    assert.equal((await kept(page)).settings.flow, 0.7);
    await page.keyboard.press("Escape");
    await click(page, "Reprendre");
    await page.waitForTimeout(3000);
    await page.keyboard.press("Escape");
    await screen(page, "paused");
    assert.equal((await kept(page)).survival.run.flow, 0.7, "the attempt remembers it");
  },

  async "points, shards, rites, oaths, difficulty, pause and leaving a fight"() {
    const page = await open({
      save: saved((s) => {
        Object.assign(s, { step: "map", hours: 3, lives: 2, ashes: 60, done: { "1.quay": 0, "1.lighthouse": 0 } });
        Object.assign(s.hero, { level: 4, points: 2, owned: ["tooth", "ash", "lid", "nail"], set: ["tooth", "ash", "lid"] });
        Object.assign(s.hero, { rites: { swarm: 1, suture: 1, witness: 1 }, worn: ["swarm", "suture"] });
      }),
      size: [1280, 720],
    });
    await click(page, "Reprendre");
    await city(page);
    await photo(page, "map");
    await menu(page, "hull");
    await click(page, /Puissance, 0 sur 10\. Ajouter/);
    await click(page, /Volonté, 0 sur 10\. Ajouter/);
    assert.equal(await page.getByRole("button", { name: /Ajouter un point/ }).count(), 0);
    await click(page, /Recoudre une vie/);
    await page.locator(".slot").first().click();
    const box = page.locator("dialog");
    await box.getByRole("button", { name: /Clou froid/ }).click();
    assert.match(await reads(page, "dialog .note"), /trois éclats/);
    await box.getByRole("button", { name: /Dent creuse/ }).click();
    await box.getByRole("button", { name: /Clou froid/ }).click();
    await page.keyboard.press("Escape");
    await click(page, "Revenir à la carte");
    await menu(page, "rites");
    await box.getByRole("button", { name: /^Témoin/ }).click();
    assert.match(await box.locator(".note").innerText(), /deux rites/);
    await box.getByRole("button", { name: /^Suture/ }).click();
    await box.getByRole("button", { name: /^Témoin/ }).click();
    await box.getByRole("button", { name: /Élever le premier emplacement/ }).click();
    await page.keyboard.press("Escape");
    await menu(page, "oaths");
    await box.getByRole("button", { name: /Souffle court/ }).click();
    await page.keyboard.press("Escape");
    await menu(page, "settings");
    await box.getByRole("radio", { name: /Cruel/ }).check();
    await page.keyboard.press("Escape");
    const s = await kept(page);
    assert.deepEqual([s.hero.points, s.hero.qualities.power, s.hero.qualities.will, s.hero.set], [0, 1, 1, ["ash", "lid", "nail"]]);
    assert.deepEqual([s.lives, s.ashes, s.hero.slots[0], s.hero.worn, s.settings.level], [3, 5, 2, ["swarm", "witness"], "cruel"]);
    await battle(page, 1);
    await page.waitForTimeout(6000);
    await page.keyboard.press("Escape");
    await screen(page, "paused");
    await click(page, "Reprendre");
    await page.locator("#hud").waitFor();
    await page.locator("#pause").click();
    await click(page, "Quitter le combat");
    await city(page);
    assert.deepEqual([(await kept(page)).hours, (await kept(page)).lives], [3, 3]);
  },

  async "the way back goes one screen back, and never leaves a fight by mistake"() {
    const page = await open({
      save: saved((s) => Object.assign(s, { step: "map", hours: 3, done: { "1.quay": 0 } })),
      size: [390, 780],
      touch: true,
    });
    const back = () => page.evaluate(() => history.back());
    const shown = () => page.locator("dialog[open]").count();
    await click(page, "Reprendre");
    await city(page);
    // A window first: the tab that was read comes back with it.
    await menu(page, "settings");
    await page.getByRole("tab", { name: "Combat" }).press("ArrowRight");
    assert.equal(await page.getByRole("tab", { selected: true }).innerText(), "Gestes");
    assert.equal(await page.getByText("À la souris").count(), 0, "a phone is not asked about a mouse");
    await back();
    await page.waitForFunction(() => !document.querySelector("dialog[open]"));
    await city(page);
    await menu(page, "settings");
    assert.equal(await page.getByRole("tab", { selected: true }).innerText(), "Gestes");
    await page.keyboard.press("Escape");
    assert.equal(await shown(), 0);
    // Then the screens.
    await menu(page, "hull");
    await screen(page, "camp");
    await page.keyboard.press("Escape");
    await battle(page, 1);
    for (let i = 0; i < 20 && !(await page.locator("#screen.paused").count()); i++) (await back(), await page.waitForTimeout(500));
    await screen(page, "paused");
    await back();
    await page.locator("#screen").waitFor({ state: "hidden" });
    await back();
    await screen(page, "paused");
    await click(page, "Quitter le combat");
    await city(page);
    // Above the city, the way back opens the pause like in any flight.
    await back();
    await screen(page, "paused");
    await back();
    await page.locator("#screen").waitFor({ state: "hidden" });
    await menu(page, "home");
    await screen(page, "title");
    await clean(page);
  },

  async "a game moves to another device by a file or a text, and the replaced one stays"() {
    const from = await open({ save: saved((s) => Object.assign(s, { night: 3, step: "map", hours: 2 })) });
    await click(from, "Réglages");
    await from.getByRole("tab", { name: "Partie" }).click();
    await from.locator("summary", { hasText: "Sauvegarde" }).click();
    const [file] = await Promise.all([from.waitForEvent("download"), click(from, "Enregistrer un fichier")]);
    assert.match(file.suggestedFilename(), /^rancune-\d{4}-\d{2}-\d{2}-nuit-3\.txt$/);
    const code = await readFile(await file.path(), "utf8");
    const to = await open({ save: saved((s) => Object.assign(s, { night: 2, hero: { ...s.hero, level: 9 } })) });
    await click(to, "Réglages");
    await to.getByRole("tab", { name: "Partie" }).click();
    await to.locator("summary", { hasText: "Sauvegarde" }).click();
    await to.getByLabel("Texte de la partie").fill(code.slice(0, -3));
    await click(to, "Reprendre cette partie");
    await to.locator("dialog [role=status]", { hasText: "incomplète" }).waitFor();
    await to.locator("#game-file").setInputFiles({ name: "partie.txt", mimeType: "text/plain", buffer: Buffer.from(code) });
    await click(to, /Prendre l'autre/);
    await to.locator(".way.story", { hasText: "Troisième nuit, 2 h avant Mira" }).waitFor();
    await click(to, "Réglages");
    await to.getByRole("tab", { name: "Partie" }).click();
    await to.locator("summary", { hasText: "Sauvegarde" }).click();
    await to.locator("dialog", { hasText: "Parties remplacées" }).waitFor();
    assert.match(await to.locator("dialog").innerText(), /Deuxième nuit, niveau 9/);
    // Someone who has not started receives the game without a question.
    const fresh = await open();
    await click(fresh, "Jouer avec tous les effets");
    await click(fresh, "J'ai déjà une partie");
    await fresh.getByLabel("Texte de la partie").fill(code);
    await click(fresh, "Reprendre cette partie");
    await fresh.locator(".way.story", { hasText: "Troisième nuit" }).waitFor();
  },

  async "a browser that empties its first memory finds the game in the second"() {
    const page = await open({ save: strong((s) => Object.assign(s, { place: "market", done: { "1.quay": 0 } })) });
    await click(page, "Reprendre");
    await through(page, '#radio .light[data-key="1"]');
    await light(page, "1");
    await city(page);
    // The second memory is written just after the first one.
    await page.waitForFunction(
      () =>
        new Promise((done) => {
          const ask = indexedDB.open("rancune", 1);
          ask.onsuccess = () => {
            const get = ask.result.transaction("saves").objectStore("saves").get("now");
            get.onsuccess = () => (ask.result.close(), done(get.result?.hours === 3));
          };
        }),
    );
    // Leaving writes the game once more: the first memory is emptied from elsewhere on the site.
    await page.goto(`${address}icone.svg`);
    await page.evaluate(() => localStorage.removeItem("rancune"));
    await page.goto(address);
    await page.locator(".way.story", { hasText: "Première nuit, 3 h avant" }).waitFor();
  },

  async "two tabs never write over each other"() {
    const page = await open({ save: saved((s) => Object.assign(s, { step: "map", hours: 4, done: { "1.quay": 0 } })) });
    await click(page, "Reprendre");
    await city(page);
    const other = await page.context().newPage();
    await other.addInitScript(() => sessionStorage.setItem("seeded", "1"));
    await other.goto(address);
    await other.evaluate(() => {
      const s = JSON.parse(localStorage.getItem("rancune"));
      localStorage.setItem("rancune", JSON.stringify({ ...s, hours: 2, at: Date.now() + 1000 }));
    });
    await page.locator("dialog", { hasText: "La partie continue ailleurs" }).waitFor();
    await click(page, "Fermer");
    await page.locator(".way.story", { hasText: "2 h avant" }).waitFor();
  },

  async "the Drive of the player keeps the game, and asks when both sides moved"() {
    const client = "123-test.apps.googleusercontent.com";
    const ground = await serve(0, (page) =>
      page
        .replace('data-google=""', `data-google="${client}"`)
        .replace("connect-src 'self'", "connect-src 'self' https://www.googleapis.com"),
    );
    const drive = { text: null, calls: [] };
    /** A Google that says yes, and a Drive with one hidden folder. */
    const google = async (page) => {
      await page.route("https://accounts.google.com/**", (route) => {
        const ask = new URL(route.request().url()).searchParams;
        assert.deepEqual([ask.get("client_id"), ask.get("redirect_uri"), ask.get("response_type")], [client, ground.url, "token"]);
        assert.equal(ask.get("scope"), "https://www.googleapis.com/auth/drive.appdata");
        const back = new URLSearchParams({ access_token: "lent", expires_in: "3600", scope: ask.get("scope"), state: ask.get("state") });
        return route.fulfill({
          contentType: "text/html",
          body: `<script>location.replace(${JSON.stringify(`${ground.url}#${back}`)})</script>`,
        });
      });
      await page.route("https://www.googleapis.com/**", async (route) => {
        const q = route.request();
        const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };
        if (q.method() === "OPTIONS") return route.fulfill({ status: 204, headers });
        assert.equal((await q.allHeaders()).authorization, "Bearer lent");
        const url = new URL(q.url());
        drive.calls.push(q.method());
        if (q.method() === "POST") drive.text = q.postData().match(/\r\n\r\n(R[^\r]+)\r\n/)[1];
        else if (q.method() === "PATCH") drive.text = q.postData();
        else if (url.searchParams.get("alt") === "media") return route.fulfill({ headers, body: drive.text });
        else assert.equal(url.searchParams.get("spaces"), "appDataFolder");
        return route.fulfill({ headers, json: { id: "one", files: drive.text ? [{ id: "one" }] : [] } });
      });
    };
    const friends = (url) => /^https:\/\/(accounts\.google|www\.googleapis)\.com\//.test(url);
    const how = { url: ground.url, friends };
    const link = async (page) => {
      await google(page);
      await click(page, "Réglages");
      await page.getByRole("tab", { name: "Partie" }).click();
      await page.locator("summary", { hasText: "Sauvegarde" }).click();
      await click(page, "Relier à mon Google Drive");
    };
    const one = await open({ ...how, save: saved((s) => Object.assign(s, { night: 3, step: "map", hours: 2 })) });
    await link(one);
    await one.locator("#notice.on", { hasText: "Partie envoyée sur ton Drive" }).waitFor();
    assert.equal(one.url(), ground.url, "the access does not stay in the address");
    assert.equal(fromCode(drive.text).night, 3);
    const two = await open({ ...how, save: saved((s) => Object.assign(s, { night: 2 })) });
    await link(two);
    await two.locator("dialog", { hasText: "Deux parties différentes" }).waitFor();
    await click(two, /Prendre l'autre/);
    await two.locator(".way.story", { hasText: "Troisième nuit" }).waitFor();
    await click(two, "Synchroniser avec Drive");
    await two.locator("#notice.on", { hasText: /à jour|envoyée/ }).waitFor();
    assert.ok(drive.calls.includes("PATCH") && drive.calls.filter((m) => m === "POST").length === 1, "one file, replaced");
    // An answer that nobody asked for is refused.
    const forged = await open({ ...how, url: ground.url, save: saved() });
    await forged.goto(`${ground.url}icone.svg`);
    await forged.goto(`${ground.url}#access_token=stolen&state=guess&scope=x`);
    await forged.locator("#notice.on", { hasText: "Google n'a pas donné l'accès" }).waitFor();
    for (const p of [one, two, forged]) await p.close();
    ground.stop();
  },

  async "the game explains how to install itself on this device"() {
    const agent = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605 Version/18.0 Mobile/15E148 Safari/604.1";
    const page = await open({ save: saved((s) => (s.done = { "1.quay": 0 })), touch: true, options: { userAgent: agent } });
    // One thing at a time: what the version brings, then the offer.
    await click(page, "Compris");
    await click(page, "Installer le jeu");
    assert.match(
      await page.locator("dialog").innerText(),
      /Copie ta partie[\s\S]*Touche Partager[\s\S]*Sur l'écran d'accueil[\s\S]*J'ai déjà une partie/,
    );
    await click(page, "Fermer");
    await click(page, "Ne plus proposer d'installer");
    assert.equal((await kept(page)).settings.home, false);
    const manifest = await page.evaluate(() => fetch("rancune.webmanifest").then((r) => r.json()));
    for (const { src } of [...manifest.icons, ...manifest.screenshots])
      assert.equal(
        await page.evaluate((u) => fetch(u).then((r) => r.ok && r.headers.get("content-type").startsWith("image/")), src),
        true,
        src,
      );
  },

  async "a game of version 1 goes on"() {
    const old = {
      shape: 1,
      started: true,
      night: 2,
      wave: 1,
      step: "camp",
      hero: { level: 6, owned: ["crown"], set: ["crown"], pacts: { 1: "devour" } },
    };
    const page = await open({ raw: JSON.stringify({ ...old, settings: { warned: true } }) });
    assert.match(await reads(page, ".news"), /Version \d+\.\d+\.\d+ : /);
    await click(page, "Compris");
    await click(page, "Reprendre");
    // One star is beaten: its night owes a new shape to the needles.
    await page
      .locator("#screen.perk")
      .getByRole("button", { name: /^Éventail/ })
      .click();
    await through(page, "#radio nav:not([hidden])");
    const s = await kept(page);
    assert.deepEqual([s.shape, s.night, s.hero.level, s.hero.rites], [5, 2, 6, { crown: 1 }]);
  },

  async "a newer version is announced, then taken when the player asks"() {
    let later = false;
    const site = await serve(0, (page) =>
      later
        ? page.replace(
            /name="version" content="[\d.]+ [^"]+" data-news="[^"]*"/,
            `name="version" content="99.1.0 du 01/01/2030" data-news="une nouvelle nuit"`,
          )
        : page,
    );
    const page = await open({ save: saved(), url: site.url });
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => 0));
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await click(page, "Réglages");
    await page.getByRole("tab", { name: "Partie" }).click();
    await page.getByText("Version du jeu").click();
    await click(page, "Chercher une mise à jour");
    await page.locator("dialog", { hasText: "Tu as la dernière version" }).waitFor();
    later = true;
    await click(page, "Chercher une mise à jour");
    await page.locator("dialog", { hasText: "Version 99.1.0 disponible : une nouvelle nuit." }).waitFor();
    await page.keyboard.press("Escape");
    await page.locator(".news", { hasText: "99.1.0" }).waitFor();
    await click(page, "Mettre à jour");
    await page.locator("#notice.on", { hasText: "C'est fait : version 99.1.0" }).waitFor();
    await page.close();
    site.stop();
  },

  async "the crossing: a night sent by a link, a quay, a confidence, a stretch kept for later, names at the end"() {
    const ready = (crossing = {}) =>
      saved((s) => {
        Object.assign(s, { night: 4, best: { night: 4, hours: 8 }, step: "map" });
        s.hero.rites = { crown: 1, palm: 1 };
        Object.assign(s.crossing, crossing);
      });
    const night = { seed: 21, pool: 30, pilot: "ilan", level: "tale", worn: ["crown", null], set: [] };
    const crew = (told) => ["talia", "mireille", "solange"].map((id, i) => ({ id, rode: 3 - i, told }));
    // A door that nobody sees before the third star. The night that was sent waits behind it.
    const early = await open({ save: saved(), url: `${address}#bac=l_30_ilan_crown_` });
    await screen(early, "title");
    await early.locator("#notice.on", { hasText: "troisième étoile" }).waitFor();
    assert.equal(await early.getByRole("button", { name: "La traversée" }).count(), 0);
    assert.equal((await kept(early)).crossing.invite, "bac=l_30_ilan_crown_");
    await early.close();

    const page = await open({ touch: true, save: ready() });
    await click(page, /La traversée/);
    await click(page, /Nouvelle nuit/);
    await screen(page, "wharf");
    // Two on board, four who wait, four seats: the third one who steps on finds no room.
    for (let i = 0; i < 3; i++) await page.locator(".soul.speaks").nth(i).click();
    await page.locator(".told.full").waitFor();
    assert.equal(await page.locator('.soul[aria-pressed="true"]').count(), 4);
    await click(page, "Larguer les amarres");
    await page.locator("#wave", { hasText: "Rade 1 sur 5, 4 à bord" }).waitFor();
    await page.waitForTimeout(6500);
    await page.locator("#pause").click();
    await click(page, "Garder pour plus tard");
    await screen(page, "title");
    await clean(page);
    await click(page, /Rade 1 sur 5/);
    await page.getByRole("button", { name: /Reprendre la rade 1/ }).waitFor();
    await page.close();

    // The fourth quay: somebody confides, then asks. The truth loses them.
    const late = await open({
      save: ready({ run: { ...night, leg: 4, aboard: crew(false), behind: [], answer: null, spoke: 0, sailing: false } }),
    });
    await click(late, /La traversée/);
    await click(late, /Revenir au quai 4/);
    await late.getByText("J'en ai sorti un").waitFor();
    await click(late, "Garder ça pour toi");
    await click(late, /Personne ne sait/);
    await click(late, "Continuer");
    await screen(late, "wharf");
    const { run, heard } = (await kept(late)).crossing;
    assert.deepEqual([run.answer, run.aboard.map((p) => p.id), heard], ["truth", ["mireille", "solange"], ["talia"]]);
    await late.close();

    // A ship with one life, that nobody flies: only those who have confided keep their name.
    const fallen = { ...night, level: "dawnless", leg: 5, aboard: crew(true).slice(0, 2), sailing: true, lives: 1 };
    const end = await open({ save: ready({ run: fallen, heard: ["talia", "mireille"] }) });
    await click(end, /La traversée/);
    await click(end, /Reprendre la rade 5/);
    await screen(end, "over");
    await end.getByText("2 sur 40 au registre").waitFor();
    await clean(end);
    const s = await kept(end);
    assert.deepEqual([s.crossing.names, s.crossing.run, s.crossing.nights], [["talia", "mireille"], null, 1]);
    assert.deepEqual(Object.keys(s.done), [], "nothing goes to the story");
    await click(end, "Changer d'équipement");
    await end.getByRole("tab", { name: /^Noms/ }).click();
    await end.getByText("J'ai signé le contrôle").waitFor();
  },

  async "a damaged save, a closed storage and an old browser do not lock the door"() {
    const damaged = await open({ raw: "{oops" });
    await screen(damaged, "warning");
    const refused = await open({
      init: () =>
        Object.defineProperty(window, "localStorage", {
          get: () => {
            throw new Error("closed");
          },
        }),
    });
    await refused.getByRole("button", { name: "Jouer avec tous" }).click();
    await refused.locator("#notice.on", { hasText: "refuse la sauvegarde" }).waitFor();
    const before = problems.length;
    const old = await open({ init: () => (HTMLCanvasElement.prototype.getContext = () => null) });
    await old.locator("#broken", { hasText: "WebGL 2" }).waitFor();
    problems.length = before;
  },

  async "the game opens without a network"() {
    const page = await open({ save: saved() });
    await page.evaluate(() =>
      navigator.serviceWorker.ready.then(
        (r) => r.active.state === "activated" || new Promise((done) => r.active.addEventListener("statechange", done)),
      ),
    );
    await page.context().setOffline(true);
    await page.reload();
    await screen(page, "title");
    await page.context().setOffline(false);
  },
};

const chosen = process.argv[2];
const waiting = Object.entries(journeys).filter(([name]) => !chosen || name.includes(chosen));
const results = [];

/** Takes journeys one after the other until none is left. */
async function walk() {
  for (let next; (next = waiting.shift());) {
    const [name, act] = next;
    const from = Date.now();
    try {
      await alone(act);
      console.log(`ok   ${name} (${Math.round((Date.now() - from) / 1000)} s)`);
      results.push(true);
    } catch (e) {
      console.log(`FAIL ${name}\n${e.stack}`);
      results.push(false);
    }
  }
}
// Four at a time: all at once, a fight played for real runs out of processor and never reaches its end.
await Promise.all(Array.from({ length: 4 }, walk));
await close();
if (problems.length) console.log(problems.join("\n"));
process.exit(results.every(Boolean) && !problems.length ? 0 : 1);
