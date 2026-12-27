/** Entry point: puts the pieces together, runs the clock and tells the story in order. */
import { createAudio } from "./audio.js";
import { createControls } from "./controls.js";
import { createDirector } from "./director.js";
import { $, pause } from "./dom.js";
import { createHud } from "./hud.js";
import { createStage } from "./render.js";
import { decide, fall, load, offer, win } from "./save.js";
import { createScreens, nightName, waveName } from "./screens.js";
import { DEFEAT, linesBefore, PROLOGUE, VERDICT, VERDICTS } from "./story.js";
import { newWorld, step, STEP } from "./world.js";

/** Longest slice of time handled at once: after a slow picture, the fight slows down instead of jumping. */
const LONGEST = 0.05;

/** Music of each wave. */
const SCORES = ["hunt", "procession", "duel", "star"];

/** Starts the game. */
async function start() {
  const save = load();
  // The system asks for less movement: the game follows until the player says otherwise.
  if (!save.settings.warned && matchMedia("(prefers-reduced-motion: reduce)").matches)
    Object.assign(save.settings, { calm: true, shake: 0.3 });
  const taste = { calm: save.settings.calm, shake: save.settings.shake };
  const canvas = $("canvas");
  let stage;
  try {
    stage = createStage(canvas, unpack($("#models").textContent));
    if (!stage) throw new Error("WebGL 2 is missing");
  } catch (error) {
    console.error(error);
    $("#broken").hidden = false;
    return;
  }
  $("#models").remove();
  const audio = createAudio(save.settings);
  const director = createDirector(stage, taste);
  const controls = createControls(canvas, () => stage);
  const hud = createHud(controls, save);
  const screens = createScreens({ save, audio, taste, director });
  director.show = hud.cry;
  director.sound = audio.cue;
  for (const event of ["pointerdown", "keydown"]) addEventListener(event, () => audio.wake(), { capture: true });

  /** The fight in progress, or null in the menus. */
  let world = null;
  let [running, end] = [false, null];
  let [last, spare, slowness, checked] = [0, 0, 0.016, 0];
  let tried = null;

  /**
   * Lowers the resolution when the device is too slow. A screen limited to thirty pictures per second
   * gains nothing from it: the previous resolution then comes back for good.
   */
  const adapt = (dt, now) => {
    slowness += (dt - slowness) * 0.05;
    if (now - checked < 1800 || tried?.settled) return;
    checked = now;
    if (tried && slowness > tried.slowness * 0.93) {
      Object.assign(stage, { quality: tried.quality });
      tried = { settled: true };
    } else if (slowness > 0.021 && stage.quality > 0.2) {
      tried = { quality: stage.quality, slowness };
      stage.quality *= 0.72;
    } else tried = null;
  };

  /** One picture. */
  const frame = (now) => {
    requestAnimationFrame(frame);
    const real = (now - last) / 1000;
    last = now;
    if (paused || document.hidden) return;
    const dt = Math.min(LONGEST, Math.max(0.001, real));
    if (real < 0.2) adapt(real, now);
    if (world && running) {
      const waiting = director.flight || !controls.ready;
      if (!waiting) spare += dt;
      while (spare >= STEP) {
        spare -= STEP;
        if (director.stop > 0) {
          spare = 0;
          break;
        }
        step(world, controls.read(world));
        director.watch(world);
        audio.watch(world);
        hud.watch(world);
        const over = world.events.find((e) => e.type === "won" || e.type === "over");
        world.events.length = 0;
        if (over) {
          end?.(over.type);
          break;
        }
      }
      hud.draw(world);
    }
    audio.follow(world && running ? world : null);
    director.frame(world, dt, spare);
  };
  let paused = false;

  /** Opens the pause, during a fight only. */
  const halt = async () => {
    if (!world || !running || paused || director.flight) return;
    paused = true;
    controls.live = false;
    audio.sleep();
    hud.close();
    const what = await screens.paused();
    audio.wake();
    paused = false;
    if (what === "leave") return end?.("leave");
    $("#hud").hidden = false;
    controls.live = true;
    controls.reset();
  };
  $("#pause").addEventListener("click", halt);
  addEventListener("keydown", (e) => {
    if ((e.code === "Escape" || e.code === "KeyP") && world && running && !paused) {
      e.preventDefault();
      halt();
    }
  });
  document.addEventListener("visibilitychange", () => (document.hidden ? (halt(), audio.sleep()) : paused || audio.wake()));

  /** Puts the ship in front of the camera, for the menus. */
  const pose = (place) => {
    const wide = stage.aspect > 1;
    director.scripted = true;
    director.fade = 1;
    if (place === "title") {
      director.puppet = { x: 0, y: -1.4, size: 1.15, safe: 0, grip: 45, vx: 0, vy: 0, form: 2 };
      Object.assign(director.aim, { x: 0, y: 1.2, zoom: 1.08, roll: 0.06, yaw: 0.2, pitch: -0.25, speed: 1.2 });
      Object.assign(director, { starSize: wide ? 0.27 : 0.2, starAt: wide ? 0.62 : 0.33, starOpen: 1 });
    } else {
      // Between two waves the hull turns slowly, and shows how much of it Algol has taken.
      const grip = save.grip;
      const form =
        1 +
        Math.min(2, (save.hero.level - 1) * 0.12 + grip / 60 + Object.values(save.hero.pacts).filter((p) => p === "devour").length * 0.5);
      director.puppet = {
        x: wide ? -stage.half * stage.aspect * 0.42 : 0,
        y: wide ? 0 : 5.1,
        size: wide ? 3.1 : 1.75,
        safe: 0,
        pitch: -0.5,
        grip,
        vx: 0,
        form,
        get roll() {
          return 0.35 + Math.sin(director.time * 0.4) * 0.12;
        },
        dash: 0,
      };
      Object.assign(director.aim, { x: 0, y: 0, zoom: 1, roll: 0, yaw: Math.sin(director.time) * 0.1, pitch: 0, speed: 2 });
      Object.assign(director, { starSize: null, starAt: null, starOpen: 0 });
    }
  };

  /** Plays the wave written in the save. Resolves with "won", "over" or "leave". */
  const fight = async () => {
    const { night, wave } = save;
    world = newWorld({
      seed: night * 1000 + wave * 10 + save.best.falls,
      wave,
      night,
      hero: { ...save.hero, gentle: save.settings.gentle },
      lives: save.lives ?? undefined,
      grip: save.grip,
    });
    director.open(wave);
    Object.assign(director, { starSize: null, starAt: null, starOpen: 0 });
    controls.reset();
    controls.live = true;
    [spare, running] = [0, true];
    hud.open();
    hud.announce(nightName(night), waveName(night, wave));
    audio.score(SCORES[wave], wave === 3 ? 0.55 : 0.35);
    audio.cue("launch");
    director.launch({ grip: world.grip });
    canvas.focus();
    const heat = setInterval(() => {
      if (!world) return;
      const { beat } = world;
      const boss = world.foes.find((f) => f.boss);
      audio.score(SCORES[world.wave], boss ? 1 - 0.35 * (boss.life / boss.full) : 0.35 + 0.1 * Math.max(0, beat.i));
    }, 1000);
    const how = await new Promise((done) => (end = done));
    end = null;
    clearInterval(heat);
    controls.live = false;
    const ended = world;
    if (how === "over") {
      audio.score(null);
      Object.assign(director, { impact: [], hurt: 1, barsWanted: 0.5 });
      await pause(1.5);
    } else if (how === "won") {
      while (director.dying) await pause(0.1);
      audio.score("camp", 0.5);
      await pause(0.9);
    }
    running = false;
    world = null;
    hud.close();
    director.open(wave);
    return [how, ended];
  };

  install();
  requestAnimationFrame(frame);
  pose("title");
  if (!save.settings.warned) await screens.warning();
  audio.score("title", 0.5);
  await screens.title();

  if (!save.started) {
    Object.assign(director, { puppet: null, hideShip: true });
    await screens.talk(PROLOGUE);
    save.started = true;
    screens.keep();
  }

  let talked = "";
  for (;;) {
    director.hideShip = false;
    if (save.step === "verdict") {
      pose("camp");
      audio.score("title", 0.5);
      director.hideShip = true;
      director.open(3);
      director.hideShip = true;
      await screens.talk(VERDICT);
      const choice = await screens.verdict();
      decide(save, choice);
      screens.keep();
      director.strike(choice === "devour" ? 2 : 3, 1);
      director.tremble(1);
      director.shock(0, 0, 2, 1.4);
      await screens.talk(VERDICTS[choice].after);
      continue;
    }
    director.open(save.wave);
    pose("camp");
    audio.score("camp", 0.5);
    const here = `${save.night}.${save.wave}`;
    if (talked !== here) {
      talked = here;
      director.hideShip = true;
      await screens.talk(linesBefore(save.night, save.wave));
      director.hideShip = false;
    }
    await screens.camp();
    for (;;) {
      const [how, w] = await fight();
      if (how === "leave") break;
      if (how === "over") {
        const levels = fall(save, w);
        screens.keep();
        pose("camp");
        director.hideShip = true;
        if (await screens.defeat(w, levels, DEFEAT[save.best.falls % DEFEAT.length])) continue;
        break;
      }
      const choices = offer(save, save.night, save.wave);
      const levels = win(save, w);
      screens.keep();
      pose("camp");
      await screens.result(w, levels, choices);
      break;
    }
  }
}

/**
 * Keeps a copy of the game for playing without a network, when it is served by a site of its own.
 * Opened from a disk or inside another page, there is nothing to install.
 */
function install() {
  if (location.protocol !== "https:" && location.hostname !== "localhost") return;
  if (window.top !== window || !navigator.serviceWorker || !$("html").dataset.site) return;
  document.head.append(Object.assign(document.createElement("link"), { rel: "manifest", href: "rancune.webmanifest" }));
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

/**
 * Turns the models written in the page back into bytes.
 * @param {string} text
 */
function unpack(text) {
  const raw = atob(text.trim());
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes.buffer;
}

start();
