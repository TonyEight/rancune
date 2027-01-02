/** Entry point: puts the pieces together, runs the clock and tells the story in order. */
import { createBack } from "./back.js";
import { createBuzz } from "./buzz.js";
import { createAudio } from "./audio.js";
import { createControls } from "./controls.js";
import { createDirector } from "./director.js";
import { dressed } from "./books.js";
import { $, h, pause } from "./dom.js";
import { comeBack } from "./drive.js";
import { listen } from "./home.js";
import { createHud } from "./hud.js";
import { createStage } from "./render.js";
import {
  HEIRLOOMS,
  scarsOf,
  apply,
  asks,
  decide,
  dusk,
  finish,
  heard,
  LAST_NIGHT,
  leavePlace,
  lend,
  offer,
  openNight,
  placesOf,
  rest,
  wear,
} from "./fate.js";
import { canLeave, letGo, LOAN, missing, redeemable, sell, STARE, tempts, TEMPTING } from "./losses.js";
import { FIGHTS } from "./fights.js";
import { nightName } from "./map.js";
import { clamp } from "./math.js";
import { icon, ICONS } from "./panels.js";
import { nightAt, NIGHTS } from "./nights.js";
import { newFall, newLesson, newTrial } from "./practice.js";
import { echoesOf } from "./echoes.js";
import { allyOf } from "./limbs.js";
import { fall, isGreen, latest, load, newSave, win } from "./save.js";
import { closeDaily, dayOf, GUEST, LENGTH, newDaily, today } from "./daily.js";
import { earn, FEATS } from "./feats.js";
import { keepRank, rankOf } from "./ranks.js";
import { DEGREES, depthOf } from "./dark.js";
import {
  boost,
  DEEPER,
  count as tallyUp,
  choose,
  evolve,
  evolving,
  finishRun,
  kitOf,
  met,
  newRun,
  pass,
  ripe,
  suspend,
  worldOf,
  stay,
} from "./survival.js";
import { RITES } from "./rites.js";
import { relay } from "./relay.js";
import { photo } from "./photo.js";
import { createAlbum, snap } from "./plates.js";
import { goBack, reopen, restart, takeBack } from "./reopen.js";
import { tell } from "./book.js";
import { createScreens } from "./screens.js";
import { LEGEND, PORTRAITS } from "./links.js";
import { agenda, aidOf, answer } from "./calls.js";
import { newPassage } from "./passage.js";
import { createVoice } from "./voice.js";
import { callMoments, city, hurry, news, placeMoments, shardMoments, verdictMoments, wayMoments } from "./voyage.js";
import { AFTER_FALL, DEFEAT, ENDINGS, FALSE_END, PROLOGUE, STARS_SAY } from "./story.js";
import { ask, install, justUpdated, VERSION } from "./updates.js";
import { lasting, reflection } from "./vault.js";
import { AIRS, airOfHour, airOfPlace, TOUR } from "./airs.js";
import { bytesOf, inflate, rows } from "./squeeze.js";
import { outside, rally, newWorld, step, STEP } from "./world.js";
import { berth, endNight, LEGS, newNight, nightOf, readLink, sails, seaOf, wait } from "./crossing.js";

/** Longest slice of time handled at once: after a slow picture, the fight slows down instead of jumping. */
const LONGEST = 0.05;

/** Without a gesture for this long, in milliseconds, the time played stops. */
const IDLE = 120_000;

/** After such an absence, in milliseconds, the game says again where the story was. */
const AWAY = 12 * 3600_000;

/** Starts the game. */
async function start() {
  listen();
  const back = comeBack();
  const save = latest(load(), await reflection());
  const away = save.at > 0 && Date.now() - save.at > AWAY;
  dressed(save.settings);
  // The system asks for less movement: the game follows until the player says otherwise.
  if (!save.settings.warned && matchMedia("(prefers-reduced-motion: reduce)").matches)
    Object.assign(save.settings, { calm: true, shake: 0.3 });
  const taste = { calm: save.settings.calm, shake: save.settings.shake };
  const canvas = $("canvas");
  let stage;
  try {
    stage = createStage(
      canvas,
      rows(unfold($("#models"))),
      unfold($("#people")),
      rows(unfold($("#forge"))),
      bytesOf($("#textures").textContent),
    );
    if (!stage) throw new Error("WebGL 2 is missing");
  } catch (error) {
    console.error(error);
    $("#broken").hidden = false;
    return;
  }
  $("#models").remove();
  $("#people").remove();
  $("#forge").remove();
  $("#textures").remove();
  const audio = createAudio(save.settings);
  const director = createDirector(stage, taste);
  const controls = createControls(canvas, () => stage, save.settings.reach);
  const buzz = createBuzz(save.settings);
  const hud = createHud(controls, save, () => stage);
  const voice = createVoice(
    save,
    audio,
    () => stage,
    (line) => screens.heard(line),
  );
  /** Pictures of the night in progress, and the plates of the book. */
  const album = createAlbum(() => save);
  album.open();

  const screens = createScreens({
    save,
    audio,
    taste,
    director,
    stage,
    pose: (place) => pose(place),
    lesson: () => aside(lesson),
    album,
    reopenNight: (n) => reopenNight(n),
    startAgain: (what) => startAgain(what),
    trial: (id) => aside(() => trial(id)),
    replay: (what) => aside(() => replay(what)),
  });
  director.show = hud.cry;
  director.sound = audio.cue;
  // What the picture has held back is heard and felt when it is seen.
  director.hear = (w) => (audio.watch(w), buzz.watch(w));
  director.source = hud.spot;
  director.landed = controls.settle;
  for (const event of ["pointerdown", "keydown"])
    addEventListener(event, () => ((touched = performance.now()), audio.wake()), { capture: true });
  addEventListener("pointermove", () => (touched = performance.now()), { passive: true });

  /** Instant of the last gesture. */
  let touched = 0;

  /** The attempt in progress in the survival, or the one of the challenge of the day. */
  let attempted = null;

  /** The fight in progress, or null in the menus, and the instant when it started. */
  let world = null;
  let since = 0;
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

  /** Who follows a fight: the picture first, the ear and the hand with it, then the words. */
  const isPassage = (w) => w?.drill?.kind === "passage";
  const listeners = [
    (w) => director.hear({ ...w, events: director.watch(w) }),
    (w) => hud.watch(w),
    (w) => isPassage(w) && w.events.forEach(voice.hear),
  ];

  /** What the album waits for while nobody fights: a face that speaks, the city under her star. */
  let wish = null;
  /** The strike already photographed, seconds spent in front of a star at her greatest, and the last sky of a fall. */
  let [taken, great, lastSky] = [null, 0, ""];

  /**
   * Photographs what the plate of the night needs, in the task that has just drawn it.
   * @param {number} now
   */
  const witness = (now) => {
    if (wish && now > wish.at) {
      const { take } = wish;
      wish = null;
      take();
    }
    const w = world;
    if (!w || !running || w.drill || outside(w) || w.replay) return;
    const s = w.mode === "strike" && w.strike;
    if (s && s !== taken && s.links.length > 2 && s.i >= s.links.length - 1) {
      taken = s;
      const worth = s.links.length + s.inside / 2 + (s.perfect ? 1.5 : 0);
      if (!album.wants("strike", worth)) return;
      const places = s.links.map((f) => stage.seen(f.x, f.y));
      const middle = (k) => places.reduce((sum, p) => sum + p[k], 0) / places.length;
      return album.keep("strike", snap(canvas, [middle(0), 1 - middle(1)], stage.aspect > 1 ? 0.6 : 1, 1.58), worth);
    }
    const star = w.foes.find((f) => f.star);
    great = star?.phase === 3 && w.mode === "fight" ? great + 1 : 0;
    if (great > 150 && director.stop <= 0 && album.wants("star")) {
      const [u, v] = stage.seen(star.x, star.y);
      album.keep("star", snap(canvas, [u, 1 - v], stage.aspect > 1 ? 0.55 : 1, 1.13));
    }
  };

  /** One picture. */
  const frame = (now) => {
    requestAnimationFrame(frame);
    const real = (now - last) / 1000;
    last = now;
    if (paused || document.hidden) return;
    const dt = Math.min(LONGEST, Math.max(0.001, real));
    if (real < 0.2) adapt(real, now);
    if (save.started && real < 1 && now - touched < IDLE)
      for (const k of world && outside(world) ? ["all"] : ["story", "all"]) save.time[k] += real;
    let flow = 1;
    if (world && running) {
      const talks = isPassage(world);
      if (talks) world.drill.idle = !controls.ready;
      const waiting = director.flight || (!controls.ready && !talks);
      // The rules keep their step: a slower fight only makes fewer of them. The slowest speed goes with the record.
      flow = world.survival?.daily ? 1 : save.settings.flow;
      controls.flow = flow;
      world.slowest = Math.min(world.slowest, flow);
      // After the scene of a power, time comes back little by little: the hand finds its ship again.
      if (!waiting) spare += dt * flow * director.ease;
      while (spare >= STEP) {
        spare -= STEP;
        if (director.stop > 0) {
          spare = 0;
          break;
        }
        step(world, controls.read(world));
        if (world.fatal && !world.fatal.picture) {
          world.fatal.picture = director.pose(world, (w) => photo(canvas, stage, w));
          lastSky = snap(canvas, [0.5, 0.5], stage.aspect > 1 ? 0.4 : 1, 0.7);
        }
        const over = relay(world, listeners);
        if (over) {
          end?.(over.type);
          break;
        }
      }
      hud.draw(world);
      if (talks) voice.draw();
    }
    audio.follow(world && running ? world : null, director.away);
    director.band = world ? audio.lit() : null;
    director.frame(world, director.flight ? dt : dt * flow, spare);
    witness(now);
  };
  let paused = false;

  /** Opens the pause, during a fight only. */
  const halt = async () => {
    if (!world || !running || paused || director.flight) return;
    paused = true;
    controls.live = false;
    audio.sleep();
    hud.close();
    voice.hide(true);
    if (world.survival) (suspend(attempted, world), screens.keep());
    if (world.crossing) (wait(save.crossing.run, world), screens.keep());
    const what = await screens.paused(
      isPassage(world)
        ? "passage"
        : world.drill
          ? "drill"
          : world.survival
            ? "survival"
            : world.crossing
              ? "crossing"
              : world.replay
                ? "replay"
                : "fight",
    );
    audio.wake();
    paused = false;
    if (what === "leave") return end?.("leave");
    $("#hud").hidden = false;
    voice.hide(false);
    controls.live = true;
    controls.reset();
  };
  $("#pause").addEventListener("click", halt);
  addEventListener("keydown", (e) => {
    if (e.code === "KeyP" && world && running && !paused) {
      e.preventDefault();
      halt();
    }
    // A flight without danger is left with one key. Not at once: a last press may still be meant for the dialogue.
    if (
      e.code === "Enter" &&
      !e.repeat &&
      world?.drill &&
      running &&
      !paused &&
      performance.now() - since > (isPassage(world) ? 400 : 1500) &&
      !e.target.closest?.("button")
    ) {
      // The same press would then reach the button that started the flight, and start it again.
      e.preventDefault();
      if (isPassage(world)) hurry(world);
      else end?.("leave");
    }
  });
  createBack(() => Boolean(world && running && !paused) && (halt(), true), screens.notice);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return paused || audio.wake();
    halt();
    audio.sleep();
    // The page may never come back: what is known now is written now.
    if (save.started) screens.keep();
  });
  // Another tab went further with the same game: this one must not write over it.
  addEventListener("storage", async (e) => {
    if (e.key !== "rancune" || screens.stopped()) return;
    const at = JSON.parse(e.newValue ?? "null")?.at ?? 0;
    if (!screens.isBehind(at)) return;
    screens.stop();
    halt();
    await screens.dialog(
      "La partie continue ailleurs",
      h("p", { text: "Tu as joué dans un autre onglet. Celui-ci va reprendre la partie là où elle en est." }),
    );
    location.reload();
  });

  /** What the menus show behind them: the pose of the ship, then the star and the place of the sky. */
  let [posed, sky] = ["title", []];

  /** Prepares the sky of the menus. */
  const open = (...where) => director.open(...(sky = where));

  /** The hull remembers: stars eaten or soothed, and the wounds of the night. */
  const remember = () => (director.memory = { pacts: save.hero.pacts, scars: save.scars });

  /** Puts the ship in front of the camera, for the menus. */
  const pose = (place) => {
    posed = place;
    remember();
    const wide = stage.aspect > 1;
    director.hideShip = false;
    director.tour = null;
    director.berth = null;
    director.scripted = true;
    director.fade = 1;
    if (place === "title") {
      // A tall phone leaves a whole sky to the ship, a short one much less.
      const tall = innerWidth / innerHeight < 0.53;
      director.puppet = {
        x: 0,
        y: tall ? -1 : wide ? -1.4 : 0,
        size: tall ? 1.3 : wide ? 1.15 : 0.95,
        safe: 0,
        grip: 45,
        vx: 0,
        vy: 0,
        form: 1,
      };
      Object.assign(director.aim, { x: 0, y: 1.2, zoom: 1.08, roll: 0.06, yaw: 0.2, pitch: -0.25, speed: 1.2 });
      Object.assign(director, { starSize: wide ? 0.27 : 0.2, starAt: wide ? 0.62 : 0.33, starOpen: 1 });
      director.tour = nightAt(save.night).day ? null : TOUR;
    } else if (place === "quay") {
      // The ferry waits on the black water, in the part of the picture that the page leaves free.
      director.hideShip = true;
      Object.assign(director.aim, { x: 0, y: 0, zoom: 1, roll: 0, yaw: 0, pitch: 0, speed: 1.4 });
      Object.assign(director, { starSize: wide ? 0.14 : 0.1, starAt: 0.84, starOpen: 1 });
      const reach = stage.half * stage.aspect;
      director.berth = { x: wide ? -reach * 0.55 : -0.3, y: wide ? 0.6 : 6.1, size: wide ? 2.2 : 2, crew: [] };
    } else if (place !== "hull") {
      // The map and the dialogues: the city of the night, and its star that rises as the hours go.
      const near = 1 - Math.min(1, save.hours / nightAt(save.night).hours);
      director.hideShip = true;
      Object.assign(director.aim, { x: 0, y: 0, zoom: 1, roll: 0, yaw: 0, pitch: 0, speed: 1.4 });
      const { star, hours } = nightAt(save.night);
      if (place === "map") director.air = airOfHour(star, save.hours, hours);
      Object.assign(director, { starSize: (wide ? 0.16 : 0.1) + 0.07 * near, starAt: 0.79 - 0.02 * near, starOpen: near > 0.7 ? 1 : 0 });
    } else {
      // Between two fights the hull turns slowly, and shows how much of it Algol has taken.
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

  /**
   * Plays a fight. Resolves with "won", "over" or "leave", then the fight as it ended.
   * @param {string} name
   * @param {string} title
   */
  const fight = (name, title) => {
    const { night } = save;
    // After a defeat, the fight starts from the act that was reached.
    const again = save.again?.where === `${night}.${name}` ? save.again : null;
    const lent = save.lent === night;
    const w = newWorld({
      act: again?.act,
      lost: again?.lost,
      seed: night * 1000 + Object.keys(FIGHTS).indexOf(name) * 10 + save.best.falls + save.cycle * 7919,
      fight: name,
      night,
      hero: save.hero,
      lives: save.lives ?? undefined,
      grip: lent ? Math.max(save.grip, LOAN.grip) : save.grip,
      level: save.settings.level,
      fine: save.settings.fine,
      oaths: save.oaths,
      cycle: save.cycle,
      ally: allyOf(save, name),
      echoes: echoesOf(save, { star: name === nightAt(night).star, ally: allyOf(save, name) }),
      forms: save.hero.forms,
      depth: Math.max(depthOf(met(save).stars.length), lent ? LOAN.depth : 0),
      green: isGreen(save),
      warmth: above?.fervor,
      boost: (b) => boost(b, lentBy(save)),
    });
    w.me.veil = w.build.shell;
    // The ship is already in the sky: it goes on from where it was.
    if (above) Object.assign(w.me, { x: above.x, y: above.y });
    return fly(w, { ...flown(name, title), quick: Boolean(above) });
  };

  /** How the present fight is announced and accompanied. */
  const flown = (name, title) => {
    const { score, heat } = FIGHTS[name];
    return { star: nightAt(save.night).star, place: name, over: nightName(save.night), title, score, heat };
  };

  /**
   * A fight of the past, for its rank only: nothing else is written.
   * @param {{ where: string, night: number, id: string, fight: string, star: boolean, name: string }} what
   */
  const replay = async ({ where, night: n, id, fight: name, star, name: title }) => {
    const held = document.documentElement.className;
    for (let again = true, tries = 0; again; tries++) {
      const w = newWorld({
        seed: n * 1000 + 500 + tries,
        fight: name,
        night: n,
        hero: save.hero,
        level: save.settings.level,
        fine: save.settings.fine,
        depth: depthOf(met(save).stars.length),
        ally: allyOf({ ...save, night: n }, name),
        forms: save.hero.forms,
      });
      w.replay = true;
      dress(n);
      const { score, heat } = FIGHTS[name];
      const [how, ended] = await fly(w, { star: nightAt(n).star, place: star ? name : id, over: nightName(n), title, score, heat });
      if (how === "leave") break;
      pose("hull");
      const ranked = how === "won" ? rankOf(ended.tally, name) : null;
      const better = !!ranked && keepRank(save, where, ranked.rank);
      const feats = earn(save, { w: ended, rank: ranked?.rank });
      screens.keep();
      again = await screens.replayed(ended, ranked, better, feats);
    }
    document.documentElement.className = held;
  };

  /**
   * Flies through a fight that is ready, dangerous or not.
   * @param {object} w
   * @param {{ star: string, place: string, over: string, title: string, score: string, heat?: number, quick?: boolean }} how quick: the ship is already in the air
   */
  const fly = async (w, { star, place, over, title, score, heat = 0.35, quick = false, ways }) => {
    const talks = isPassage(w);
    world = w;
    since = performance.now();
    director.open(star, place);
    remember();
    Object.assign(director, { starSize: null, starAt: null, starOpen: 0 });
    controls.reset();
    controls.live = true;
    [spare, running] = [0, true];
    hud.open(world, () => end?.("leave"));
    voice.open(talks ? w : null, ways);
    if (title) hud.announce(over, title);
    audio.score(score, heat);
    if (!talks) audio.cue("launch");
    if (!quick) director.launch({ grip: world.grip });
    canvas.focus();
    // The music grows with the fight, with the wounds of the boss and with the fervour.
    const warm = setInterval(() => {
      if (!world) return;
      const boss = world.foes.find((f) => f.boss);
      const { i } = world.beat;
      audio.warm(
        (boss?.star ? 1 - 0.35 * (boss.life / boss.full) : heat + 0.16 * world.act + 0.02 * Math.max(0, i)) +
          0.05 * world.tier +
          0.12 * world.spree,
      );
    }, 1000);
    const how = await new Promise((done) => (end = done));
    end = null;
    clearInterval(warm);
    controls.live = false;
    const ended = world;
    if (how === "over") {
      audio.score(null);
      Object.assign(director, { impact: [], hurt: 1, barsWanted: 0.5 });
      await pause(1.5);
    } else if (how === "won") {
      // A touch or a key shortens the death of a star.
      const skip = () => director.skip();
      for (const type of ["pointerdown", "keydown"]) addEventListener(type, skip);
      while (director.busy) await pause(0.1);
      for (const type of ["pointerdown", "keydown"]) removeEventListener(type, skip);
      if (!w.drill && !outside(w) && !w.replay) audio.score("camp", 0.5);
      if (!talks) await pause(w.drill ? 0.4 : outside(w) ? 0.6 : 0.9);
    }
    running = false;
    world = null;
    hud.close();
    voice.open(null);
    // Between two flights of the same night, the sky does not change.
    if (!outside(w) && !talks) open(star);
    return [how, ended];
  };

  /** Where the ship is between two flights of the night, and the fervour it has gathered; null once it has landed. */
  let above = null;

  /** What those who were helped tonight lend, as the survival counts its reinforcements. */
  const lentBy = ({ aids }) => Object.fromEntries([...new Set(aids)].map((k) => [k, aids.filter((x) => x === k).length]));

  /**
   * Flies without danger: voices, gestures, lights to choose from. Resolves with what was chosen, in order, or null when
   * the player leaves for the title. ways: the menus that can be opened from there, whose name is then what resolves.
   * @param {object[]} moments see passage.js
   * @param {{ place?: string, air?: string, over?: string, title?: string, ways?: object[], map?: object[], heat?: number }} [how]
   */
  const soar = async (moments, { place = "calls", air, over, title, ways, map, heat = 0.3 } = {}) => {
    if (!moments.length) return [];
    const { star } = nightAt(save.night);
    const w = newPassage({
      hero: save.hero,
      night: save.night,
      seed: save.night * 77 + save.hours,
      moments,
      map,
      from: above,
      fervor: above?.fervor ?? 0,
      // Whoever reads slowly has more time here too.
      voices: clamp(save.settings.pace || 1, 0.8, 2),
    });
    const { starSize, starAt } = director;
    const flight = fly(w, { star, place, over, title, score: "camp", heat, quick: true, ways });
    if (air) director.air = air;
    if (map) Object.assign(director, { starSize, starAt });
    const [what, { me, fervor, drill }] = await flight;
    above = { x: me.x, y: me.y, fervor };
    if (typeof what === "object") return what;
    return what === "leave" ? null : drill.picks;
  };

  /** The first flight: five gestures, nothing to lose. */
  const lesson = () =>
    fly(newLesson(save.hero), {
      star: "betelgeuse",
      place: "pier",
      over: "Premier vol",
      title: "Sous l'oeil d'Algol",
      score: "hunt",
      heat: 0.2,
    });

  /** Ten seconds with a rite. */
  const trial = (id) =>
    fly(newTrial(save.hero, id), {
      star: nightAt(save.night).star,
      place: "pier",
      over: "Essai, sans danger",
      title: RITES[id].name,
      score: "hunt",
      heat: 0.4,
    });

  /**
   * Leaves a menu for a flight without danger, then puts everything back where it was: screen, dialogs, sky, music.
   * @param {() => Promise<any>} act
   */
  const aside = async (act) => {
    if (world) return;
    const screen = $("#screen");
    const boxes = [...document.querySelectorAll("dialog[open]")];
    const held = {
      nodes: [...screen.childNodes],
      hidden: screen.hidden,
      name: screen.className,
      top: screen.scrollTop,
      on: document.activeElement,
    };
    const [place, where, air, wanted] = [posed, sky, director.air, audio.wanted];
    for (const box of boxes) ((box.dataset.away = ""), box.close());
    screens.hide();
    await act();
    open(...where);
    pose(place);
    director.air = air;
    audio.score(...(wanted ?? [null]));
    screen.replaceChildren(...held.nodes);
    Object.assign(screen, { className: held.name, hidden: held.hidden, scrollTop: held.top });
    for (const box of boxes) (delete box.dataset.away, box.showModal());
    held.on?.focus?.({ preventScroll: true });
    // The gestures made there count: the advice of the fights knows them.
    if (save.started) screens.keep();
  };

  /**
   * Dialogue in front of the city, when there is something to say.
   * @param {Array<[string | null, string]>} lines
   * @param {string} [air]
   * @param {string} [recap] what is shown to whoever skips it
   * @param {{ head?: string, seen?: (i: number) => void }} [more] see talk.js
   */
  const talk = async (lines, air, recap, more) => {
    if (!lines.length) return;
    // She notices, once, the first time he looks at her without finding her.
    const at = lines.findIndex(([who]) => who?.startsWith("suri"));
    if (director.forgotten && at >= 0 && !save.flags.includes("stared")) {
      save.flags.push("stared");
      lines = [...lines.slice(0, at + 1), ...STARE, ...lines.slice(at + 1)];
    }
    pose("talk");
    if (air) director.enter(air);
    const read = save.aside ? (text) => saidBefore().has(text) : undefined;
    /** A face that answers the player is worth more than the one that speaks first. */
    const seen = (i) => {
      more?.seen?.(i);
      const sheet = $("#screen .sheet")?.offsetHeight ?? innerHeight * 0.38;
      // The part of the picture that the words leave free, whole: the plate cuts it as it needs.
      const free = 1 - sheet / innerHeight;
      const wide = stage.aspect > 1 ? 0.5 : 1;
      const take = () =>
        director.portrait && album.keep("face", snap(canvas, [0.5, free / 2], wide, (wide * innerWidth) / (free * innerHeight)));
      wish = save.started && lines[i][0] && (more?.answer || album.wants("face")) ? { at: performance.now() + 900, take } : null;
    };
    await screens.talk(lines, recap, { ...more, seen, read });
    wish = null;
  };

  /** Two years earlier: somebody flies, and falls. Nobody says who. */
  const fallen = async () => {
    director.enter("storm");
    await fly(newFall(save.hero), {
      star: "betelgeuse",
      place: "pier",
      over: "Port-Sel",
      title: "Deux ans plus tôt",
      score: "hunt",
      heat: 0.45,
    });
    audio.score(null);
    open("betelgeuse", "betelgeuse");
    director.enter("storm");
    // The last picture: no ship, no star, a light that comes on the black water.
    const seen = () => {
      director.speak(null);
      Object.assign(director, { starSize: 0, starAt: 1.4, hideShip: true, beacon: true });
    };
    await talk(AFTER_FALL.lines, undefined, AFTER_FALL.recap, { seen });
    director.beacon = false;
    audio.score("title", 0.5);
  };

  /** Before anybody speaks: what a falling star is, who stops it, and which city waits for five of them. */
  const legend = async () => {
    const seen = (i) => {
      const { star, air, size, at } = LEGEND.shots[i];
      open(star, star);
      director.enter(air);
      Object.assign(director, { starSize: size, starAt: at, starOpen: star === "algol" ? 1 : 0.4 });
    };
    await talk(
      LEGEND.shots.map(({ text }) => [null, text]),
      undefined,
      LEGEND.recap,
      { seen },
    );
    open(nightAt(1).star);
  };

  /**
   * Where and when a scene takes place, written above its first line.
   * @param {string} name
   */
  const headOf = (name) => {
    const { name: star, day } = nightAt(save.night);
    if (day || !save.hours) return name;
    return `${name}, ${save.hours > 1 ? `${save.hours} heures` : "une heure"} avant ${star}`;
  };

  /**
   * Tells the beginning up to one of its pieces, without ever telling one twice.
   * @param {number} upTo
   * @param {string} [air]
   */
  const recount = async (upTo, air) => {
    while (save.told < upTo) {
      const { lines, recap } = PROLOGUE[save.told];
      await talk(lines, air, recap);
      save.told++;
      screens.keep();
    }
  };

  /**
   * Fights until it is won or given up. Resolves with true once won.
   * @param {string} name
   * @param {string} title
   * @param {string | null} place null for the star
   */
  const beat = async (name, title, place) => {
    let risen = null;
    for (let falls = 0; ; above = null) {
      // Whoever has paid stands up in the same fight.
      const [how, w] = risen ? await fly(risen, { ...flown(name, title), quick: true }) : await fight(name, title);
      risen = null;
      if (how === "leave") return false;
      if (how === "over") {
        falls++;
        const { levels } = fall(save, w);
        screens.keep();
        pose("map");
        const what = await screens.defeat(w, levels, DEFEAT[save.best.falls % DEFEAT.length], falls, canLeave(save, place));
        if (what === "again") continue;
        if (what.sell) {
          sell(save, what.sell);
          [save.again, save.lives] = [null, 3];
          // Half of this has just been kept, and its dead have been counted.
          Object.assign(w.tally, { xp: w.tally.xp / 2, kills: 0, saved: 0 });
          rally(w, LOAN);
          dress();
          screens.keep();
          risen = w;
          continue;
        }
        if (what === "leave") {
          const { star, places } = nightAt(save.night);
          album.mourn(`${save.night}.${place}`, lastSky, {
            over: nightName(save.night),
            title: places[place].name,
            last: "La nuit s'est finie sans toi.",
          });
          const calling = agenda(save, placesOf(save));
          await talk(letGo(save, place), airOfPlace(star, place, name), undefined, { head: `${places[place].name}, sans toi` });
          answer(save, place, calling);
          screens.keep();
        }
        return false;
      }
      const where = `${save.night}.${place ?? name}`;
      const ranked = rankOf(w.tally, name);
      keepRank(save, where, ranked.rank);
      const gained = win(save, w, place);
      const feats = earn(save, { w, rank: ranked.rank });
      save.oaths = [];
      screens.keep();
      above = { x: w.me.x, y: w.me.y, fervor: w.fervor };
      if (place) {
        // The fight is over, the flight goes on: what it was worth is said in one line, above the city.
        wages = { rank: ranked.rank, levels: gained.levels, ashes: gained.ashes, feats };
        return true;
      }
      pose("hull");
      const choices = offer(save, save.night * 11 + Object.keys(save.done).length);
      // In front of a star, the story comes first: her rank only waits in the notebook.
      await screens.result(w, gained, choices, null, feats);
      above = null;
      return true;
    }
  };

  /**
   * Ends the story: last words, book, first evening again.
   * @param {string} id
   */
  const close = async (id) => {
    const lines = heard(save, ENDINGS[id].lines);
    const back = Boolean(save.aside);
    printPlate(ENDINGS[id].name);
    finish(save, id);
    if (!back) save.tale = Date.now();
    // The plates of the three last stories stay, with those of the story in progress.
    album.sweep(
      [save.tale, save.past?.tale, ...save.waiting.map((w) => w.tale), ...save.shelf.slice(-3).map((b) => b.tale)].filter(Boolean),
    );
    screens.keep();
    director.strike(3, 1);
    await talk(lines);
    pose("talk");
    await screens.theEnd(id, back);
    told = "";
  };

  /** What the last place was worth and has changed: said above the city. */
  let wages = null;
  let fresh = [];

  /**
   * What happens once a place is reached or won: voices, gesture, question, consequence. Written at the end only.
   * Resolves with false when the player goes back to the title before.
   */
  const settle = async () => {
    const id = save.place;
    const { star, places } = nightAt(save.night);
    const { fight, gives, answers = [], name } = places[id];
    const air = airOfPlace(star, id, fight);
    const calling = agenda(save, placesOf(save));
    if (id === "quay") await recount(3, air);
    // Among the names, her face comes back, for as long as one looks for her mother.
    if (id === "archives") director.forgotten = null;
    const { before, faces, after } = placeMoments(save, id);
    // A place that already gives a rite or a shard leaves nothing else.
    const shards = fight && !gives?.rite && !gives?.shard ? offer(save, save.night * 11 + Object.keys(save.done).length) : [];
    const last = shards.length ? [shardMoments(shards)] : [];
    const there = { place: fight ?? "calls", air, over: nightName(save.night), title: fight ? "" : name };
    let picks = await soar(faces.length ? before : [...before, ...last], there);
    if (!picks) return false;
    if (faces.length) {
      await talk(faces, air, undefined, { head: headOf(name) });
      const more = await soar([...after, ...last], { ...there, title: "" });
      if (!more) return false;
      picks = [...picks, ...more];
    }
    const said = answers[picks.find((p) => typeof p === "number")];
    const got = [...apply(save, gives), ...apply(save, said?.do)];
    const shard = picks.find((p) => shards.includes(p));
    if (shard) got.push(wear(save, shard));
    leavePlace(save, id, said ? answers.indexOf(said) : undefined);
    const left = answer(save, id, calling.includes(id) ? calling : [id]);
    const aid = aidOf(save, id);
    if (aid) lend(save, aid.id);
    dress();
    if (said?.do?.end) return close(said.do.end);
    fresh = news(save, { got, aid, left, wages });
    wages = null;
    screens.keep();
    screens.whisper();
    // Once something has been lived here, the browser is asked not to clean it away.
    lasting();
  };

  /** Goes to the star of the night. */
  const faceStar = async () => {
    const { star, name } = nightAt(save.night);
    above = null;
    rest(save);
    screens.keep();
    if (told !== star) {
      // Who she is, before the voices of her fire.
      const about = PORTRAITS[star];
      const first = about ? [[null, about.text]] : [];
      await talk([...first, ...heard(save, STARS_SAY[star].before)], undefined, STARS_SAY[star].recap, { head: `Devant ${name}` });
    }
    told = star;
    if (tempts(save)) {
      save.tempted = save.night;
      pose("talk");
      const id = await screens.price("Algol te fait une offre", TEMPTING);
      if (id) (sell(save, id), dress());
      screens.keep();
    }
    await beat(star, name, null);
  };
  let told = "";

  /**
   * Draws the plate of the night that ends: its pictures, and the answer of the player that weighed the most.
   * @param {string} [last] last words of the page
   */
  const printPlate = (last) => {
    const { places, title, star, name } = nightAt(save.night);
    const given = Object.entries(save.done)
      .filter(([k, i]) => k.startsWith(`${save.night}.`) && places[k.slice(2)]?.answers?.[i])
      .map(([k, i]) => [places[k.slice(2)], i]);
    const [place, i] = given.find(([p]) => p.main) ?? given.at(-1) ?? [];
    return album.close({
      over: `${nightName(save.night)}, ${star ? name : ""}`.replace(/, $/, ""),
      title,
      said: place && place.answers[i].name,
      last,
    });
  };

  /** Lines of the finished stories: a reopened night lets them go by. */
  const saidBefore = () => (heardBefore ??= new Set(save.shelf.flatMap((b) => [...tell(b).lines])));
  let heardBefore = null;

  /**
   * Reopens a night of the finished story, or goes back to the one that waits. The page starts again from the save.
   * @param {number | null} n
   */
  const reopenNight = async (n) => {
    if (n === null) goBack(save);
    else {
      const from = save.past.tale;
      reopen(save, n, Date.now());
      await album.inherit(from, save.tale, n);
    }
    screens.keep();
    location.reload();
  };

  /**
   * Starts the night or the story again, or takes back a story that waits. The page starts again from the save.
   * @param {"night" | "story" | number} what
   */
  const startAgain = async (what) => {
    const from = save.tale;
    if (typeof what === "number") takeBack(save, what);
    else {
      restart(save, what, Date.now(), newSave());
      if (what === "night") await album.inherit(from, save.tale, save.night);
    }
    screens.keep();
    location.reload();
  };

  /** In front of the beaten star. */
  const judge = async () => {
    const { star } = nightAt(save.night);
    const words = STARS_SAY[star];
    audio.score("title", 0.5);
    open(star, star);
    await talk(heard(save, words.beaten));
    pose("talk");
    if (save.night === LAST_NIGHT) return close(await screens.ending());
    if (!asks(star)) {
      printPlate();
      // Beaten stars that nobody can devour or soothe: the story turns by itself.
      const { day } = nightAt(save.night + 1);
      decide(save, null);
      screens.keep();
      if (!day) return;
      night();
      audio.score(null);
      pose("title");
      await screens.falseEnd();
      await welcome(FALSE_END.title);
      return;
    }
    // The choice is made with the ship, in front of what is left of her.
    let choice;
    while (!choice) [choice] = (await soar(verdictMoments(), { place: star, over: name, title: "" })) ?? (await welcome(), []);
    printPlate(choice === "devour" ? "Tu la laisses manger." : "Tu les laisses finir leur phrase.");
    const lines = heard(save, words[choice]);
    const back = redeemable(save).length ? await screens.ransom(HEIRLOOMS[star][choice]) : null;
    const got = decide(save, choice, back);
    dress();
    screens.keep();
    director.strike(choice === "devour" ? 2 : 3, 1);
    director.tremble(1);
    director.shock(0, 0, 2, 1.4);
    await screens.talk(lines);
    await screens.gains(got);
    screens.whisper();
  };

  /**
   * Waves until the last life, or until the player keeps the rest for later. Resolves with "again", "arena" or "home".
   * @param {object} run attempt of the survival, or of the challenge of the day
   */
  const attempt = async (run) => {
    let from = null;
    attempted = run;
    /** The challenge does not read the game of the player: it is the same for everybody. */
    const guest = run.day ? GUEST : save;
    for (;;) {
      if (run.rising) {
        // The star of the last wave has fallen: it is won. Whoever stays plays for more.
        director.hideShip = false;
        director.air = AIRS.dawn;
        audio.score("title", 0.6);
        const go = await screens.dawn(run);
        if (go === "home") {
          const beaten = finishRun(save, run, null, dayOf(new Date()));
          screens.keep();
          pose("talk");
          return screens.over(run, beaten, null, []);
        }
        stay(run);
        screens.keep();
      }
      if (run.offer) {
        director.hideShip = false;
        const id = await screens.perk(run);
        if (id === null) return "home";
        choose(run, id);
        screens.keep();
      }
      while (evolving(run) !== null) {
        evolve(run, await screens.form(run));
        screens.keep();
      }
      const w = worldOf(run, guest, from);
      if (run.wave === DEEPER && !from && !run.day && depthOf(met(save).stars.length) < w.depth)
        screens.notice(`La nuit s'épaissit : ${DEGREES[w.depth - 1].name} s'ouvre à toi jusqu'à la fin de cette survie.`);
      const { place, star } = w.survival;
      const [n, id] = place.split(".");
      const night = nightAt(Number(n));
      dress(Number(n));
      const [how, ended] = await fly(w, {
        star: star ?? night.star,
        place: star ?? night.places[id].fight,
        over: run.day ? `Défi du jour, vague ${run.wave} sur ${LENGTH}` : `Vague ${run.wave}`,
        title: star ? NIGHTS.find((x) => x.star === star).name : night.places[id].name,
        score: w.script.score,
        heat: Math.min(0.75, 0.35 + run.wave * 0.02),
        quick: from !== null,
      });
      if (how === "leave") return "home";
      if (how === "won") {
        pass(run, ended);
        from = ended.me;
        const last = run.day && run.wave >= LENGTH;
        if (!last) {
          for (const id of earn(save, { w: ended, run })) screens.notice(`Exploit : ${FEATS[id].name}. Une peinture t'attend en survie.`);
          screens.keep();
          continue;
        }
      }
      if (run.day) {
        if (how !== "won") tallyUp(run, ended);
        const closed = closeDaily(save, run);
        const feats = earn(save, { w: ended, run });
        screens.keep();
        pose("talk");
        return screens.dayOver(run, closed, ended, feats);
      }
      const beaten = finishRun(save, run, ended, dayOf(new Date()));
      const feats = earn(save, { w: ended, run });
      screens.keep();
      pose("talk");
      return screens.over(run, beaten, ended, feats);
    }
  };

  /** The survival, from its door to its door. The story waits where it was. */
  const survive = async () => {
    let what = "arena";
    while (what !== "home") {
      if (what === "arena") {
        night();
        audio.score("title", 0.6);
        pose("hull");
        what = await screens.arena();
        if (what === "home") break;
      }
      if (what === "daily") {
        const day = dayOf(new Date());
        const daily = today(save, day);
        // The first attempt of the day is written from its first second. The next ones are only for training.
        const run = daily.run ?? newDaily(day);
        if (daily.score === null) daily.run = run;
        screens.keep();
        what = await attempt(run);
        continue;
      }
      if (what !== "resume") {
        save.survival.run = newRun((Date.now() % 1e8) + 1, save.survival.level, kitOf(save));
        screens.keep();
      }
      what = await attempt(save.survival.run);
    }
    screens.whisper();
  };

  /** The crossing, from its door to its door: a quay, a stretch of water, five times. */
  const cross = async () => {
    const log = save.crossing;
    let what = "door";
    const sky = (leg) => dress(Number(nightOf(log.run.seed, log.run.pool).places[leg - 1].split(".")[0]));
    while (what !== "home") {
      if (what === "door") {
        night();
        audio.score("title", 0.6);
        pose("hull");
        what = await screens.ferry();
        if (what === "home") break;
      }
      if (what !== "resume") {
        const invited = what === "invite" && readLink(log.invite);
        const kit = kitOf(save);
        log.run = invited
          ? newNight(save, { ...invited, level: save.survival.level, shared: true })
          : newNight(save, { ...kit, seed: (Date.now() % 1e8) + 1, level: save.survival.level });
        if (invited) log.invite = null;
      }
      screens.keep();
      const { run } = log;
      let from = null;
      what = "home";
      for (;;) {
        sky(run.leg);
        if (!run.sailing) {
          pose("quay");
          audio.score("camp", 0.45);
          if (!(await screens.quay(run))) break;
          screens.keep();
        }
        const w = seaOf(run, save);
        if (from) Object.assign(w.me, { x: from.x, y: from.y });
        const [n, id] = w.crossing.place.split(".");
        const { star, places } = nightAt(Number(n));
        const [how, ended] = await fly(w, {
          star,
          place: places[id].fight,
          over: `La traversée, rade ${run.leg} sur ${LEGS}`,
          title: places[id].name,
          score: w.script.score,
          heat: 0.35 + 0.08 * run.leg,
        });
        if (how === "leave") break;
        if (how === "won") berth(run, ended);
        from = ended.me;
        if (how === "won" && run.leg <= LEGS) {
          screens.keep();
          continue;
        }
        const end = endNight(save, run, how === "won" ? null : ended);
        screens.keep();
        pose("quay");
        audio.score(how === "won" ? "title" : "camp", 0.5);
        what = await screens.ashore(run, end, how === "won" ? null : ended);
        break;
      }
    }
    director.berth = null;
    screens.whisper();
  };

  /**
   * The title, until the player goes into the story.
   * @param {string} [said]
   */
  const welcome = async (said) => {
    if (readLink(location.hash)) {
      // Somebody has sent a night of the crossing: it waits behind its door, even when that door is still closed.
      save.crossing.invite = location.hash.slice(1);
      history.replaceState(history.state, "", location.pathname + location.search);
      screens.keep();
      screens.notice(
        sails(save)
          ? "On t'envoie une nuit. Elle t'attend dans La traversée."
          : "On t'envoie une nuit. Elle t'attendra ici quand ta troisième étoile sera tombée.",
      );
    }
    for (;;) {
      night();
      pose("title");
      audio.score("title", 0.5);
      const way = await screens.title(said);
      if (way === "story") return;
      await (way === "crossing" ? cross() : survive());
    }
  };

  install();
  requestAnimationFrame(frame);
  /** The sixth night is a day: the ink and the paper change places, in the menus as in the picture. */
  const dress = (n = save.night) => {
    $("html").classList.toggle("day", Boolean(nightAt(n).day));
    director.scars = scarsOf(save);
    // What was sold to Algol: a face, a tune, the colours.
    const gone = missing(save);
    director.forgotten = gone.includes("suri") ? "suri" : null;
    director.colourless = gone.includes("colour");
    audio.forget(gone.includes("melody"));
  };
  const night = () => (dress(), open(nightAt(save.night).star));
  night();
  pose("title");
  if (!save.settings.warned) await screens.warning();
  if (justUpdated()) screens.notice(`C'est fait : version ${VERSION}.`);
  audio.score("title", 0.5);
  if (back === "ok") screens.sync();
  if (back === "refused") screens.notice("Google n'a pas donné l'accès. Ta partie reste enregistrée sur cet appareil.");
  const falling = () => (nightAt(save.night).day ? FALSE_END.title : undefined);
  await welcome(falling());
  let recall = away && save.step === "map";

  if (!save.started) {
    if (!save.told) (await fallen(), await legend());
    // He gives his eye by taking off: until then, both are his.
    director.taken = PROLOGUE[0].lines.length;
    await recount(1, "sodium");
    director.taken = null;
    if (save.told < 2) await lesson();
    audio.score("title", 0.5);
    await recount(2, "dusk");
    pose("talk");
    await screens.level();
    save.started = true;
    save.tale = Date.now();
    openNight(save);
    screens.keep();
  }

  /** Back to the title, and the ship lands. */
  const home = async () => {
    above = null;
    await welcome(falling());
  };

  /** Menus that the ship can open above the city. */
  const MENUS = {
    hull: () => screens.hull(),
    rites: () => screens.rites(),
    oaths: () => screens.oaths(),
    book: () => screens.notebook(),
    settings: () => screens.settings(),
  };

  /** Above the city: who calls, and where the player goes. Resolves with a place, "star" or "home". */
  const hover = async () => {
    for (;;) {
      pose("map");
      // The city under her star, with the marks of the nights before.
      wish = { at: performance.now() + 1500, take: () => album.keep("city", snap(canvas, [0.5, 0.5], stage.aspect > 1 ? 0.4 : 1, 0.72)) };
      const ways = Object.entries({
        hull: "Coque",
        rites: "Rites",
        oaths: "Serment",
        book: "Carnet",
        settings: "Réglages",
        home: "Accueil",
      }).map(([key, name]) => ({
        key,
        name,
        mark: icon(ICONS[key]),
        badge: key === "hull" ? save.hero.points : 0,
        act: () => end?.({ menu: key }),
      }));
      const left = save.hours ? `${save.hours} ${save.hours > 1 ? "heures" : "heure"} avant ${nightAt(save.night).name}` : "Il est l'heure";
      const what = await soar(callMoments(save, fresh), {
        over: nightName(save.night),
        title: left,
        ways,
        map: city(save),
        air: director.air,
      });
      wish = null;
      fresh = [];
      if (!what || what.menu === "home") return "home";
      if (!what.menu) return what[0];
      audio.cue("touch");
      pose(what.menu === "hull" ? "hull" : "map");
      await MENUS[what.menu]();
      screens.keep();
    }
  };

  for (;;) {
    ask();
    if (save.step === "verdict") {
      await judge();
      continue;
    }
    night();
    audio.score("camp", 0.5);
    for (let i = ripe(save); i !== null; i = ripe(save)) {
      pose("hull");
      save.hero.forms[i] = await screens.ripened(i);
      screens.keep();
    }
    if (recall) {
      pose("map");
      await screens.chapter();
      recall = false;
    }
    if (save.step === "opening") {
      above = null;
      // A story started again tells its beginning again.
      if (save.told < 2) await recount(2, "sodium");
      const { lines, event, recap } = dusk(save);
      await talk(lines, undefined, recap, { head: `${nightName(save.night)} : ${nightAt(save.night).title}` });
      const got = apply(save, event);
      fresh = news(save, { got });
      save.step = "map";
      screens.keep();
    }
    if (save.place) {
      if ((await settle()) === false) await home();
      continue;
    }
    const id = await hover();
    if (id === "home") {
      await home();
      continue;
    }
    if (save.told === 3) await recount(4);
    if (id === "star") {
      await faceStar();
      continue;
    }
    const place = nightAt(save.night).places[id];
    if (!place.fight) {
      save.place = id;
      continue;
    }
    const air = airOfPlace(nightAt(save.night).star, id, place.fight);
    if (!(await soar(wayMoments(save, id), { place: place.fight, air, over: nightName(save.night), title: place.name }))) {
      await home();
      continue;
    }
    await beat(place.fight, place.name, id);
  }
}

/**
 * Turns the bodies written in the page back into bytes: their size, a space, then what Deflate made of them.
 * @param {HTMLElement} box
 */
function unfold(box) {
  const text = box.textContent;
  const at = text.indexOf(" ");
  return inflate(bytesOf(text.slice(at + 1)), Number(text.slice(0, at)));
}

start();
