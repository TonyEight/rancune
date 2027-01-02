/**
 * Pages of the art book, then the pictures of the README. Each draw function runs in the page of tools/artbook.mjs: it receives the studio and
 * returns HTML. It can use nothing from this file, except what HELP gives it.
 */

import { LEGEND } from "../src/js/links.js";

/** Small tools written once and pasted in front of every plate. */
const HELP = `
const img=(src,style="")=>'<img src="'+src+'" style="'+style+'">';
const box=(x,y,w,h,src,cap="",more="")=>'<div class="panel" style="left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;'+more+'">'+img(src)+(cap?'<div class="cap">'+cap+'</div>':'')+'</div>';
const cut=(seed,n,style="")=>'<svg class="cuts" style="'+style+'" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">'+S.cuts(seed,n).map(c=>'<path class="'+(c.wide?'beam':'cut')+'" d="'+c.d+'"/>').join("")+'</svg>';
const rgb=(c,k=1)=>'rgb('+c.map(v=>Math.round(255*Math.min(1,Math.pow(Math.min(1,v*k),1/1.9)))).join(' ')+')';
const chips=(list)=>'<div class="chips">'+list.map(c=>'<i style="background:'+c+'"></i>').join("")+'</div>';
const folio=(n)=>'<div class="folio">'+n+'</div>';
const full=(w,foes,spoils)=>w.mode==="fight"&&w.foes.filter(f=>!f.dead&&!f.away&&f.y<6.8&&f.kind!=="soul").length>=foes&&w.spoils.length>=spoils;
`;

/** One plate. @param {(S: object) => string} draw @param {object} [more] */
const plate = (draw, more = {}) => ({ ...more, draw: `(S)=>{${HELP}return (${draw})(S)}` });

/** Portrait page of one person. */
const person = (n, who, air, name, line, text, moods) => ({
  tone: "ink",
  draw: `(S)=>{${HELP}
    const big=S.shoot(1080,1200,(t)=>{t.air("${air}",{way:[-.72,.5,.42]});t.back("${who === "nova" ? "burst" : "city"}",.4);t.look.city.shown=0;t.face("${who}","${moods[0][0]}",-.02,.06,.98,{turn:-.42,nod:-.04,roll:.03,gaze:[.1,.02]})});
    const small=${JSON.stringify(moods.slice(1))}.map(([m,cap,o],i)=>box(1080+(i%2)*360,600+(i>>1)*300,360,300,S.shoot(720,600,(t)=>{t.air("${air}",{way:[i%2?.8:-.8,.4,.45]});t.back(["window","lamps","rain","city"][i],.2+i*.2);t.look.city.shown=0;t.face("${who}",m,0,-.02,1.02,{turn:i%2?.36:-.36,...o})}),cap,"border:2px solid #0a090b"));
    const l=S.looks["${who}"];
    return img(big,"position:absolute;left:0;top:0;width:1080px;height:1200px")+cut(${n * 5 + 1},11,"clip-path:inset(0 720px 0 0);mask:radial-gradient(ellipse 380px 470px at 520px 520px,transparent 70%,#000)")+small.join("")
      +${JSON.stringify(`<div class="abs" style="left:1130px;top:58px;width:620px"><p class="kicker">Personnages</p><h1 style="margin:14px 0 16px">${name}</h1><p class="lead" style="margin-bottom:14px">${line}</p><p class="small">${text}</p></div>`)}
      +'<div class="abs" style="left:1130px;top:504px">'+chips([rgb(l.uSkin),rgb(l.uHair),rgb(l.uTips),rgb(l.uCloth),rgb(l.uTrim),rgb(l.uIris2[0]?l.uIris2:l.uIris,l.uIris2[0]?.8:1.6),rgb(l.uLips)])+'</div>'
      +'<div class="abs" style="left:34px;bottom:26px;font:800 40px/1 Lame,Shippori">${String(n).padStart(2, "0")}</div>'}`,
});

/** Every plate, by the name of its file. */
export const PLATES = {
  "00-couverture": plate(
    (S) => {
      const sky = S.shoot(1800, 1200, (t) => {
        t.air("tide", { way: [-0.4, 0.6, 0.5] });
        Object.assign(t.look.city, { shown: 1, height: 40, pitch: 0.08, x: 14 });
        Object.assign(t.look.star, { x: 0, y: 0.6, size: 0.27, power: 1, open: 1, hot: 1.3, reach: 1.5, tint: 0 });
        t.face("ilan", "hard", -0.62, 0.2, 0.84, { turn: 0.55, nod: 0.05, roll: 0.06, gaze: [0, 0.02] });
        t.face("nova", "angry", 0.62, 0.18, 0.84, { turn: -0.5, nod: 0.06, roll: -0.07, jaw: 0.35 });
        t.ship("ilan", 0, -0.12, 0.3, [-0.35, 0.3, 0.1], { form: 1.6 });
      });
      return (
        img(sky, "position:absolute;inset:0") +
        cut(
          9,
          22,
          "mask:radial-gradient(ellipse 230px 330px at 27% 45%,transparent 75%,#000),radial-gradient(ellipse 230px 330px at 74% 45%,transparent 75%,#000);mask-composite:intersect",
        ) +
        '<div class="abs" style="left:420px;bottom:66px;width:960px">' +
        S.wordmark() +
        "</div>" +
        '<p class="abs" style="left:0;right:0;bottom:34px;text-align:center;font:600 28px/1 Barlow;color:#ece4d5;text-shadow:0 0 12px #000,0 0 4px #000">Carnet de direction artistique</p>'
      );
    },
    { tone: "ink", quality: 0.86 },
  ),
  "01-titre": plate((S) => {
    const eye = (style) =>
      `<div class="abs" style="overflow:hidden;${style}"><div style="position:absolute;width:3150px;left:-1730px;top:-235px">${S.wordmark()}</div></div>`;
    return (
      '<div class="abs" style="left:80px;top:56px;width:1500px"><p class="kicker">Le nom</p><h1 style="margin-top:14px">Sept lettres taillées à la lame</h1></div>' +
      '<div class="abs" style="left:420px;top:196px;width:1340px">' +
      S.wordmark() +
      "</div>" +
      '<div class="abs" style="left:0;bottom:0;width:100%;height:392px;background:#0a090b"></div>' +
      eye("left:80px;bottom:46px;width:430px;height:470px;background:#8e0d10") +
      '<div class="abs" style="left:560px;bottom:62px;width:540px;color:#ece4d5"><h2>L\'oeil dans la coque</h2><p class="small" style="margin-top:10px">Le "ū" est la coque d\'un bac vue de face. Le trait au-dessus est une paupière qui tombe. Entre les deux, l\'oeil rouge reste ouvert. Il manque toujours une place dans ce bac.</p></div>' +
      '<div class="abs" style="left:1150px;bottom:62px;width:570px;color:#ece4d5"><h2>De l\'encre au sang</h2><p class="small" style="margin-top:10px">Chaque lettre part du noir et finit dans le rouge, comme une lame rangée trop vite. Le liseré d\'os est ébréché coup par coup. Le 4 et le 3 prennent la place de deux voyelles : un numéro de billet à la place d\'un nom.</p></div>' +
      '<div class="abs" style="left:560px;bottom:312px;width:1180px;color:#ece4d5;font:800 50px/1 Lame;letter-spacing:.05em;white-space:nowrap">ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789</div>' +
      cut(3, 8, "mask:linear-gradient(#000 0 14%,transparent 18%)") +
      `<div class="folio light">01</div>`
    );
  }),
  "02-ilan": person(
    2,
    "ilan",
    "tide",
    "Ilan Vesper",
    "34 ans. Il a dit à quarante et une personnes que le bac suivant arrivait.",
    "Ancien secouriste. Son oeil droit appartient à Algol. Les marques noires qui le traversent sont l'échelle de tirant d'eau d'une coque : elles disent jusqu'où l'eau est montée.",
    [
      ["hard"],
      ["angry", "Colère", { jaw: 0.9 }],
      ["grief", "Chagrin", {}],
      ["shock", "Stupeur", { jaw: 0.6 }],
      ["tired", "Cinquième nuit", {}],
    ],
  ),
  "03-nova": person(
    3,
    "nova",
    "ember",
    "Nova Vesper",
    "Sa soeur. Elle avait une place dans le bac, elle n'est pas montée.",
    "Elle a signé avant lui, et reste dehors par choix. Ses mèches passent devant l'oeil qu'elle a cédé, sans le cacher. Le rouge lui appartient autant qu'au danger.",
    [["angry"], ["wry", "Ironie", {}], ["sad", "Regret", {}], ["hard", "Refus", {}], ["tender", "Avant tout cela", {}]],
  ),
  "04-suri": person(
    4,
    "suri",
    "mint",
    "Suri Kanté",
    "29 ans, infirmière. Elle met une assiette de trop, sans savoir pour qui.",
    "Liée à Véga, qui recoud. Tresses serrées, chignon haut, anneaux d'or : tout est attaché pour que rien ne tombe dans une plaie. Sa clinique reste allumée toute la nuit.",
    [
      ["calm"],
      ["smile", "Accueil", { jaw: 0.35 }],
      ["doubt", "Doute", {}],
      ["fear", "Alarme", { jaw: 0.4 }],
      ["sad", "L'assiette de trop", {}],
    ],
  ),
  "05-dorn": person(
    5,
    "dorn",
    "brass",
    "Capella Dorn",
    "58 ans, commande les Veilleurs. Elle a vendu son propre nom en premier.",
    "Raie au milieu, lunettes, col fermé. Elle ne hausse jamais la voix. Ses verres prennent la lumière avant elle, si bien qu'on ne sait pas tout de suite ce qu'elle regarde.",
    [["hard"], ["wry", "Offre", {}], ["ask", "Question", { jaw: 0.3 }], ["tired", "Compte", {}], ["angry", "Ordre", { jaw: 0.6 }]],
  ),
  "06-ville": plate((S) => {
    const one = (who, mood, air, back, o) =>
      S.shoot(1140, 1400, (t) => {
        t.air(air, { way: [-0.7, 0.55, 0.45] });
        t.back(back, 0.35);
        t.look.city.shown = 0;
        t.face(who, mood, 0, 0.02, 0.86, o);
      });
    return (
      '<div class="abs" style="left:80px;top:60px"><p class="kicker">Personnages</p><h1 style="margin-top:14px">Ceux du quai</h1></div>' +
      box(80, 200, 530, 650, one("awa", "tender", "neon", "lamps", { turn: 0.36 })) +
      box(635, 200, 530, 650, one("josue", "tired", "storm", "rain", { turn: -0.38 })) +
      box(1190, 200, 530, 650, one("child", "ask", "sodium", "window", { turn: 0.3, nod: -0.06 })) +
      '<div class="note" style="left:80px;top:880px;width:510px"><b>Awa Kanté</b>57 ans, couturière, la mère de Suri. Le foulard vient de son propre atelier. Polie, attentive, jamais dupe.</div>' +
      '<div class="note" style="left:635px;top:880px;width:510px"><b>Josué</b>Il a attendu jusqu\'à quatre heures, puis il a nagé. La barbe suit la mâchoire quand il parle.</div>' +
      '<div class="note" style="left:1190px;top:880px;width:510px"><b>L\'enfant au gilet</b>Un gilet orange trop grand. De grands yeux, un nez court, une voix qui compte ses pas.</div>' +
      cut(12, 9, "mask:linear-gradient(transparent 88%,#000 92%)") +
      folio("06")
    );
  }),
  "07-emotions": plate((S) => {
    const all = [
      ["calm", "calme"],
      ["sad", "tristesse"],
      ["grief", "chagrin"],
      ["angry", "colère"],
      ["hard", "dureté"],
      ["fear", "peur"],
      ["shock", "stupeur"],
      ["smile", "sourire"],
      ["tender", "tendresse"],
      ["wry", "ironie"],
      ["doubt", "doute"],
      ["tired", "fatigue"],
      ["ask", "question"],
      ["away", "ailleurs"],
    ];
    const who = ["suri", "ilan", "nova", "dorn", "josue", "awa", "suri", "awa", "nova", "ilan", "josue", "dorn", "ilan", "suri"];
    const airs = ["mint", "tide", "ember", "brass", "storm", "neon", "frost"];
    return (
      '<div class="abs" style="left:80px;top:52px;width:1640px"><p class="kicker">Jeu des visages</p><h1 style="margin-top:14px">Quatorze humeurs</h1><p class="small" style="position:absolute;right:0;top:8px;width:700px">Chaque réplique du jeu porte une humeur. Elle agit sur les sourcils, les paupières, les coins de la bouche, la mâchoire, la nuque et le regard. Les lèvres suivent les lettres du texte.</p></div>' +
      all
        .map(([m, cap], i) =>
          box(
            80 + (i % 7) * 236,
            196 + Math.floor(i / 7) * 330,
            224,
            318,
            S.shoot(448, 636, (t) => {
              t.air(airs[i % 7], { way: [i % 2 ? 0.75 : -0.75, 0.45, 0.45] });
              t.back(["window", "lamps", "rain", "city"][i % 4], (i * 0.37) % 1);
              t.look.city.shown = 0;
              t.face(who[i], m, 0, -0.03, 0.84, { turn: i % 2 ? 0.3 : -0.3, jaw: m === "angry" || m === "shock" ? 0.6 : undefined });
            }),
            cap,
          ),
        )
        .join("") +
      '<div class="abs" style="left:80px;top:874px;width:300px"><h2>La parole</h2><p class="small" style="margin-top:8px">"Il ne manque personne." Six formes de bouche, tirées des lettres.</p></div>' +
      [
        ["i", 0.25, 0, 0.5],
        ["e", 0.5, 0.1, 0.1],
        ["m", 0, 0.1, 0],
        ["an", 1, 0, 0.15],
        ["p", 0, 0.1, 0],
        ["o", 0.62, 1, 0],
      ]
        .map(([l, jaw, round, wide], i) =>
          box(
            400 + i * 220,
            874,
            208,
            230,
            S.shoot(624, 690, (t) => {
              t.air("mint", { way: [-0.6, 0.4, 0.6] });
              t.back("window", 0.1);
              t.face("suri", "calm", 0, 0.98, 2.3, { turn: -0.12, jaw, round, wide });
            }),
            l,
          ),
        )
        .join("") +
      folio("07")
    );
  }),
  "08-vaisseau": plate(
    (S) => {
      const hero = S.shoot(1800, 1200, (t) => {
        t.air("tide", { way: [-0.5, 0.7, 0.5], key: 1.2 });
        Object.assign(t.look.city, { shown: 1, height: 60, pitch: 0.24 });
        Object.assign(t.look.star, { x: 0.86, y: 0.62, size: 0.2, power: 1, open: 1, hot: 1.2, reach: 1.4, tint: 1 });
        t.ship("ilan", -0.03, 0.0, 0.58, [-0.55, 0.42, 0.24], { form: 2.1, beat: 0.4 });
      });
      return (
        img(hero, "position:absolute;inset:0") +
        cut(27, 14, "mask:radial-gradient(ellipse 520px 560px at 48% 50%,transparent 72%,#000)") +
        '<div class="abs" style="left:80px;top:64px;width:640px;text-shadow:0 0 18px #000,0 0 6px #000"><p class="kicker">Le vaisseau d\'Ilan</p><h1 style="margin:14px 0 20px">Algol, à l\'arrêt</h1></div>' +
        '<div class="abs" style="left:80px;bottom:56px;width:560px;padding:22px 26px;background:#0a090be6"><p class="small">La coque d\'un bac, en verre noir. Sur le pont, soixante sièges vides. Quand l\'emprise monte, les deux moitiés du pont se soulèvent comme des paupières, et l\'oeil d\'Algol regarde.</p></div>' +
        folio("08")
      );
    },
    { tone: "ink", quality: 0.86 },
  ),
  "09-vaisseau-details": plate(
    (S) => {
      const one = (state, air = "storm") =>
        S.shoot(1000, 1000, (t) => {
          t.air(air, { way: [-0.5, 0.6, 0.6], key: 1.2 });
          t.back("rain", 0.2);
          t.ship("ilan", 0, 0.02, 0.45, [-0.18, 0.16, 0], { time: 2, ...state });
        });
      const forms = [
        [{ form: 1 }, "Au repos : les paupières sont closes"],
        [{ form: 2, beat: 0.5 }, "Emprise à moitié : l'oeil s'entrouvre"],
        [{ form: 3, beat: 0.5 }, "Possession : une seconde paire de lames"],
      ];
      const lives = [
        [
          { form: 1.4, pacts: { betelgeuse: "soothe", antares: "soothe", mira: "soothe", capella: "soothe" } },
          "Quatre étoiles apaisées : coutures d'or",
        ],
        [
          { form: 2.4, pacts: { betelgeuse: "devour", antares: "devour", mira: "devour", capella: "devour" } },
          "Quatre étoiles dévorées : leurs pièces restent",
        ],
        [{ form: 1.6, scars: 3, pacts: { betelgeuse: "devour", mira: "soothe" } }, "Une nuit de blessures, et deux choix contraires"],
      ];
      return (
        '<div class="abs" style="left:60px;top:40px;width:1680px"><p class="kicker">Le vaisseau d\'Ilan</p><h1 style="margin-top:10px">La coque se souvient</h1></div>' +
        [...forms, ...lives]
          .map(([state, cap], i) => box(60 + (i % 3) * 566, 176 + (i > 2 ? 492 : 0), 548, 474, one(state, i > 2 ? "tide" : "storm"), cap))
          .join("") +
        folio("09")
      );
    },
    { tone: "ink" },
  ),
  "10-ennemis": plate((S) => {
    const all = [
      ["mask", "Masque", 0.62],
      ["horned", "Cornu", 0.44],
      ["pilgrim", "Pèlerin", 0.42],
      ["lantern", "Lanterne", 0.44],
      ["bell", "Cloche", 0.5],
      ["weaver", "Fileuse", 0.42],
      ["buoy", "Bouée", 0.56],
      ["wagon", "Wagon", 0.56],
      ["mistress", "Maîtresse", 0.48],
      ["quill", "Plume", 0.44],
      ["sting", "Dard d'Antarès", 0.46],
      ["palm", "Main", 0.34],
    ];
    const airs = ["iris", "ember", "sodium", "brass", "verdigris", "neon", "tide", "tide", "iris", "frost", "verdigris", "ember"];
    return (
      '<div class="abs" style="left:80px;top:52px;width:1640px"><p class="kicker">Bestiaire</p><h1 style="margin-top:14px">Ce que la rancune habite</h1><p class="small" style="position:absolute;right:0;top:8px;width:640px">Chaque ennemi se reconnaît à sa silhouette avant de tirer. Chacun a sa matière et sa tache du temps : porcelaine laquée, corne brûlée, métal mangé par le sel. Leurs tirs, eux, restent rouges.</p></div>' +
      all
        .map(([k, cap, z], i) =>
          box(
            80 + (i % 6) * 275,
            196 + Math.floor(i / 6) * 462,
            263,
            450,
            S.shoot(526, 900, (t) => {
              t.air(airs[i], { way: [-0.55, 0.6, 0.55], key: 1.15 });
              t.back("city", 0.2);
              t.body(k, 0, 0.02, z * 0.98, [0.12, i % 2 ? -0.35 : 0.35, k === "quill" ? -0.4 : 0], { seed: i });
            }),
            cap,
          ),
        )
        .join("") +
      folio("10")
    );
  }),
  "11-etoiles": plate(
    (S) => {
      const all = [
        ["betelgeuse", "Bételgeuse", "ember", "Elle se voile avant de frapper."],
        ["antares", "Antarès", "verdigris", "La queue vient avant elle."],
        ["mira", "Mira", "iris", "Elle s'éteint pour qu'on l'approche."],
        ["capella", "Capella", "brass", "Quatre soleils qui n'en font qu'un."],
        ["algol", "Algol", "frost", "Celle qui te porte."],
      ];
      return (
        all
          .map(([k, , air], i) =>
            img(
              S.shoot(360, 1200, (t) => {
                t.air(air);
                Object.assign(t.look.city, { shown: 1, height: 30, pitch: 0.02, x: i * 13 });
                t.star(k, 0, 0.18, 0.21, 1);
              }),
              `position:absolute;left:${i * 360}px;top:0;width:360px;height:1200px`,
            ),
          )
          .join("") +
        '<div class="abs" style="left:0;top:0;width:100%;height:300px;background:linear-gradient(#0a090bdd 45%,transparent)"></div>' +
        '<div class="abs" style="left:60px;top:52px"><p class="kicker">Les étoiles</p><h1 style="margin-top:14px">Cinq nuits, cinq couleurs</h1></div>' +
        all
          .map(
            ([, name, , line], i) =>
              `<div class="abs" style="left:${i * 360}px;bottom:0;width:360px;height:220px;padding:26px 28px;background:#0a090bd9;border-left:3px solid #0a090b"><h2>${name}</h2><p class="small" style="margin-top:8px">${line}</p></div>`,
          )
          .join("") +
        folio("11")
      );
    },
    { tone: "ink" },
  ),
  "12-ambiances": plate((S) => {
    const all = [
      ["sodium", "Sodium", "lampadaires allumés pour personne"],
      ["tide", "Marée", "sous l'eau, ou presque"],
      ["neon", "Néon", "la halle et les tunnels"],
      ["storm", "Orage", "celui qui n'éclate pas"],
      ["mint", "Menthe", "la clinique à quatre heures"],
      ["ember", "Braise", "quelque chose brûle derrière"],
      ["dawn", "Aube", "juste avant qu'il se décide"],
      ["brass", "Laiton", "poussière d'or"],
      ["iris", "Iris", "coeur d'étoile violette"],
      ["verdigris", "Vert-de-gris", "cuivre sous la pluie"],
      ["frost", "Givre", "le ciel d'Algol"],
      ["dusk", "Crépuscule", "la ville au repos"],
    ];
    return (
      '<div class="abs" style="left:80px;top:52px;width:1640px"><p class="kicker">Couleur</p><h1 style="margin-top:14px">Douze ambiances</h1><p class="small" style="position:absolute;right:0;top:8px;width:700px">Une ambiance règle le ciel, les nuages, le béton, les lampes, les enseignes et les deux lumières des visages. La première nuit en traverse au moins six. L\'encre reste noire partout.</p></div>' +
      all
        .map(([k, name, line], i) => {
          const a = S.airs[k],
            [x, y] = [80 + (i % 4) * 412, 196 + Math.floor(i / 4) * 312];
          return (
            box(
              x,
              y,
              400,
              218,
              S.shoot(800, 436, (t) => {
                t.air(k);
                Object.assign(t.look.city, { shown: 1, height: 22 + (i % 3) * 14, pitch: 0.02 + (i % 2) * 0.1, x: i * 17 });
                Object.assign(t.look.star, { x: (i % 3) * 0.7 - 0.7, y: 0.55, size: 0.22, power: 1, open: 0, hot: 1, tint: 0 });
              }),
            ) +
            `<div class="abs" style="left:${x}px;top:${y + 218}px;width:400px;height:20px;display:flex">${[a.top, a.low, a.cloud, a.wall, a.lamp, a.neon, a.key, a.fill].map((c) => `<i style="flex:1;background:${rgb(c)}"></i>`).join("")}</div>` +
            `<p class="abs small" style="left:${x}px;top:${y + 244}px;width:400px"><b style="font:800 25px/1 Lame,Shippori">${name}</b> - ${line}</p>`
          );
        })
        .join("") +
      folio("12")
    );
  }),
  "13-port-sel": plate(
    (S) => {
      const view = (air, w, h, city, star) =>
        S.shoot(w, h, (t) => {
          t.air(air);
          Object.assign(t.look.city, { shown: 1, ...city });
          Object.assign(t.look.star, { power: 1, open: 0, hot: 1.2, reach: 1.4, tint: 0, ...star });
        });
      return (
        box(0, 0, 1800, 640, view("dawn", 1800, 640, { height: 26, pitch: 0.06, x: 26 }, { x: 1.5, y: 0.5, size: 0.42, open: 0.9 })) +
        box(0, 650, 890, 550, view("sodium", 1780, 1100, { height: 9, pitch: -0.1, x: 0 }, { x: 0.5, y: 0.46, size: 0.24 }), "La rue") +
        box(900, 650, 900, 550, view("verdigris", 1800, 1100, { height: 46, pitch: 0.3, x: 0 }, { power: 0 }), "Le plongeon") +
        '<div class="abs" style="left:80px;top:64px;width:760px;text-shadow:0 0 18px #000,0 0 5px #000"><p class="kicker">Décor</p><h1 style="margin:14px 0 18px">Port-Sel, ville vide</h1><p class="lead">Béton strié, rouille aux angles, enseignes qui clignotent pour personne. Quelques fenêtres sont allumées. Il n\'y a plus d\'habitants depuis deux ans.</p></div>' +
        folio("13")
      );
    },
    { tone: "ink" },
  ),
  "14-combat": plate(
    (S) => {
      const far = (w) => w.mode === "fight";
      const shots = [
        S.fight(900, 930, "market", 5, (w) => full(w, 3, 1) && w.foes.some((f) => f.kind === "bearer" && f.y < 6)),
        S.fight(900, 780, "quay", 3, (w) => w.mode === "held" && (window.heldFor = (window.heldFor ?? 0) + 1) > 16),
        S.fight(900, 780, "pier", 4, (w, d) => d.time > 14 && far(w) && w.orbs.length > 12),
        S.fight(900, 780, "betelgeuse", 4, (w) => w.mode === "strike"),
        S.fight(900, 780, "antares", 6, (w, d) => d.time > 16 && far(w) && w.orbs.length > 8),
      ];
      return (
        box(0, 0, 900, 900, shots[0]) +
        box(910, 0, 440, 595, shots[1], "Le temps figé") +
        box(1360, 0, 440, 595, shots[2], "Les tirs restent rouges") +
        box(910, 605, 440, 595, shots[3], "L'impact") +
        box(1360, 605, 440, 595, shots[4], "Antarès") +
        '<div class="abs" style="left:0;top:900px;width:900px;height:300px;padding:44px 80px 0;background:#0a090b"><p class="kicker">En jeu</p><h1 style="margin:14px 0 14px;font-size:62px">La planche en mouvement</h1><p class="small" style="width:660px">Images prises pendant de vrais combats, joués par un robot. Le trait est redessiné douze fois par seconde, la caméra reste fluide.</p></div>' +
        folio("14")
      );
    },
    { tone: "ink" },
  ),
  "15-equipage": plate(
    (S) => {
      const at = (x, y, w, h, air, cap, line, draw) =>
        box(
          x,
          y,
          w,
          h,
          S.shoot(w * 2, h * 2, (t) => (t.air(air, { way: [-0.55, 0.6, 0.55], key: 1.15 }), t.back("city", 0.2), draw(t))),
          cap + " : " + line,
        );
      const fish = [
        [-0.3, 0.55, 0.5],
        [0.28, 0.62, -0.4],
        [0.62, 0.18, -0.9],
        [-0.62, 0.05, 0.9],
        [-0.18, 0.06, 0.2],
        [0.24, -0.26, -0.2],
        [-0.42, -0.5, 0.5],
        [0.52, -0.6, -0.4],
      ];
      const spine = [
        [0.17, 0.4, 0.1],
        [0.27, 0.57, 0.45],
        [0.2, 0.73, 1.1],
        [-0.02, 0.8, 1.6],
        [-0.24, 0.76, 2],
        [-0.4, 0.62, 2.5],
      ];
      return (
        '<div class="abs" style="left:80px;top:52px;width:1640px"><p class="kicker">Bestiaire</p><h1 style="margin-top:14px">L\'équipage noyé</h1><p class="small" style="position:absolute;right:0;top:8px;width:640px">Six ennemis venus du port. Chacun garde un reste de l\'évacuation, et sa silhouette dit comment lui répondre : ce qui est couvert, ce qui est nu, ce qui brille, ce qui relie.</p></div>' +
        at(80, 196, 540, 450, "neon", "Battant", "sa porte arrête tout, son dos est nu", (t) =>
          t.body("bearer", 0, 0.02, 0.62, [0.16, 0.42, 0.02], { seed: 1 }),
        ) +
        at(630, 196, 540, 450, "verdigris", "Alevins", "rien tout seuls, une mâchoire ensemble", (t) =>
          fish.forEach(([x, y, r], i) => t.body("fry", x * 0.82, y * 0.9, 0.27, [0.1, r, r * 0.8], { seed: i })),
        ) +
        at(1180, 196, 540, 450, "tide", "Murène", "elle vient toujours après son ombre", (t) => {
          spine.forEach(([x, y, a], i) => t.body("vertebra", x, y, 0.33 * (1 - i * 0.07), [0, 0, -a], { ...S.pigments.eel, seed: i }));
          t.body("eel", 0.02, -0.12, 0.56, [0.1, 0.35, -0.3], { seed: 2 });
        }) +
        at(80, 656, 540, 450, "mint", "Passeur", "il ramène ceux que tu abats", (t) =>
          t.body("ferrier", 0, -0.04, 0.5, [0.06, -0.3, 0.05], { seed: 3 }),
        ) +
        at(630, 656, 540, 450, "sodium", "Naufrageur", "plus il a volé, plus il brille", (t) =>
          t.body("thief", 0, 0.04, 0.58, [0.12, 0.28, 0], { seed: 4 }),
        ) +
        at(1180, 656, 540, 450, "iris", "Amarrés", "une seule corde pour deux", (t) => {
          t.body("moored", -0.58, 0, 0.48, [0.1, 0.35, 0.1], { seed: 5 });
          t.body("moored", 0.58, 0, 0.48, [0.1, -2.8, -0.1], { seed: 6 });
        }) +
        '<svg class="abs" style="left:1180px;top:656px" width="540" height="450"><path d="M128 222Q270 372 412 222" fill="none" stroke="#070708" stroke-width="15"/><path d="M128 222Q270 372 412 222" fill="none" stroke="#ece4d5" stroke-width="8" stroke-dasharray="13 3"/></svg>' +
        folio("15")
      );
    },
    { tone: "ink" },
  ),
  "16-depouilles": plate(
    (S) => {
      // Those of the last two nights are a surprise: they are not on the plate.
      const all = [
        ["mask", "Masque"],
        ["horned", "Cornu"],
        ["pilgrim", "Pèlerin"],
        ["lantern", "Lanterne"],
        ["bearer", "Battant"],
        ["fry", "Alevins"],
        ["bell", "Cloche"],
        ["weaver", "Fileuse"],
        ["watcher", "Veilleur"],
        ["buoy", "Bouée"],
        ["eel", "Murène"],
        ["ferrier", "Passeur"],
        ["thief", "Naufrageur"],
        ["wagon", "Wagon"],
        ["moored", "Amarrés"],
      ];
      const hues = { pale: "#cce0f0", bone: "#ece4d5", gold: "#e8a93a", violet: "#b592f0", jade: "#56c9a5" };
      // The shape says what the spoil does: a point strikes, a shield protects, a drop helps.
      const shapes = {
        point: ["Une pointe frappe", "M0-18 18 14H-18Z", 5, 0.56],
        shield: ["Un bouclier protège", "M-15-15H15V4L0 17-15 4Z", -2, 0.68],
        drop: ["Une goutte aide", "M0-19C6-9 14-3 14 5A14 14 0 0 1-14 5C-14-3-6-9 0-19Z", 4, 0.66],
      };
      const row = ([family, [title, shape, low, k]], n) => {
        const top = 190 + n * 318;
        const cards = all
          .map(([foe, who]) => ({ who, ...S.spoil(foe) }))
          .filter((s) => s.family === family)
          .map((s, i) => {
            const c = hues[s.hue];
            return `<div class="abs" style="left:${60 + i * 242}px;top:${top + 44}px;width:232px;text-align:center"><svg width="124" height="124" viewBox="-20 -20 40 40"><path d="${shape}" fill="#070708" stroke="${c}" stroke-width="1.8" stroke-linejoin="round"/><path transform="translate(${-12 * k} ${low - 12 * k}) scale(${k})" fill="${c}" fill-rule="evenodd" d="${s.glyph}"/></svg><h2 style="color:${c};margin:2px 0 5px">${s.name}</h2><p class="small" style="padding:0 8px">${s.text}</p><p class="small" style="opacity:.72">${s.who}</p></div>`;
          })
          .join("");
        return `<p class="kicker abs" style="left:80px;top:${top}px">${title}</p>${cards}`;
      };
      return (
        '<div class="abs" style="left:80px;top:52px;width:1640px"><p class="kicker">Bestiaire</p><h1 style="margin-top:14px">Ce qu\'ils laissent</h1><p class="small" style="position:absolute;right:0;top:8px;width:640px">Un ennemi pris dans une constellation laisse son pouvoir, et il agit dès qu\'on le touche. Un dessin plein, une couleur, jamais de rouge : ce qui se ramasse ne ressemble pas à ce qui blesse.</p></div>' +
        Object.entries(shapes).map(row).join("") +
        folio("16")
      );
    },
    { tone: "ink" },
  ),
  "17-flotte": plate(
    (S) => {
      const all = [
        ["ilan", "Ilan", "La coque d'un bac, soixante sièges vides.", { form: 1.5 }],
        ["nova", "Nova", "Une épave ressoudée, une aile prise ailleurs, un harpon.", {}],
        ["suri", "Suri", "Un hydravion de secours, une lampe de clinique, des ailes recousues.", { time: 0.13 }],
        ["watcher", "Les Veilleurs", "Tous les mêmes. La plaque du nom est limée.", {}],
      ];
      const one = (who, state, black) =>
        S.shoot(860, black ? 560 : 1200, (t) => {
          t.air(black ? "dawn" : { ilan: "tide", nova: "ember", suri: "verdigris", watcher: "frost" }[who], {
            way: [-0.5, 0.6, 0.6],
            key: 1.2,
          });
          t.back(black ? "lamps" : "rain", 0.3);
          t.ship(who, 0, 0, black ? 0.52 : 0.39, black ? [0, 0, 0] : [-0.25, 0.3, 0.08], { ...state, black });
        });
      return (
        '<div class="abs" style="left:60px;top:40px;width:1680px"><p class="kicker">Les vaisseaux</p><h1 style="margin-top:10px">Chacun vole avec ce qu\'il a perdu</h1></div>' +
        all
          .map(([who, name, text, state], i) => {
            const x = 60 + i * 424;
            return (
              box(x, 176, 408, 266, one(who, state, true), "") +
              box(x, 458, 408, 570, one(who, state, false), name) +
              `<p class="small abs" style="left:${x}px;top:1044px;width:396px">${text}</p>`
            );
          })
          .join("") +
        folio("17")
      );
    },
    { tone: "ink" },
  ),
  "18-greffes": plate(
    (S) => {
      const all = [
        ["betelgeuse", "Bételgeuse", "Ses côtes. Greffées, une vague brûle ce qui approche."],
        ["antares", "Antarès", "Ses pinces et son dard. Greffé, il pique et marque seul."],
        ["mira", "Mira", "Ses traînes. Greffées, les tirs s'effacent derrière toi."],
        ["capella", "Capella", "Ses cornes d'or. Greffées, deux soleils tournent autour de toi."],
        ["algol", "Algol", "Ses paupières. Greffées, ce que tu regardes devient pierre."],
      ];
      return (
        '<div class="abs" style="left:60px;top:40px;width:1680px"><p class="kicker">Les membres des étoiles</p><h1 style="margin-top:10px">Trancher, puis porter</h1></div>' +
        all
          .map(([star, name, text], i) => {
            const x = 60 + i * 339;
            // The needles are taken away: the star keeps her three limbs, and nobody strikes.
            let grown = 0;
            const sky = S.fight(650, 760, star, 7, (w) => {
              const whole = w.foes.some((f) => f.limbs?.length === 3 && !f.away);
              if (whole) w.shots.length = 0;
              w.me.safe = 0;
              for (const f of w.foes) f.mark = 0;
              return (grown += whole ? 1 : 0) > [330, 245, 330, 260, 245][i];
            });
            const worn = S.shoot(650, 760, (t) => {
              t.air(["ember", "verdigris", "iris", "brass", "frost"][i], { way: [-0.5, 0.6, 0.6], key: 1.2 });
              t.back("rain", 0.3);
              t.ship("ilan", 0, 0, 0.42, [-0.2, 0.2, 0], { form: 1.4, time: 1, graft: { star, t: 1, pulse: 0.4 } });
            });
            return (
              box(x, 176, 325, 400, sky, name) +
              box(x, 590, 325, 400, worn, "") +
              `<p class="small abs" style="left:${x}px;top:1006px;width:310px">${text}</p>`
            );
          })
          .join("") +
        folio("18")
      );
    },
    { tone: "ink" },
  ),
  "19-retournements": plate(
    (S) => {
      const all = [
        ["cranes", "Une grue tombe", 6, 2.6],
        ["clinic", "La lumière se coupe", 5, 4],
        ["dam", "L'eau monte", 4, 6],
        ["tunnel", "Le tunnel se resserre", 4, 5],
        ["chapel", "Les cierges s'éteignent", 5, 4],
        ["guard", "Les projecteurs s'allument", 5, 4],
        ["school", "La marelle", 4, 4.4],
        ["market", "Le toit de la halle lâche", 5, 5],
        ["islet", "Le tourbillon", 4, 4],
        ["roof", "L'orage éclate", 4, 5],
      ];
      return (
        '<div class="abs" style="left:60px;top:36px;width:1680px"><p class="kicker">À mi-combat</p><h1 style="margin-top:10px">Le lieu se retourne</h1></div>' +
        all
          .map(([fight, name, seed, at], i) =>
            box(
              60 + (i % 5) * 339,
              166 + (i > 4 ? 508 : 0),
              325,
              494,
              S.fight(
                650,
                988,
                fight,
                seed,
                (w, d) => w.turn && w.turn.t > at && !d.impact.length && w.foes.some((f) => !f.away && !f.dead),
                {
                  act: 1,
                },
              ),
              name,
            ),
          )
          .join("") +
        folio("19")
      );
    },
    { tone: "ink" },
  ),
  // Pictures of the README.
  banniere: plate(
    (S) => {
      const sky = S.shoot(1800, 760, (t) => {
        t.air("tide", { way: [-0.4, 0.6, 0.5] });
        Object.assign(t.look.city, { shown: 1, height: 34, pitch: 0.06, x: 14 });
        Object.assign(t.look.star, { x: 0, y: 0.52, size: 0.3, power: 1, open: 1, hot: 1.3, reach: 1.5, tint: 0 });
        t.face("ilan", "hard", -0.68, 0.06, 1, { turn: 0.55, nod: 0.05, roll: 0.06 });
        t.face("nova", "angry", 0.68, 0.04, 1, { turn: -0.5, nod: 0.06, roll: -0.07, jaw: 0.35 });
        t.ship("ilan", 0, -0.02, 0.36, [-0.35, 0.3, 0.1], { form: 1.6 });
      });
      return (
        img(sky, "position:absolute;inset:0") +
        cut(9, 18, "mask:linear-gradient(90deg,#000 6%,transparent 14% 30%,#000 38% 62%,transparent 70% 88%,#000 96%)") +
        '<div class="abs" style="left:480px;bottom:84px;width:840px">' +
        S.wordmark() +
        "</div>" +
        '<p class="abs" style="left:0;right:0;bottom:32px;text-align:center;font:600 32px/1 Barlow;color:#ece4d5;text-shadow:0 0 12px #000,0 0 4px #000,0 0 2px #000">Les étoiles meurent. Leur haine arrive avant la nuit.</p>'
      );
    },
    { tone: "ink", size: [1800, 760], file: "../images/banniere.webp" },
  ),
  // Twice the size it is shown at. Its corners are empty: GitHub shows it on white or on black.
  jouer: plate(
    () =>
      '<div class="abs play" style="inset:0;background:#7e0b0e;transform:translate(6px,8px)"></div>' +
      '<div class="abs play" style="inset:0;display:grid;place-items:center;background:#cc1213;color:#ece4d5;font:800 50px/1 Lame,Shippori;padding-bottom:10px">Jouer maintenant</div>',
    { tone: "clear", size: [560, 132], file: "../images/jouer.webp", quality: 0.92 },
  ),
  combat: plate(
    (S) =>
      [
        ["betelgeuse", 4, (w, d) => d.time > 13 && w.mode === "fight" && w.orbs.length > 6],
        ["dam", 4, (w) => full(w, 4, 1)],
        ["mira", 5, (w, d) => d.time > 13 && w.mode === "fight" && w.orbs.length > 8],
        ["roof", 4, (w) => full(w, 3, 0) && w.orbs.length > 2],
        ["algol", 5, (w, d) => d.time > 14 && w.mode === "fight" && w.orbs.length > 8],
      ]
        .map(([f, seed, until], i) => box(i * 362, 0, 352, 640, S.fight(704, 1280, f, seed, until)))
        .join(""),
    { tone: "ink", size: [1800, 640], file: "../images/combat.webp" },
  ),
  personnages: plate(
    (S) =>
      [
        ["ilan", "hard", "tide", "city", "Ilan"],
        ["nova", "angry", "ember", "burst", "Nova"],
        ["suri", "calm", "mint", "city", "Suri"],
        ["dorn", "wry", "brass", "city", "Dorn"],
      ]
        .map(([who, mood, air, back, name], i) =>
          box(
            i * 452,
            0,
            444,
            560,
            S.shoot(888, 1120, (t) => {
              t.air(air, { way: [i % 2 ? 0.72 : -0.72, 0.5, 0.42] });
              t.back(back, 0.4);
              t.look.city.shown = 0;
              t.face(who, mood, 0, 0.02, 0.94, { turn: i % 2 ? 0.36 : -0.36, jaw: mood === "angry" ? 0.35 : undefined });
            }),
            name,
          ),
        )
        .join(""),
    { tone: "ink", size: [1800, 560], file: "../images/personnages.webp" },
  ),
  "20-armes": plate(
    (S) => {
      const all = [
        ["ilan", "Ilan, les aiguilles", ["fan", "bounce"], ["twist", "return"], "Éventail ou vrille, puis ricochet ou retour."],
        ["nova", "Nova, la lame", ["scythe", "crescent"], ["lunge", "send"], "Faux ou estoc, puis croissant ou renvoi."],
        ["suri", "Suri, le fil", ["web", "noose"], ["lash", "shuttle"], "Toile ou fouet, puis noeud coulant ou navette."],
        ["watcher", "Un Veilleur, le rayon", ["fork", "prism"], ["sweep", "wake"], "Fourche ou balayage, puis prisme ou traîne."],
      ];
      /** The instant when the weapon can be seen at its best. */
      const lit = {
        ilan: (w) => w.shots.length > 6,
        nova: (w) => w.arm.swing && w.arm.swing.t > 0.05 && w.arm.swing.t < 0.12,
        suri: (w) => w.arm.held.length > (w.arm.forms.has("web") ? 1 : 0) && Math.abs(w.me.vx) > 1 && w.arm.rays.length > 0,
        watcher: (w) => w.t > 20 && w.arm.lit > 0.2 && w.arm.lit < 0.45,
      };
      const one = (pilot, forms) =>
        S.fight(
          816,
          952,
          "market",
          4,
          (w, d) =>
            w.mode === "fight" &&
            w.t > 9 &&
            w.foes.length > 2 &&
            w.me.safe <= 0 &&
            !w.spells.length &&
            !d.impact.length &&
            d.stop <= 0 &&
            lit[pilot](w),
          { pilot, forms, lives: 9 },
        );
      return (
        '<div class="abs" style="left:60px;top:40px;width:1680px"><p class="kicker">Les armes</p><h1 style="margin-top:10px">Le même geste, quatre façons de se battre</h1></div>' +
        all
          .map(([pilot, name, a, b, text], i) => {
            const x = 60 + i * 424;
            return (
              box(x, 170, 408, 430, one(pilot, a), "") +
              box(x, 610, 408, 430, one(pilot, b), name) +
              `<p class="small abs" style="left:${x}px;top:1056px;width:396px">${text}</p>`
            );
          })
          .join("") +
        folio("20")
      );
    },
    { tone: "ink" },
  ),
  "21-ciels": plate(
    (S) => {
      const all = [
        ["betelgeuse", 1, "Le dernier soir", "Un battement brûle près d'elle, le suivant au loin."],
        ["antares", 3, "Le désert des dards", "Le sable pique ce qui s'arrête."],
        ["mira", 3, "La nuit de la mer", "La pluie tombe en rideau, avec une seule porte."],
        ["ferry", 6, "La salle des lames", "Les coupes tombent dans l'ordre où elles s'écrivent."],
        ["capella", 4, "Le tribunal", "Le quart du ciel où tu te tiens est condamné."],
        ["algol", 5, "La salle d'attente", "Quand elle regarde, ce qui bouge brûle."],
      ];
      const calm = (w, d) => w.sky && w.sky.t > 3.4 && w.mode !== "held" && !d.impact.length;
      return (
        '<div class="abs" style="left:60px;top:40px;width:1680px"><p class="kicker">Les ciels des étoiles</p><h1 style="margin-top:10px">Quand elle a mal, elle t\'enferme dans sa nuit</h1></div>' +
        all
          .map(([fight, seed, name, law], i) => {
            const x = 60 + i * 282;
            return (
              box(x, 170, 272, 860, S.fight(544, 1720, fight, seed, calm, { lives: 9 }), name) +
              `<p class="small abs" style="left:${x}px;top:1046px;width:262px">${law}</p>`
            );
          })
          .join("") +
        folio("21")
      );
    },
    { tone: "ink" },
  ),
  "22-pouvoirs": plate(
    (S) => {
      const all = [
        ["ilan", "Ilan", "Le quai des pierres", "L'oeil sans paupière"],
        ["nova", "Nova", "La salle des lames", "Sans fourreau"],
        ["suri", "Suri", "La chambre aux fils", "La corde qui casse"],
        ["watcher", "Un Veilleur", "Le phare", "Minuit plein jour"],
      ];
      const one = (pilot, dark) =>
        S.fight(816, 952, "market", 4, (w, d) => w.realm && w.realm.t > 2.2 && !d.impact.length && d.stop <= 0, { pilot, dark, lives: 9 });
      return (
        '<div class="abs" style="left:60px;top:40px;width:1680px"><p class="kicker">Les pouvoirs obscurs</p><h1 style="margin-top:10px">Un ciel qu\'on ferme, puis un ciel sans bord</h1></div>' +
        all
          .map(([pilot, name, closed, bare], i) => {
            const x = 60 + i * 424;
            return (
              box(x, 170, 408, 430, one(pilot, 3), closed) +
              box(x, 610, 408, 430, one(pilot, 4), bare) +
              `<p class="small abs" style="left:${x}px;top:1056px;width:396px">${name}</p>`
            );
          })
          .join("") +
        folio("22")
      );
    },
    { tone: "ink" },
  ),
  "23-legende": {
    tone: "ink",
    draw: `(S)=>{${HELP}
      const shots=${JSON.stringify(LEGEND.shots)};
      return shots.map(({star,air,size,at},i)=>img(S.shoot(720,1720,(t)=>{t.air(air);Object.assign(t.look.city,{shown:1,height:26,pitch:.02,x:i*13});t.star(star,0,at*.9-.1,size*.72,star==="algol"?1:.4)}),"position:absolute;left:"+i*360+"px;top:0;width:360px;height:860px;object-fit:cover")).join("")
        +shots.map(({text},i)=>'<div class="abs" style="left:'+i*360+'px;top:860px;width:360px;height:340px;padding:30px 30px;background:#0a090b;border-left:3px solid #0a090b"><p class="lead" style="font-size:27px;line-height:1.38">'+text+'</p></div>').join("")
        +'<div class="abs" style="left:0;top:0;width:100%;height:210px;background:linear-gradient(#0a090bdd 45%,transparent)"></div><div class="abs" style="left:60px;top:40px"><p class="kicker">Avant la première scène</p><h1 style="margin-top:10px">La légende</h1></div>'
        +folio("23")}`,
  },
  "24-de-pres": plate(
    (S) => {
      const all = [
        ["weaver", "Fileuse : porcelaine et corset", "ember", 1.35, [0, -0.95], [0.1, 0.3, 0]],
        ["bell", "Cloche : bronze verdi", "brass", 0.95, [0, 0.1], [0.12, -0.25, 0]],
        ["ferrier", "Passeur : laine et os", "tide", 1.15, [0, -0.85], [0.1, 0.35, 0]],
        ["horned", "Cornu : corne et os brûlé", "iris", 0.72, [0, -0.05], [0.12, 0.3, 0]],
        ["mistress", "Maîtresse : tissu usé", "sodium", 1.0, [0, -0.75], [0.1, -0.35, 0]],
        ["thief", "Naufrageur : carapace et filet", "verdigris", 1.05, [0, 0], [0.15, 0.3, 0]],
        ["lantern", "Lanterne : laiton", "neon", 0.95, [0, 0], [0.15, 0.35, 0]],
        ["buoy", "Bouée : fer mangé par le sel", "storm", 0.95, [0, 0.1], [0.12, -0.3, 0]],
      ];
      return (
        '<div class="abs" style="left:60px;top:40px;width:1680px"><p class="kicker">Matières</p><h1 style="margin-top:10px">De près</h1><p class="small" style="position:absolute;right:0;top:6px;width:760px">Chaque corps est d\'abord sculpté dans Blender avec plus de cent mille points, puis gravé sur une forme légère : la couleur, le relief et l\'ombre des plis. Le jeu pose ensuite sa lumière et son encre.</p></div>' +
        all
          .map(([k, cap, air, z, [x, y], turn], i) =>
            box(
              60 + (i % 4) * 424,
              180 + Math.floor(i / 4) * 494,
              408,
              480,
              S.shoot(816, 960, (t) => {
                t.air(air, { way: [-0.55, 0.6, 0.55], key: 1.15 });
                t.back("city", 0.2);
                t.body(k, x * z, y * z, z, turn, { seed: i });
              }),
              cap,
            ),
          )
          .join("") +
        folio("24")
      );
    },
    { tone: "ink" },
  ),
  "25-scenes": plate(
    (S) => {
      const all = [
        ["ilan", "Ilan", "L'oeil sans paupière"],
        ["nova", "Nova", "Sans fourreau"],
        ["suri", "Suri", "La corde qui casse"],
        ["watcher", "Un Veilleur", "Minuit plein jour"],
      ];
      // The same scene, a number of seconds after it has begun.
      const at = (pilot, wait, w = 816, h = 560) => {
        let n = 0;
        return S.fight(w, h, "market", 4, (_, d) => (n > 0 || d.away) && ++n > wait * 60, { pilot, dark: 4, lives: 9 });
      };
      return (
        '<div class="abs" style="left:60px;top:40px;width:1680px"><p class="kicker">Les scènes des pouvoirs</p><h1 style="margin-top:10px">Le ciel attend ton coup</h1></div>' +
        all
          .map(([pilot, name, title], i) => {
            const x = 60 + i * 424;
            return (
              box(x, 170, 408, 280, at(pilot, 1.6), "Le regard") +
              box(x, 460, 408, 280, at(pilot, 3.1), "Le vaisseau") +
              box(x, 750, 408, 280, at(pilot, 5), title) +
              `<p class="small abs" style="left:${x}px;top:1046px;width:396px">${name}</p>`
            );
          })
          .join("") +
        folio("25")
      );
    },
    { tone: "ink" },
  ),
  "26-geantes": plate(
    (S) => {
      const giant = (w) => w.foes.find((f) => f.giant)?.giant;
      const stars = [
        ["betelgeuse", "Bételgeuse"],
        ["antares", "Antarès"],
        ["mira", "Mira"],
        ["capella", "Capella"],
      ];
      return (
        '<div class="abs" style="left:60px;top:40px;width:1680px"><p class="kicker">Le dernier acte</p><h1 style="margin-top:10px">Une étoile remplit le ciel</h1></div>' +
        stars
          .map(([id, name], i) => {
            const open = (w) => giant(w)?.floor >= 1 && giant(w).k > 1.6 && giant(w).k < 2.4;
            return box(60 + i * 424, 170, 408, 860, S.fight(408, 860, id, 3, open, { act: 2 }), name);
          })
          .join("") +
        folio("26")
      );
    },
    { tone: "ink" },
  ),
  "27-traversee": plate(
    (S) =>
      '<div class="abs" style="left:60px;top:40px;width:1680px"><p class="kicker">La traversée</p><h1 style="margin-top:10px">Plus de monde que de places</h1></div>' +
      S.crossing(408, 860)
        .slice(0, 4)
        .map(([name, picture], i) => box(60 + i * 424, 170, 408, 860, picture, name))
        .join("") +
      folio("27"),
    { tone: "ink" },
  ),
  "28-chute": plate(
    (S) =>
      '<div class="abs" style="left:60px;top:40px;width:1680px"><p class="kicker">Rancune</p><h1 style="margin-top:10px">Le ciel tombe</h1></div>' +
      [
        ["ilan", "Ilan : la nuit s'effondre", 0.72],
        ["nova", "Nova : un seul trait", 0.78],
        ["suri", "Suri : tout lâche", 0.8],
        ["watcher", "Un Veilleur : dernière lueur", 0.62],
      ]
        .map(([pilot, name, at], i) => box(60 + i * 424, 170, 408, 860, S.fall(816, 1720, pilot, at), name))
        .join("") +
      folio("28"),
    { tone: "ink" },
  ),
  "traversee-large": plate(
    (S) =>
      S.crossing(356, 640)
        .map(([, picture], i) => box(i * 361, 0, 356, 640, picture))
        .join(""),
    { tone: "ink", size: [1800, 640], file: "../images/traversee.webp" },
  ),
  "pouvoirs-large": plate(
    (S) => {
      const at = (pilot, wait) => {
        let n = 0;
        return S.fight(712, 1280, "market", 4, (_, d) => (n > 0 || d.away) && ++n > wait * 60, { pilot, dark: 4, lives: 9 });
      };
      return [
        ["ilan", 0.8],
        ["ilan", 2.4],
        ["nova", 2.4],
        ["suri", 3.1],
      ]
        .map(([pilot, wait], i) => box(i * 361, 0, 356, 640, at(pilot, wait)))
        .concat(box(4 * 361, 0, 356, 640, S.fall(712, 1280, "nova", 0.78)))
        .join("");
    },
    {
      tone: "ink",
      size: [1800, 640],
      file: "../images/pouvoirs.webp",
    },
  ),
  "combat-large": plate(
    (S) =>
      box(
        0,
        0,
        1280,
        720,
        S.fight(1280, 720, "algol", 5, (w, d) => d.time > 14 && w.mode === "fight" && w.orbs.length > 8),
      ),
    {
      tone: "ink",
      size: [1280, 720],
      file: "../images/combat.jpg",
    },
  ),
};
