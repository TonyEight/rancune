/** Whole journeys in a real browser: from the first launch to an ending. PHOTOS=folder keeps pictures. */
import assert from "node:assert/strict";
import { close, open, problems, saved, screen, skipTo } from "./browser.mjs";
import { serve } from "./serve.mjs";

const photo = async (page, name) => process.env.PHOTOS && page.screenshot({ path: `${process.env.PHOTOS}/${name}.png` });
const reads = (page, selector) => page.locator(selector).first().innerText();
const kept = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("rancune")));
/** Words that only a programming mistake writes. */
const clean = async (page) => assert.doesNotMatch(await page.locator("body").innerText(), /undefined|null|NaN|\[object/);
const click = (page, name) => page.getByRole("button", { name }).click();

/** A pilot strong enough to win without skill: the journey checks the path, the robots check the fight. */
const strong = (more) =>
  saved((s) => {
    Object.assign(s, { step: "map" });
    Object.assign(s.hero, {
      level: 30,
      qualities: { power: 10, rate: 10, reflex: 10, will: 10 },
      rites: { swarm: 3, grasp: 3 },
      worn: ["swarm", "grasp"],
    });
    s.settings.level = "tale";
    more?.(s);
  });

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

const journeys = {
  async "first launch, prologue, level, first flight with the thumb"() {
    const page = await open({ touch: true, drawn: true });
    await screen(page, "warning");
    await clean(page);
    await click(page, "Réduire les éclats");
    await screen(page, "title");
    await click(page, "Comment jouer");
    await click(page, "Fermer");
    await click(page, "Signer");
    await screen(page, "dialogue");
    assert.match(await page.locator(".words .sr").textContent(), /Une étoile met des millions/);
    for (let i = 0; i < 6; i++) await click(page, "Suite");
    assert.equal(await reads(page, ".who"), "Capella Dorn");
    await skipTo(page, "choice");
    await click(page, /^Récit/);
    await skipTo(page, "night");
    assert.match(await reads(page, "h1"), /Première nuit/);
    assert.equal(await reads(page, ".about h2"), "L'embarcadère");
    assert.equal(await page.locator(".spot:not([aria-disabled])").count(), 1, "the first place comes first");
    await clean(page);
    const s = await kept(page);
    assert.deepEqual([s.started, s.settings.calm, s.settings.level, s.hours, s.step], [true, true, "tale", 5, "map"]);
    await click(page, "Y aller");
    await screen(page, "dialogue");
    await click(page, "Passer");
    await page.locator("#advice.on", { hasText: "Pose le pouce" }).waitFor();
    const finger = await page.context().newCDPSession(page);
    const touch = (type, x, y) => finger.send("Input.dispatchTouchEvent", { type, touchPoints: x ? [{ x, y }] : [] });
    await touch("touchStart", 200, 600);
    await page.locator("#advice.on", { hasText: "Garde le pouce posé" }).waitFor();
    await clean(page);
  },

  async "a place: fight, question, consequence, hour gone, then back later"() {
    const page = await open({ save: strong((s) => Object.assign(s, { oaths: ["fast"] })), size: [300, 520] });
    await click(page, "Reprendre");
    await skipTo(page, "night");
    assert.match(await reads(page, ".oaths"), /Jeûne/);
    await click(page, "Y aller");
    await click(page, "Passer");
    await page.locator("#rites button").nth(1).waitFor();
    await pilot(page, "#screen.result");
    await photo(page, "result");
    await clean(page);
    await page.locator(".shard").first().click();
    await skipTo(page, "choice");
    await click(page, /C'est moi qui le leur ai dit/);
    await screen(page, "dialogue");
    await click(page, "Passer");
    await screen(page, "gains");
    await clean(page);
    await click(page, "Continuer");
    await screen(page, "night");
    const s = await kept(page);
    assert.deepEqual([s.hours, s.done, s.place, s.oaths, s.flags], [4, { "1.quay": 2 }, null, [], ["confessed"]]);
    assert.equal(s.trust.suri, -1);
    assert.equal(s.hero.owned.length, 1);
    assert.ok(s.learned.rite + s.learned.set > 0, "the rites went off");
    await page.reload();
    await screen(page, "title");
    assert.match(await reads(page, ".where"), /Première nuit, 4 h avant Bételgeuse\. Niveau 3\d/);
  },

  async "a page closed after a won fight comes back to its question"() {
    const page = await open({ save: strong((s) => Object.assign(s, { place: "market", done: { "1.quay": 0 } })) });
    await click(page, "Reprendre");
    await skipTo(page, "gains");
    assert.match(await reads(page, ".gain strong"), /Essaim/);
    await click(page, "Continuer");
    await click(page, /Prendre le courant/);
    await skipTo(page, "gains");
    await click(page, "Continuer");
    await screen(page, "night");
    const s = await kept(page);
    assert.deepEqual([s.ashes, s.done["1.market"], s.hours], [40, 1, 4]);
  },

  async "falling twice offers a gentler level, and costs no hour"() {
    const weak = saved((s) => Object.assign(s, { step: "map", hours: 0, done: { "1.quay": 0 } }));
    weak.settings.level = "dawnless";
    const page = await open({ save: weak, size: [300, 520] });
    await click(page, "Reprendre");
    await skipTo(page, "night");
    await click(page, "Appeler l'étoile");
    await click(page, "Passer");
    // The ship stays under the star and does nothing.
    await page.mouse.move(150, 250);
    await page.locator("#screen.defeat").waitFor({ timeout: 150000 });
    await photo(page, "defeat");
    await clean(page);
    assert.equal(await page.getByRole("button", { name: /Passer en/ }).count(), 0);
    await click(page, "Repartir");
    await page.locator("#lives i").first().waitFor();
    await page.locator("#screen.defeat").waitFor({ timeout: 150000 });
    await click(page, /Passer en Cruel/);
    await page.locator("#lives i").nth(3).waitFor();
    const s = await kept(page);
    assert.deepEqual([s.best.falls, s.settings.level, s.step], [2, "cruel", "map"]);
  },

  async "the choice in front of a star is final and opens the next night"() {
    const page = await open({ save: saved((s) => Object.assign(s, { step: "verdict", hours: 0, voices: ["serac"] })) });
    await click(page, "Reprendre");
    await skipTo(page, "choice");
    await page.waitForTimeout(600);
    await photo(page, "verdict");
    await click(page, "Dévorer");
    await skipTo(page, "gains");
    assert.match(await page.locator(".gains").innerText(), /Couronne[\s\S]*Un nom s'efface/);
    await click(page, "Continuer");
    await skipTo(page, "night");
    const s = await kept(page);
    assert.deepEqual([s.night, s.hours, s.hero.pacts, s.hero.worn, s.voices], [2, 4, { betelgeuse: "devour" }, ["crown", null], []]);
    assert.match(await reads(page, "h1"), /Deuxième nuit/);
    assert.match(await reads(page, ".state"), /emprise 10/);
  },

  async "the last night closes some doors, and an ending starts the story again"() {
    const page = await open({ save: saved((s) => Object.assign(s, { night: 5, hours: 0, step: "verdict" })) });
    await click(page, "Reprendre");
    await skipTo(page, "choice");
    assert.equal(await page.locator(".answer.closed").count(), 1);
    await page.locator(".answer.closed").click({ force: true });
    assert.equal(await page.locator("#screen.choice").count(), 1, "a closed door stays closed");
    await click(page, /Laisser parler/);
    await skipTo(page, "defeat");
    await clean(page);
    await click(page, "Revenir au premier soir");
    await skipTo(page, "night");
    const s = await kept(page);
    assert.deepEqual([s.cycle, s.night, s.endings], [2, 1, ["night"]]);
    assert.match(await reads(page, "h1"), /2e histoire/);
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
    await skipTo(page, "night");
    await photo(page, "map");
    await click(page, /Coque/);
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
    await click(page, "Rites");
    await box.getByRole("button", { name: /^Rang.*Témoin/ }).click();
    assert.match(await box.locator(".note").innerText(), /deux rites/);
    await box.getByRole("button", { name: /^Rang.*Suture/ }).click();
    await box.getByRole("button", { name: /^Rang.*Témoin/ }).click();
    await box.getByRole("button", { name: /Élever Essaim/ }).click();
    await page.keyboard.press("Escape");
    await click(page, "Prêter serment");
    await box.getByRole("button", { name: /Souffle court/ }).click();
    await page.keyboard.press("Escape");
    await click(page, "Réglages");
    await box.getByRole("radio", { name: /Cruel/ }).check();
    await page.keyboard.press("Escape");
    const s = await kept(page);
    assert.deepEqual([s.hero.points, s.hero.qualities.power, s.hero.qualities.will, s.hero.set], [0, 1, 1, ["ash", "lid", "nail"]]);
    assert.deepEqual([s.lives, s.ashes, s.hero.rites.swarm, s.hero.worn, s.settings.level], [3, 5, 2, ["swarm", "witness"], "cruel"]);
    await click(page, "Y aller");
    await click(page, "Passer");
    await page.waitForTimeout(6000);
    await page.keyboard.press("Escape");
    await screen(page, "paused");
    await click(page, "Reprendre");
    await page.locator("#hud").waitFor();
    await page.locator("#pause").click();
    await click(page, "Quitter le combat");
    await screen(page, "night");
    assert.deepEqual([(await kept(page)).hours, (await kept(page)).lives], [3, 3]);
  },

  async "a game moves to another device with its code"() {
    const from = await open({ save: saved((s) => Object.assign(s, { night: 3, step: "map", hours: 2 })) });
    await click(from, "Réglages");
    await from.getByText("Continuer sur un autre appareil").click();
    const code = await from.getByLabel("Code de ma partie").inputValue();
    const to = await open({ save: saved() });
    await click(to, "Réglages");
    await to.getByText("Continuer sur un autre appareil").click();
    await to.getByLabel("Code reçu d'un autre appareil").fill(code.slice(0, -3));
    await click(to, "Reprendre cette partie");
    await to.locator("dialog [role=status]", { hasText: "incomplet" }).waitFor();
    await to.getByLabel("Code reçu d'un autre appareil").fill(code);
    await click(to, "Reprendre cette partie");
    await to.locator(".where", { hasText: "Troisième nuit, 2 h avant Mira" }).waitFor();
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
    await skipTo(page, "night");
    const s = await kept(page);
    assert.deepEqual([s.shape, s.night, s.hero.level, s.hero.rites], [2, 2, 6, { crown: 1 }]);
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
const results = await Promise.all(
  Object.entries(journeys)
    .filter(([name]) => !chosen || name.includes(chosen))
    .map(async ([name, act]) => {
      const from = Date.now();
      try {
        await act();
        console.log(`ok   ${name} (${Math.round((Date.now() - from) / 1000)} s)`);
        return true;
      } catch (e) {
        console.log(`FAIL ${name}\n${e.stack}`);
        return false;
      }
    }),
);
await close();
if (problems.length) console.log(problems.join("\n"));
process.exit(results.every(Boolean) && !problems.length ? 0 : 1);
