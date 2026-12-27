/** Whole journeys in a real browser: from the first launch to the second night. PHOTOS=folder keeps pictures. */
import assert from "node:assert/strict";
import { close, open, problems, saved, screen, skipTo } from "./browser.mjs";

const photo = async (page, name) => process.env.PHOTOS && page.screenshot({ path: `${process.env.PHOTOS}/${name}.png` });
const reads = (page, selector) => page.locator(selector).first().innerText();
const kept = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("rancune")));
/** Words that only a programming mistake writes. */
const clean = async (page) => assert.doesNotMatch(await page.locator("body").innerText(), /undefined|null|NaN|\[object/);

/** A pilot strong enough to win without skill: the journey checks the path, the robots check the fight. */
const strong = (more) =>
  saved(
    (s) => (
      Object.assign(s.hero, { level: 30, qualities: { power: 10, rate: 10, reflex: 10, will: 10 } }),
      (s.settings.gentle = true),
      more?.(s)
    ),
  );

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
    await page.waitForTimeout(110);
  }
  await photo(page, "stuck");
  throw new Error(`${until} never came`);
}

const journeys = {
  async "first launch, prologue, first flight with the thumb"() {
    const page = await open({ touch: true, drawn: true });
    await screen(page, "warning");
    await clean(page);
    await page.getByRole("button", { name: "Réduire les éclats" }).click();
    await screen(page, "title");
    await page.getByRole("button", { name: "Comment jouer" }).click();
    await page.getByRole("button", { name: "Fermer" }).click();
    await page.getByRole("button", { name: "Signer" }).click();
    await screen(page, "dialogue");
    assert.match(await page.locator(".words .sr").textContent(), /Une étoile met des millions/);
    for (let i = 0; i < 6; i++) await page.getByRole("button", { name: "Suite" }).click();
    assert.equal(await reads(page, ".who"), "Ilan Vesper");
    await skipTo(page, "camp");
    assert.equal(await reads(page, "h1"), "Les affamés");
    await clean(page);
    const s = await kept(page);
    assert.deepEqual([s.started, s.settings.calm, s.wave], [true, true, 0]);
    await page.getByRole("button", { name: "Décoller" }).tap();
    await page.locator("#advice.on", { hasText: "Pose le pouce" }).waitFor();
    const finger = await page.context().newCDPSession(page);
    const touch = (type, x, y) => finger.send("Input.dispatchTouchEvent", { type, touchPoints: x ? [{ x, y }] : [] });
    await touch("touchStart", 200, 600);
    await page.locator("#advice.on", { hasText: "Garde le pouce posé" }).waitFor();
    await clean(page);
  },

  async "winning a wave, choosing a shard, coming back later"() {
    const page = await open({ save: strong(), size: [300, 520] });
    await page.getByRole("button", { name: "Reprendre" }).click();
    await skipTo(page, "camp");
    await page.getByRole("button", { name: "Décoller" }).click();
    await pilot(page, "#screen.result");
    await photo(page, "result");
    await clean(page);
    const shard = page.locator(".shard").first();
    const name = await shard.locator("strong").innerText();
    await shard.click();
    await skipTo(page, "camp");
    assert.equal(await reads(page, "h1"), "Le cortège");
    assert.ok((await page.locator(".slot.full").innerText()).includes(name));
    await page.reload();
    await screen(page, "title");
    assert.match(await reads(page, ".where"), /Première nuit, Le cortège\. Niveau 3\d/);
  },

  async "falling, then trying again"() {
    const page = await open({ save: saved((s) => Object.assign(s, { wave: 3, lives: 1 })), size: [300, 520] });
    await page.getByRole("button", { name: "Reprendre" }).click();
    await skipTo(page, "camp");
    await page.getByRole("button", { name: "Décoller" }).click();
    // The ship stays under the star and does nothing.
    await page.mouse.move(150, 250);
    await page.locator("#screen.defeat").waitFor({ timeout: 150000 });
    await photo(page, "defeat");
    await clean(page);
    assert.equal((await kept(page)).best.falls, 1);
    await page.getByRole("button", { name: "Repartir" }).click();
    await page.locator("#lives i").nth(4).waitFor();
  },

  async "the choice is final and opens the second night"() {
    const page = await open({ save: saved((s) => Object.assign(s, { wave: 3, step: "verdict" })) });
    await page.getByRole("button", { name: "Reprendre" }).click();
    await skipTo(page, "choice");
    await page.waitForTimeout(600);
    await photo(page, "verdict");
    await page.getByRole("button", { name: "Dévorer" }).click();
    await skipTo(page, "camp");
    const s = await kept(page);
    assert.deepEqual([s.night, s.wave, s.hero.pacts["1"], s.hero.set], [2, 0, "devour", ["crown"]]);
    assert.match(await reads(page, ".sub"), /Deuxième nuit/);
    assert.match(await reads(page, ".level"), /emprise 22/);
  },

  async "points, shards, pause and leaving a wave"() {
    const page = await open({
      save: saved(
        (s) => (
          Object.assign(s.hero, { level: 4, points: 2, owned: ["tooth", "ash", "lid", "nail"], set: ["tooth", "ash", "lid"] }),
          (s.wave = 1)
        ),
      ),
      size: [1280, 720],
    });
    await page.getByRole("button", { name: "Reprendre" }).click();
    await skipTo(page, "camp");
    await photo(page, "camp-points");
    await page.getByRole("button", { name: /Puissance, 0 sur 10\. Ajouter/ }).click();
    await page.getByRole("button", { name: /Volonté, 0 sur 10\. Ajouter/ }).click();
    assert.equal(await page.getByRole("button", { name: /Ajouter un point/ }).count(), 0);
    await page.locator(".slot").first().click();
    await page
      .locator("dialog")
      .getByRole("button", { name: /Clou froid/ })
      .click();
    assert.match(await reads(page, "dialog .note"), /trois éclats/);
    await page
      .locator("dialog")
      .getByRole("button", { name: /Dent creuse/ })
      .click();
    await page
      .locator("dialog")
      .getByRole("button", { name: /Clou froid/ })
      .click();
    await photo(page, "shards");
    await page.keyboard.press("Escape");
    const s = await kept(page);
    assert.deepEqual([s.hero.points, s.hero.qualities.power, s.hero.qualities.will, s.hero.set], [0, 1, 1, ["ash", "lid", "nail"]]);
    await page.getByRole("button", { name: "Décoller" }).click();
    await page.waitForTimeout(6000);
    await page.keyboard.press("Escape");
    await screen(page, "paused");
    await photo(page, "pause");
    await page.getByRole("button", { name: "Reprendre" }).click();
    await page.locator("#hud").waitFor();
    await page.locator("#pause").click();
    await page.getByRole("button", { name: "Quitter la vague" }).click();
    await skipTo(page, "camp");
    assert.equal((await kept(page)).wave, 1);
  },

  async "a game moves to another device with its code"() {
    const from = await open({ save: saved((s) => Object.assign(s, { night: 3, wave: 2 })) });
    await from.getByRole("button", { name: "Réglages" }).click();
    await from.getByText("Continuer sur un autre appareil").click();
    const code = await from.getByLabel("Code de ma partie").inputValue();
    const to = await open({ save: saved() });
    await to.getByRole("button", { name: "Réglages" }).click();
    await to.getByText("Continuer sur un autre appareil").click();
    await to.getByLabel("Code reçu d'un autre appareil").fill(code.slice(0, -3));
    await to.getByRole("button", { name: "Reprendre cette partie" }).click();
    assert.match(await reads(to, "dialog details [role=status]"), /incomplet/);
    await to.getByLabel("Code reçu d'un autre appareil").fill(code);
    await to.getByRole("button", { name: "Reprendre cette partie" }).click();
    await to.locator(".where", { hasText: "Troisième nuit, Nova" }).waitFor();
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
