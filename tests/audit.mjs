/**
 * Accessibility of the menus: rules of axe, size of the targets, no sideways scrolling, keyboard focus.
 *
 * The fight itself is an action game on a canvas: what it cannot offer is written in the documentation.
 */
import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { dayOf, newDaily } from "../src/js/daily.js";
import { close, open, problems, saved, screen, skipTo } from "./browser.mjs";

const axe = await readFile(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const issues = [];
let seen = 0;

/** Checks what is on the screen now. */
async function check(page, where) {
  seen++;
  await page.waitForTimeout(500);
  // The page forbids foreign scripts: the tool goes through the debugger, not through a tag.
  const found = await page.evaluate(
    `${axe};axe.run(document.querySelector("dialog[open]") || document, { runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa", "best-practice"] }).then((r) => r.violations.map((v) => v.id + ": " + v.nodes.map((n) => n.target + " " + (n.any[0]?.message || "")).join(" | ")))`,
  );
  const more = await page.evaluate(() => {
    const out = [];
    const root = document.querySelector("dialog[open]") || document.body;
    if (document.documentElement.scrollWidth > innerWidth) out.push(`sideways scrolling: ${document.documentElement.scrollWidth}`);
    for (const el of root.querySelectorAll("button, summary, input:not([type=checkbox], [type=radio], .sr)")) {
      const b = el.getBoundingClientRect();
      if (b.width && (b.width < 44 || b.height < 44))
        out.push(
          `target ${Math.round(b.width)} x ${Math.round(b.height)}: ${el.textContent.slice(0, 30) || el.getAttribute("aria-label")}`,
        );
      if (b.width && (b.left < -1 || b.right > innerWidth + 1)) out.push(`outside the screen: ${el.textContent.slice(0, 30)}`);
    }
    if (!document.activeElement || document.activeElement === document.body) out.push("no focus");
    return out;
  });
  for (const x of [...found, ...more]) issues.push(`${where}: ${x}`);
}

/** Checks a window, tab by tab when it has some, with everything unfolded. */
async function tabs(page, where) {
  const all = await page.getByRole("tab").all();
  if (!all.length) return check(page, where);
  for (const tab of all) {
    await tab.click();
    for (const s of await page.locator("dialog section:not([hidden]) summary").all()) await s.click();
    await check(page, `${where}, ${await tab.innerText()}`);
  }
}

const rich = () =>
  saved((s) => {
    Object.assign(s, { step: "map", hours: 3, ashes: 60, lives: 3, voices: ["serac"], endings: ["pay"], done: { "1.quay": 0 } });
    s.best.night = 2;
    Object.assign(s.hero, {
      level: 5,
      points: 2,
      owned: ["tooth", "ash"],
      set: ["tooth"],
      rites: { swarm: 1, crown: 1 },
      slots: [2, 1],
      worn: ["swarm", null],
    });
  });
for (const [name, how] of Object.entries({
  phone: { size: [360, 640], touch: true },
  narrow: { size: [320, 568] },
  computer: { size: [1280, 720] },
})) {
  const first = await open(how);
  await screen(first, "warning");
  await check(first, `${name}, warning`);
  await first.locator("button.main").click();
  await first.getByRole("button", { name: "Signer" }).click();
  await first.locator("#coach .step").waitFor();
  await check(first, `${name}, the fall`);
  await first.locator("#coach button").click();
  await screen(first, "dialogue");
  await first.locator(".skip").click();
  await first.locator(".recap .main").click();
  await check(first, `${name}, legend`);
  await first.locator(".skip").click();
  await first.locator(".recap").waitFor();
  await check(first, `${name}, legend in short`);
  await first.locator(".recap .main").click();
  await first.locator(".skip").click();
  await first.locator(".recap").waitFor();
  await check(first, `${name}, beginning in short`);
  await first.locator(".recap .main").click();
  await first.locator("#coach .step").waitFor();
  await first.waitForTimeout(2500);
  await check(first, `${name}, first flight`);
  await first.close();

  const page = await open({ ...how, save: rich() });
  await screen(page, "title");
  await check(page, `${name}, title`);
  for (const label of ["Comment jouer", "Réglages", "Installer le jeu"]) {
    await page.getByRole("button", { name: label }).click();
    await tabs(page, `${name}, ${label}`);
    await page.keyboard.press("Escape");
  }
  await page.getByRole("button", { name: "Survie" }).click();
  await screen(page, "arena");
  await check(page, `${name}, survival`);
  await page.getByRole("button", { name: "Revenir à l'accueil" }).click();
  await screen(page, "title");
  await page.getByRole("button", { name: "Reprendre" }).click();
  await screen(page, "night");
  await check(page, `${name}, map`);
  for (const label of ["Rites", "Carnet", "Prêter serment"]) {
    await page.getByRole("button", { name: label }).click();
    await tabs(page, `${name}, ${label}`);
    await page.keyboard.press("Escape");
  }
  await page.getByRole("button", { name: "Carnet" }).click();
  await page.getByRole("tab", { name: "Pouvoirs" }).click();
  for (const s of await page.locator("dialog section:not([hidden]) summary").all()) await s.click();
  await check(page, `${name}, cards of the powers`);
  await page
    .getByRole("button", { name: /^Essayer/ })
    .first()
    .click();
  await page.locator("#coach .step").waitFor();
  await page.waitForTimeout(2500);
  await check(page, `${name}, trial of a rite`);
  await page.locator("#coach button").click();
  await page.locator("dialog .power").first().waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Coque/ }).click();
  await check(page, `${name}, hull`);
  await page.locator(".slot").first().click();
  await check(page, `${name}, shards`);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Revenir à la carte" }).click();
  await page.getByRole("button", { name: "Y aller" }).click();
  await screen(page, "dialogue");
  await check(page, `${name}, dialogue`);
  await page.getByRole("button", { name: "Relire" }).click();
  await check(page, `${name}, what was said`);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Passer" }).click();
  await page.waitForTimeout(6500);
  await page.locator("#pause").click();
  await screen(page, "paused");
  await check(page, `${name}, pause`);
  await page.close();

  const asks = await open({ ...how, save: saved((s) => Object.assign(s, { step: "map", place: "clinic", done: { "1.quay": 0 } })) });
  await asks.getByRole("button", { name: "Reprendre" }).click();
  await skipTo(asks, "gains");
  await check(asks, `${name}, gains`);
  await asks.getByRole("button", { name: "Continuer" }).click();
  await screen(asks, "choice");
  await check(asks, `${name}, question`);
  await asks.close();

  // The crossing: its door and its register, then a quay with the question.
  const ferry = await open({
    ...how,
    save: saved((s) => {
      Object.assign(s, { night: 4, best: { night: 4, hours: 8 }, step: "map" });
      Object.assign(s.crossing, {
        ...{ names: ["talia", "rene"], heard: ["talia"], nights: 1 },
        run: {
          ...{ seed: 21, pool: 30, pilot: "ilan", level: "fair", worn: [null, null], set: [], leg: 4, behind: [], spoke: 4 },
          aboard: ["talia", "mireille", "solange", "firmin"].map((id, i) => ({ id, rode: 3 - i, told: false })),
        },
      });
    }),
  });
  await ferry.getByRole("button", { name: /La traversée/ }).click();
  await tabs(ferry, `${name}, crossing`);
  await ferry.getByRole("button", { name: /Revenir au quai/ }).click();
  await ferry.locator(".answer").first().waitFor();
  await check(ferry, `${name}, crossing, the question`);
  await ferry.locator(".answer").nth(1).click();
  await ferry.getByRole("button", { name: "Continuer" }).click();
  await screen(ferry, "wharf");
  await ferry.locator(".soul.speaks").first().click();
  await check(ferry, `${name}, crossing, quay`);
  await ferry.close();

  // A ship that nobody flies, without touch because a raised thumb slows the time: the end of a crossing, then the three ways out of a defeat and the price of one of them.
  const sunk = await open({
    size: how.size,
    save: saved((s) => {
      Object.assign(s, { night: 4, best: { night: 4, hours: 8 }, step: "map" });
      s.crossing.run = {
        ...{ seed: 21, pool: 30, pilot: "ilan", level: "dawnless", worn: [null, null], set: [], leg: 5, behind: [], spoke: 4 },
        ...{ aboard: [{ id: "talia", rode: 4, told: true }], answer: "lie", sailing: true, lives: 1 },
      };
    }),
  });
  await sunk.getByRole("button", { name: /La traversée/ }).click();
  await sunk.getByRole("button", { name: /Reprendre la rade/ }).click();
  await sunk.locator("#screen.over").waitFor({ timeout: 120000 });
  await check(sunk, `${name}, crossing, names at the end`);
  await sunk.close();
  const fallen = await open({
    size: how.size,
    save: saved((s) => (Object.assign(s, { night: 2, step: "map", lives: 1 }), (s.settings.level = "dawnless"))),
  });
  await fallen.getByRole("button", { name: "Reprendre" }).click();
  await skipTo(fallen, "night");
  await fallen.getByRole("button", { name: "Y aller" }).click();
  await fallen.getByRole("button", { name: "Passer" }).click();
  await fallen.locator("#screen.defeat").waitFor({ timeout: 150000 });
  await check(fallen, `${name}, three ways out`);
  await fallen.getByRole("button", { name: /^Payer/ }).click();
  await check(fallen, `${name}, the price`);
  await fallen.close();

  // Survival: the choice after a wave, then the account of a lost attempt.
  const run = {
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
    ...{ perks: { point: 2, twins: 1 }, offer: ["echo", "tide", "point"], kills: 200, strikes: 3, longest: 40, time: 300, stars: 1 },
  };
  const attempt = (offer) =>
    open({
      ...how,
      save: saved((s) => {
        Object.assign(s, { night: 2, step: "map", done: { "1.quay": 0 } });
        s.best.night = 2;
        s.survival.run = { ...run, offer };
      }),
    });
  const arena = await attempt(run.offer);
  await arena.getByRole("button", { name: "Survie" }).click();
  await screen(arena, "arena");
  await check(arena, `${name}, attempt that waits`);
  await arena.getByRole("button", { name: /^Continuer/ }).click();
  await screen(arena, "perk");
  await check(arena, `${name}, reinforcement`);
  await arena.close();
  const lost = await attempt(null);
  await lost.getByRole("button", { name: "Survie" }).click();
  await lost.getByRole("button", { name: /^Continuer/ }).click();
  await lost.locator("#wave", { hasText: "Vague 9" }).waitFor();
  // A ship that does not move, once the hand is there.
  await lost.mouse.move(150, 330);
  await lost.mouse.down();
  await lost.locator("#screen.over").waitFor({ timeout: 150000 });
  await check(lost, `${name}, account`);
  await lost.close();

  // The pilots, a paint, an evolution, then the account of the challenge of the day.
  const day_ = dayOf(new Date());
  const far = (more) =>
    open({
      ...how,
      save: saved((s) => {
        Object.assign(s, { night: 5, step: "map", feats: ["rank", "ten"] });
        s.best.night = 5;
        for (const k of ["1.quay", "2.tunnel", "3.ferry", "4.camp", "4.patrol"]) s.done[k] = 0;
        more(s);
      }),
    });
  const crew = await far((s) => (s.survival.run = { ...run, forms: [null, null], pilot: "suri", offer: null }));
  await crew.getByRole("button", { name: "Survie" }).click();
  await check(crew, `${name}, pilots`);
  for (const [id, label] of Object.entries({ rites: "rites", shards: "shards", paint: "paints" })) {
    await crew.locator(`#tab-${id}`).click();
    await check(crew, `${name}, ${label} of the survival`);
  }
  await crew.getByRole("button", { name: "Les règles" }).click();
  await check(crew, `${name}, rules of the survival`);
  await crew.getByRole("button", { name: /^Continuer/ }).click();
  await crew.locator(".forms").waitFor();
  await check(crew, `${name}, evolution`);
  await crew.close();
  const ripe = await far((s) => (s.hero.forms = [null, null]));
  await ripe.getByRole("button", { name: "Reprendre" }).click();
  await ripe.locator(".forms").waitFor();
  await check(ripe, `${name}, needles of the story`);
  await ripe.close();
  const daily = await far((s) =>
    Object.assign(s.daily, { day: day_, run: { ...newDaily(day_), wave: 8, held: 7, lives: 1, forms: ["fan", null] } }),
  );
  await daily.getByRole("button", { name: "Survie" }).click();
  await daily.getByRole("button", { name: /^Défi du jour/ }).click();
  await daily.locator("#wave", { hasText: "Vague 8" }).waitFor();
  await daily.mouse.move(150, 330);
  await daily.mouse.down();
  await daily.locator("#screen.over").waitFor({ timeout: 150000 });
  await check(daily, `${name}, account of the challenge`);
  await daily.close();

  for (const night of [1, 7]) {
    const end = await open({ ...how, save: saved((s) => Object.assign(s, { night, hours: 0, step: "verdict" })) });
    await end.getByRole("button", { name: "Reprendre" }).click();
    await skipTo(end, "choice");
    await check(end, `${name}, choice of night ${night}`);
    if (night === 7) {
      await end.locator(".answer:not(.closed)").first().click();
      await end.locator(".skip").click();
      await end.getByRole("button", { name: "Lire ton histoire" }).waitFor();
      await check(end, `${name}, last page`);
      await end.getByRole("button", { name: "Lire ton histoire" }).click();
      await check(end, `${name}, book`);
    }
    await end.close();
  }

  // The day changes every colour: its screens are checked on their own.
  const day = await open({ ...how, save: saved((s) => Object.assign(s, { night: 5, hours: 0, step: "verdict", voices: ["serac"] })) });
  await day.getByRole("button", { name: "Reprendre" }).click();
  await day.locator(".skip").click();
  await day.locator(".closing").waitFor();
  await check(day, `${name}, false end`);
  await day.getByRole("button", { name: "Revenir à l'accueil" }).click();
  await screen(day, "title");
  await check(day, `${name}, title by day`);
  await day.getByRole("button", { name: "Réglages" }).click();
  await check(day, `${name}, settings by day`);
  await day.keyboard.press("Escape");
  await day.getByRole("button", { name: "Reprendre" }).click();
  await screen(day, "chapter");
  await check(day, `${name}, chapter by day`);
  await day.getByRole("button", { name: "Continuer" }).click();
  await screen(day, "dialogue");
  await check(day, `${name}, dialogue by day`);
  await day.locator(".skip").click();
  await screen(day, "night");
  await check(day, `${name}, map by day`);
  await day.getByRole("button", { name: "Carnet" }).click();
  await check(day, `${name}, notebook by day`);
  await day.close();
}
await close();
console.log(`${seen} screens, ${issues.length} issues`);
for (const x of [...new Set(issues), ...problems]) console.log(`- ${x}`);
process.exit(issues.length || problems.length ? 1 : 0);
