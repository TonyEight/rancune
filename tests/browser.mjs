/** Opens the game in a browser with a chosen save, and gathers everything that goes wrong. */
import { AsyncLocalStorage } from "node:async_hooks";
import { existsSync } from "node:fs";
import { chromium } from "playwright";
import { newSave } from "../src/js/save.js";
import { PROLOGUE } from "../src/js/story.js";
import { serve } from "./serve.mjs";

/** Browser already present on cloud machines, or the one of Playwright. */
const path =
  process.env.CHROMIUM_PATH || ["/opt/pw-browsers/chromium"].find((p) => existsSync(p) && !existsSync(chromium.executablePath()));
const site = await serve();
const browser = await chromium.launch({
  executablePath: path,
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--ignore-gpu-blocklist",
    "--autoplay-policy=no-user-gesture-required",
  ],
});

/** Address of the game. */
export const address = site.url;

/** Pages opened by the journey under way: several of them go on at the same time. */
const journey = new AsyncLocalStorage();

/**
 * Runs a journey, then closes what it has opened: thirty games left open fill the memory of a machine.
 * @param {() => Promise<void>} act
 */
export async function alone(act) {
  const opened = [];
  try {
    await journey.run(opened, act);
  } finally {
    await Promise.all(opened.map((context) => context.close().catch(() => {})));
  }
}

/** Problems met on any page. */
export const problems = [];

/**
 * A save further in the game. The forms of the needles are chosen already, or their screen would come first everywhere.
 * @param {(s: ReturnType<typeof newSave>) => void} change
 */
export function saved(change = () => {}) {
  const s = newSave();
  s.started = true;
  s.told = PROLOGUE.length;
  s.settings.warned = true;
  s.hero.forms = ["fan", "bounce"];
  change(s);
  return s;
}

/**
 * Opens the game.
 * Machines without a graphics card draw slowly: unless drawn is asked, the 3D orders are received but not
 * carried out, and the game runs at its real speed.
 * @param {{ save?: object, raw?: string, size?: number[], touch?: boolean, options?: object, init?: () => void, drawn?: boolean, url?: string, friends?: (url: string) => boolean }} how
 *   friends: other sites that this journey is allowed to meet
 */
export async function open({
  save,
  raw,
  size = [390, 780],
  touch = false,
  options = {},
  init,
  drawn = false,
  url = site.url,
  friends = () => false,
} = {}) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: touch, isMobile: touch, ...options });
  journey.getStore()?.push(context);
  context.setDefaultTimeout(20000);
  const page = await context.newPage();
  page.on("pageerror", (e) => problems.push(`exception: ${e.stack}`));
  page.on("console", (m) => m.type() === "error" && !m.location().url.endsWith("favicon.ico") && problems.push(`console: ${m.text()}`));
  page.on(
    "request",
    (r) =>
      /^(data|blob):/.test(r.url()) || r.url().startsWith(url.split("#")[0]) || friends(r.url()) || problems.push(`request: ${r.url()}`),
  );
  if (!drawn && !process.env.PHOTOS)
    await page.addInitScript(() => {
      for (const k of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"])
        WebGL2RenderingContext.prototype[k] = () => {};
    });
  if (init) await page.addInitScript(init);
  if (save || raw)
    await page.addInitScript(
      (v) => sessionStorage.seeded || ((sessionStorage.seeded = 1), localStorage.setItem("rancune", v)),
      raw ?? JSON.stringify(save),
    );
  await page.goto(url);
  return page;
}

/** Name of the screen shown. */
export const screen = (page, name) => page.locator(`#screen.${name}`).waitFor();

/** Skips a dialogue, when there is one, until the given screen comes. */
export async function skipTo(page, name) {
  // A click waits for several pictures, and a talk drawn without a graphics card gives three per second.
  for (let i = 0; i < 40; i++) {
    if (await page.locator(`#screen.${name}`).count()) return;
    if (await page.locator("#screen.chapter .main").count())
      await page
        .locator("#screen.chapter .main")
        .click({ timeout: 8000 })
        .catch(() => {});
    // Whoever skips the beginning is shown two sentences instead.
    for (const way of [".skip", ".recap .main"])
      if (await page.locator(way).count())
        await page
          .locator(way)
          .click({ timeout: 8000 })
          .catch(() => {});
    await page.waitForTimeout(100);
  }
  await screen(page, name);
}

/** Above the city, with its calls and its menus. */
export const city = (page) => page.locator("#radio:not([hidden]) nav:not([hidden])").waitFor({ timeout: 40000 });

/** Opens one of the menus that stand above the city, or goes home. */
export const menu = async (page, key) => (await city(page), await page.locator(`#radio nav [data-key="${key}"]`).click());

/** Chooses one light: the named one, or the first. The keyboard does what a ship that stays in it would do. */
export const light = async (page, key) => {
  const one = key ? page.locator(`#radio .light[data-key="${key}"]`) : page.locator("#radio .light").first();
  await one.waitFor({ timeout: 40000 });
  const lit = await one.elementHandle();
  await one.press("Enter");
  // The choice is made when its light goes out.
  await page.waitForFunction((e) => !e.isConnected, lit);
};

/** Lets the voices and the scenes go by, and chooses the first light, until something is there. */
export async function through(page, until, choose = null) {
  for (let i = 0; i < 400; i++) {
    if (await page.locator(until).first().isVisible()) return;
    const quick = { timeout: 1500 };
    for (const way of ["#radio .pass", "#screen .skip", "#screen.dialogue .recap .main", "#screen.gains .main:not([data-trial])"])
      if (await page.locator(way).first().isVisible())
        await page
          .locator(way)
          .first()
          .click(quick)
          .catch(() => {});
    const door = page.locator("#radio:not([hidden]) .lights .light");
    if (!until.includes(".light") && (await door.count()) && !(await page.locator("#radio nav:not([hidden])").count()))
      await (choose ? page.locator(`#radio .light[data-key="${choose}"]`).or(door.first()).first() : door.first())
        .press("Enter", quick)
        .catch(() => {});
    await page.waitForTimeout(80);
  }
  if (process.env.PHOTOS) await page.screenshot({ path: `${process.env.PHOTOS}/stuck.png` });
  throw new Error(`${until} never came`);
}

/** Closes everything. */
export async function close() {
  await browser.close();
  site.stop();
}
