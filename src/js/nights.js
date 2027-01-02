/**
 * The seven nights: their places, who waits there, what can be decided.
 *
 * A place takes one hour or two out of those that remain before the star. Nobody can see them all in one
 * story. Lines and answers may carry a condition, read by fate.js: "awa", "!awa", "suri>=2".
 *
 * An answer changes things through do: flags, trust in someone, voices found or lost, ashes, hold, rite, hours.
 *
 * What the player must not guess too early is said in docs/SCENARIO.md: who sat on the sixtieth seat, what the
 * second ferry found, and which star comes before the night.
 */

/**
 * Nights in order. title: chapter of the book. aim: what the night is about, always shown on the map.
 * chart: where a place stands on the map, in hundredths.
 */
export const NIGHTS = [
  {
    star: "betelgeuse",
    name: "Bételgeuse",
    title: "Le suivant arrive",
    aim: "Retrouver ta soeur Nova, restée quelque part dans Port-Sel.",
    hours: 4,
    opening: [
      ["dorn hard", "Vous voilà Veilleur. Si une étoile touche la rade, la vague emporte neuf mille personnes, en face."],

      ["dorn", "En bas, ce sont des rancunes : ce qui reste de gens que tout le monde a oubliés."],
      ["algol", "Cinq étoiles, une par nuit. Je n'en vois que quatre."],
    ],
    recap:
      "Cinq étoiles, une par nuit : si l'une touche la rade, la vague emporte neuf mille personnes. En bas volent des rancunes, ce qui reste de gens que tout le monde a oubliés.",
    places: {
      quay: {
        name: "L'embarcadère",
        chart: [50, 88],
        first: true,
        main: true,
        fight: "quay",
        intro: [["suri", "Suri Kanté. C'est toi, le nouveau ? Reste près de moi."]],
        after: [
          [null, "Des valises, bien alignées, face à la mer."],
          ["suri doubt", "Quarante et une. Des étiquettes, mais rien d'écrit dessus."],
          ["suri", "On nous a dit que tout le monde était parti. C'est à qui ?"],
          ["ilan away", "À des gens qui attendaient."],
          ["suri ask", "Qui attendaient quoi ? Tu étais secouriste, ici."],
        ],
        ask: "Que réponds-tu à Suri ?",
        answers: [
          {
            name: "Ils ont cru qu'un autre bac venait",
            text: "C'est vrai. Tu ne dis pas qui le leur a fait croire.",
            do: { flags: ["half"], trust: { suri: 1 } },
            after: [
              ["suri doubt", "Qui leur avait mis ça dans la tête ?"],
              ["ilan away", "Quelqu'un qui voulait qu'ils restent calmes."],
            ],
          },
          {
            name: "Je ne sais pas",
            text: "Elle ne te demandera rien de plus. Pour l'instant.",
            do: { flags: ["lied"], grip: 12, rite: "witness" },
            after: [["algol", "Elle l'a remarqué. Moi, je vois mieux quand tu te tais."]],
          },
          {
            name: "C'est moi qui le leur ai dit",
            text: "Et tu savais qu'il n'y avait pas d'autre bac.",
            do: { flags: ["confessed"], trust: { suri: -1 }, grip: -10 },
            after: [
              ["suri shock", "C'est toi qui leur as dit d'attendre ?"],
              ["ilan sad", "Il ne restait pas une place. J'ai dit que le suivant arrivait."],
              ["suri hard", "Et tu savais que c'était faux."],

              ["suri tired", "Ne me parle plus, ce soir."],
            ],
          },
        ],
      },
      market: {
        name: "La halle",
        chart: [19, 75],
        fight: "market",
        intro: [["suri", "Tant qu'une lanterne brille, elle protège les autres."]],
        after: [
          ["suri doubt", "Le carnet du boulanger : 'Awa K., deux pains.' Ça me serre la gorge. C'est bête."],

          ["suri", "Il reste un peu de courant. La halle, ou ton réservoir."],
        ],
        ask: "Il n'y a de courant que pour l'un des deux.",
        gives: { rite: "swarm" },
        answers: [
          {
            name: "Rallumer la halle",
            text: "La lumière se verra de toute la ville. Si quelqu'un y vit encore, il saura.",
            do: { flags: ["josue"], trust: { suri: 1 } },
            after: [
              ["suri shock", "Des volets s'ouvrent ! Il s'appelle Josué. Il dit qu'il a nagé, depuis le quai."],

              ["suri doubt", "Il te fixe. Vous vous connaissez ?"],
              ["ilan away", "Il faisait nuit."],
            ],
          },
          {
            name: "Prendre le courant",
            text: "Quarante cendres pour tes rites.",
            do: { ashes: 40 },
            after: [[null, "La halle s'éteint. En face, un rideau retombe."]],
          },
        ],
      },
      clinic: {
        name: "La clinique",
        chart: [81, 75],
        fight: "clinic",
        intro: [["suri", "Des gens tombent du toit. On les rattrape au vol."]],
        after: [
          [null, "Une photo : Suri et une femme plus âgée. Elles ont les mêmes mains."],
          ["ilan doubt", "Suri, tu as de la famille ?"],
        ],
        ask: "Suri range ses affaires à côté. Elle n'a pas vu la photo.",
        gives: { rite: "suture", voice: "serac" },
        answers: [
          {
            name: "Lui donner la photo",
            text: "Elle ne reconnaîtra peut-être pas la femme.",
            do: { flags: ["photo"], trust: { suri: 1 } },
            after: [["suri fear", "C'est moi, là. Je ne connais pas cette femme. Pourquoi je pleure ?"]],
          },
          {
            name: "Garder la photo",
            text: "Tu veux comprendre avant de lui en parler.",
            do: { flags: ["photoKept"], grip: 6 },
            after: [
              ["ilan away", "Pas avant de comprendre."],
              ["algol", "C'est ce que tu te disais aussi, sur le quai ?"],
            ],
          },
        ],
      },
      lighthouse: {
        name: "Le phare",
        chart: [22, 24],
        after: [
          ["ilan", "Le registre du gardien. 'Pas de second bac. Vesper confirme.' Vesper, c'est moi."],

          ["ilan sad", "'Vesper annonce que le suivant arrive.' Un quart d'heure après."],
          ["algol", "C'est la seule preuve écrite."],
        ],
        ask: "Que fais-tu de cette page ?",
        gives: { voice: "pinel" },
        answers: [
          {
            name: "La lire sur la fréquence de Nova",
            text: "Elle écoute peut-être.",
            do: { flags: ["novaHeard"], trust: { nova: 1 }, rite: "call" },
            after: [
              ["ilan sad", "Nova, si tu m'entends, je te lis le registre du phare."],

              ["nova hard", "Tu as lu jusqu'au bout. C'est déjà ça."],

              ["algol", "Elle a coupé."],
            ],
          },
          {
            name: "La glisser dans ta veste",
            text: "Elle servira. Ou pas.",
            do: { flags: ["logbook"] },
            after: [["algol", "Contre ton coeur. Tu comptes la montrer à quelqu'un ?"]],
          },
          {
            name: "La brûler",
            text: "Vingt-cinq cendres, et plus de preuve.",
            do: { flags: ["burned"], ashes: 25, grip: 8 },
            after: [["algol", "Voilà. Tu te sens mieux ?"]],
          },
        ],
      },
      pier: {
        name: "La jetée",
        chart: [78, 24],
        danger: 2,
        fight: "pier",
        intro: [
          ["dorn", "Les grosses rancunes ont la forme d'une main. Elles serrent un objet et ne le lâchent plus."],
          ["dorn tired", "Votre soeur lui a tenu tête, la nuit du bac."],
        ],
        after: [
          [null, "Dans la paume, un ticket de bac : le numéro soixante et un."],
          ["ilan sad", "Il y avait soixante places."],

          ["ilan hard", "Paul Arnoux. C'est noté."],
        ],
        gives: { rite: "grasp", voice: "arnoux", ashes: 25 },
      },
      tickets: {
        name: "La billetterie",
        chart: [50, 62],
        after: [
          ["ilan doubt", "Cent deux talons. Moi, j'avais compté cent un. Trois fois."],

          [null, "Au dos du talon soixante, un bateau, au crayon de couleur."],
          ["algol", "Laisse ça, Ilan."],
        ],
        ask: "Qui était la cent deuxième personne ?",
        gives: { voice: "mercier" },
        answers: [
          {
            name: "Garder le talon soixante",
            text: "Le bateau a une seule passagère. Elle fait signe.",
            do: { flags: ["stub"] },
            after: [
              ["ilan doubt", "Il te gêne, ce bout de papier."],
              ["algol", "Oui."],
            ],
          },
          {
            name: "Brûler le carnet",
            text: "Quarante cendres. Les comptes sont faux, de toute façon.",
            do: { ashes: 40, grip: 5 },
            after: [["ilan tired", "Cent un. C'est mon chiffre."]],
          },
        ],
      },
      car: {
        name: "Ta voiture",
        chart: [19, 48],
        after: [
          ["suri smile", "Il y a un siège d'enfant, derrière. Avec des miettes."],

          ["ilan hard", "Je n'ai pas d'enfant."],
          ["suri tender", "Je ne t'accuse pas. Je demande à qui il est."],
        ],
        ask: "La question est simple. Tu mets longtemps à répondre.",
        answers: [
          {
            name: "Je ne sais pas",
            text: "C'est la vérité. Elle te fait peur.",
            do: { flags: ["seat"], trust: { suri: 1 }, grip: 4 },
            after: [
              ["ilan fear", "Je le regarde, et c'est blanc. Comme toi devant la photo.", "photo"],
              ["ilan fear", "Je le regarde, et c'est tout blanc dans ma tête.", "!photo"],
            ],
          },
          {
            name: "Elle était d'occasion",
            text: "Ça doit être ça.",
            do: { flags: ["lied"], grip: 8 },
            after: [["suri", "Si tu le dis."]],
          },
          {
            name: "Siphonner le réservoir",
            text: "Quarante cendres, et on ne parle plus de la voiture.",
            do: { ashes: 40 },
            after: [],
          },
        ],
      },
      tank: {
        name: "Le château d'eau",
        chart: [81, 48],
        fight: "tank",
        intro: [["suri", "D'ici, on voit l'autre rive. Attention, ils montent."]],
        after: [
          ["suri doubt", "En face, une fenêtre clignote. Trois coups, une pause."],
          ["ilan doubt", "Trois coups : je suis là. C'est un signal d'enfant."],

          ["ilan fear", "Je l'ai appris à quelqu'un. Je ne sais plus à qui."],
        ],
        ask: "Ça recommence. Trois coups, une pause.",
        gives: { voice: "petit" },
        answers: [
          {
            name: "Répondre avec tes phares",
            text: "Trois coups. Pour voir.",
            do: { flags: ["signal"], grip: -5 },
            after: [],
          },
          {
            name: "Couper tes feux",
            text: "Une lumière attire les étoiles. Trente cendres sur les épaves du toit.",
            do: { ashes: 30 },
            after: [["algol", "Ça continue de clignoter, tu sais."]],
          },
        ],
      },
    },
  },

  {
    star: "antares",
    name: "Antarès",
    title: "Ce que mange une étoile",
    aim: "Découvrir qui a effacé les quarante et un du quai, et pourquoi.",
    hours: 4,
    opening: [
      ["suri hard", "Je vole avec toi. Je n'ai pas digéré ce que tu m'as dit.", "early"],
      ["suri", "Quarante et un morts, et pas une tombe, pas un souvenir."],
      ["ilan hard", "Commandante, qui a effacé ces gens ?"],

      ["dorn tired", "Ma porte est ouverte, Vesper. Venez seul."],

      ["algol", "Tu me sens monter, quand tu te bats ? C'est l'emprise."],

      ["algol", "Ce soir, je peux me retourner. Ce qui vient sur toi, c'est moi qui le mords."],
    ],
    places: {
      tunnel: {
        name: "Le tunnel",
        chart: [19, 75],
        fight: "tunnel",
        intro: [["algol", "Ceux-là foncent tout droit. Écarte-toi au dernier moment."]],
        after: [
          [null, "Sur un pare-brise, au doigt : 'POUSSEZ PAS, IL Y A UN ENFANT.'"],
          ["suri sad", "Tes gens du quai venaient d'ici."],

          ["suri doubt", "Il reste des noms dans les boîtes à gants."],
        ],
        ask: "Des noms qu'on peut encore sauver, ou de l'essence.",
        answers: [
          {
            name: "Relever les noms, voiture par voiture",
            text: "Une heure de plus. Deux voix pour ton carnet.",
            do: { hours: -1, voices: ["ferrer", "marchal"] },
            after: [["suri", "Nadia Ferrer. Hugo et Théo Marchal, des jumeaux."]],
          },
          {
            name: "Siphonner les réservoirs",
            text: "Quarante cendres.",
            do: { ashes: 40 },
            after: [["algol", "Ils n'iront plus nulle part. Sers-toi."]],
          },
        ],
      },
      cranes: {
        name: "Les grues",
        chart: [81, 75],
        fight: "cranes",
        intro: [["suri", "Ces fils coupent. Abats celle qui les tend."]],
        after: [
          ["suri tender", "Tout est recousu, à points minuscules. Ma mère cousait comme ça."],

          ["suri fear", "Je n'ai pas de mère. Enfin si, forcément. Mais je ne trouve personne."],
        ],
        ask: "Elle regarde ses mains.",
        gives: { rite: "web" },
        answers: [
          {
            name: "Lui demander le prénom de sa mère",
            text: "Doucement.",
            do: { flags: ["mother"], trust: { suri: 1 } },
            after: [["suri sad", "Il y a un trou, exactement de la taille d'un prénom."]],
          },
          {
            name: "Parler d'autre chose",
            text: "Elle a l'air fatiguée.",
            do: { ashes: 15 },
            after: [["algol", "Elle allait s'en souvenir, et tu as changé de sujet."]],
          },
        ],
      },
      register: {
        name: "La salle des signatures",
        chart: [50, 62],
        fight: "register",
        intro: [["suri", "On cambriole notre propre commandante."]],
        after: [
          ["ilan shock", "Quarante et une lignes, la nuit du bac. 'Réglé.' 'Réglé.' 'Réglé.'"],

          ["suri doubt", "Et là, à la même date, c'est ta signature, non ?"],
        ],
        ask: "C'est l'écriture de Dorn. Que fais-tu de la page ?",
        answers: [
          {
            name: "Arracher la page",
            text: "Dorn le verra.",
            do: { flags: ["page"], trust: { dorn: -1 }, voice: "talbot" },
            after: [["ilan tender", "Irène Talbot. Elle comptait à voix haute, pour calmer les petits."]],
          },
          {
            name: "Remettre le livre en place",
            text: "Et reprendre ce qui est rangé derrière : trente cendres.",
            do: { ashes: 30, trust: { dorn: 1 } },
            after: [],
          },
        ],
      },
      tower: {
        name: "La tour",
        chart: [24, 24],
        main: true,
        after: [
          ["dorn tired", "Vous venez pour les quarante et un."],

          ["dorn", "Un pilote peut arrêter une étoile. Sans pilote, on lui donne un nom."],
          ["dorn hard", "Le nom entier de quelqu'un de vivant. Elle le mange, et elle s'arrête."],
          ["ilan doubt", "Et la personne ?"],
          ["dorn tired", "En une minute, tout le monde l'oublie. Puis elle disparaît."],
          ["ilan grief", "Vous avez donné les quarante et un."],
          ["dorn hard", "Oui. Mon dernier pilote venait de tomber."],
          ["ilan ask", "Alors pourquoi je me souviens d'eux, moi ?"],
        ],
        ask: "Elle ne baisse pas les yeux.",
        answers: [
          {
            name: "Vous les avez tués",
            text: "Le dire à voix haute.",
            do: { flags: ["accused"], trust: { dorn: -1, nova: 1 }, grip: -5 },
            after: [["dorn tired", "Vous leur avez dit d'attendre. Je les ai trouvés bien rangés."]],
          },
          {
            name: "Je comprends",
            text: "C'est peut-être vrai.",
            do: { flags: ["understood"], trust: { dorn: 2 }, ashes: 30, grip: 5 },
            after: [
              ["dorn sad", "Ça fait deux ans que j'attends que quelqu'un me dise ça."],

              ["dorn away", "Je croyais que ça me ferait du bien."],
            ],
          },
          {
            name: "Et votre nom à vous ?",
            text: "Personne n'a l'air de l'avoir demandé.",
            do: { flags: ["dornName"], trust: { dorn: 1 } },
            after: [
              ["dorn", "Mon prénom, je l'ai donné il y a trente ans. Le prénom seulement."],

              ["ilan ask", "Et ça fait quoi, un prénom seul ?"],
              ["dorn tired", "On reste en vie. Et chaque soir, les gens qui vous aiment vous oublient."],
            ],
          },
        ],
      },
      dinner: {
        name: "Chez Suri",
        chart: [76, 24],
        when: "suri>=0",
        after: [
          [null, "Elle pose deux assiettes. Puis une troisième."],

          ["suri sad", "J'en mets toujours une de trop. Depuis deux ans."],

          ["suri tired", "Et je la range, vide."],
        ],
        ask: "Le riz refroidit.",
        gives: { heal: true },
        answers: [
          {
            name: "Poser la photo sur l'assiette vide",
            text: "Celle du tiroir de la clinique.",
            need: "photoKept",
            do: { flags: ["photo", "mother"], trust: { suri: 2 }, grip: -6 },
            after: [["suri hard", "Tu l'avais depuis quand ? Non. Ne réponds pas. Mange."]],
          },
          {
            name: "Raconte-moi ce que tu sais d'elle",
            text: "Même si ce n'est rien.",
            do: { flags: ["mother"], trust: { suri: 1 } },
            after: [
              ["suri tender", "Des mains froides. Une voix qui chante faux en épluchant."],
              ["ilan tender", "Alors c'est quelqu'un."],
            ],
          },
          {
            name: "C'est une habitude, rien de plus",
            text: "Elle dormira mieux.",
            do: { flags: ["lied"], grip: 8, ashes: 10 },
            after: [
              ["suri away", "Oui. Sûrement."],
              ["algol", "Tu mens doucement, toi."],
            ],
          },
        ],
      },
      dam: {
        name: "L'usine des eaux",
        chart: [19, 48],
        danger: 2,
        fight: "dam",
        intro: [["algol", "L'eau garde les images de la nuit du bac."]],
        after: [
          [null, "Tu te vois au bord du quai. Dans ta main, il y en a une autre, toute petite."],
          ["ilan doubt", "C'est la main de qui ?"],
          ["algol", "Tu veux que je continue ?"],

          ["algol", "C'est toi qui m'avais demandé d'arrêter."],
        ],
        ask: "L'image tremble. Elle attend ta réponse.",
        gives: { shard: true },
        answers: [
          {
            name: "Continue",
            text: "Même si elle choisit ce qu'elle montre.",
            do: { flags: ["hand"], grip: 10 },
            after: [
              [null, "La petite main lâche la tienne. Quelqu'un monte la passerelle."],

              ["algol", "Là, tu as fermé les yeux. Alors moi aussi."],
            ],
          },
          {
            name: "Arrête",
            text: "L'emprise d'Algol recule.",
            do: { grip: -10 },
            after: [["algol", "C'est exactement ce que tu avais dit, la première fois."]],
          },
        ],
      },
      dormitory: {
        name: "Le dortoir",
        chart: [81, 48],
        after: [
          ["suri", "Un pacte mange la mémoire. Les pilotes écrivaient au mur."],
          ["ilan", "'J'ai un frère.' 'Je n'aime pas le lait.'"],
          ["suri doubt", "'Demande à Algol ce que tu lui as vraiment donné.'"],
          ["ilan fear", "C'est mon écriture."],
          ["suri doubt", "Tu n'as jamais dormi ici."],
        ],
        ask: "Tu ne te souviens pas d'avoir écrit ça.",
        answers: [
          {
            name: "Demander à Algol",
            text: "Puisque c'est écrit.",
            do: { flags: ["asked"], grip: 8 },
            after: [
              ["ilan hard", "Algol. Qu'est-ce que je t'ai donné ?"],
              ["algol", "Un oeil. Hier soir, sur le toit."],

              ["algol", "Tu voles bien, cette nuit. Ne gâche pas tout."],
            ],
          },
          {
            name: "Recopier les murs",
            text: "Deux voix dans la marge, d'une main qui tremblait.",
            do: { voices: ["benali", "ruiz"], grip: 5 },
            after: [["ilan", "Si ça blanchit, il en restera une trace."]],
          },
          {
            name: "Effacer ta phrase",
            text: "L'emprise d'Algol recule.",
            do: { flags: ["wiped"], grip: -14 },
            after: [["algol", "Merci."]],
          },
        ],
      },
      broker: {
        name: "Le revendeur",
        chart: [50, 88],
        after: [
          [null, "Sur sa balance, des bouts de papier. Sur chacun, un nom."],

          [null, "'Tiens. Vous êtes revenu.'"],
        ],
        ask: "Achètes-tu, vends-tu, ou pars-tu ?",
        answers: [
          {
            name: "Acheter deux noms",
            text: "Soixante cendres. Ils viennent du quai, il en est sûr.",
            need: "ashes>=60",
            do: { ashes: -60, voices: ["odru", "ferrer"] },
            after: [["ilan ask", "Claire Odru. Nadia Ferrer. Elles étaient au quai."]],
          },
          {
            name: "Vendre un nom",
            text: "Quatre-vingt-dix cendres. Le dernier de ton carnet.",
            need: "voices>=1",
            do: { lose: 1, ashes: 90, flags: ["sold"], grip: 6 },
            after: [[null, "'Celui-là, je le connais', dit-il. Puis : 'Non. Je confonds.'"]],
          },
          {
            name: "Demander ce qu'il a de plus cher",
            text: "Par curiosité.",
            do: { flags: ["priced"] },
            after: [
              [null, "'La nuit du bac, un secouriste m'a proposé un prénom contre un bateau. Trois lettres.'"],

              [null, "'Je n'avais pas de bateau. Je l'ai envoyé à la tour.'"],
            ],
          },
          {
            name: "Partir",
            text: "Sans rien toucher.",
            do: { grip: -6 },
            after: [],
          },
        ],
      },
    },
  },

  {
    star: "mira",
    name: "Mira",
    title: "La deuxième assiette",
    aim: "Retrouver ta soeur Nova, et savoir pourquoi elle n'est jamais rentrée.",
    hours: 4,
    opening: [
      ["suri tired", "Maintenant, je sais ce que ça veut dire, une assiette de trop."],
      ["ilan tender", "On t'a pris quelqu'un."],
      ["suri hard", "J'ai la clé des archives. Trouve-moi qui, Ilan."],
      ["dorn", "Vesper, un vaisseau rouge tourne autour du bac échoué. Il est à votre nom."],
      ["ilan shock", "Nova. Elle est vivante.", "!novaHeard"],
      ["ilan hard", "C'est bien elle. Je l'ai entendue, au phare.", "novaHeard"],
    ],
    places: {
      school: {
        name: "L'école",
        chart: [19, 75],
        fight: "school",
        intro: [["suri", "À chaque coup de cloche, ils se dépêchent."]],
        after: [
          ["ilan sad", "Au tableau : 'Demain, sortie à la mer.' C'est la date du bac."],

          ["ilan", "Le cahier de Rose Delmas. Une croix devant une élève, et une devant elle."],
        ],
        ask: "Le cahier est déjà en train de pâlir.",
        gives: { rite: "toll" },
        answers: [
          {
            name: "Recopier le cahier d'appel",
            text: "Deux voix pour ton carnet. Tu vas les entendre longtemps.",
            do: { voices: ["delmas", "roch"], grip: 8 },
            after: [["ilan sad", "Rose Delmas. Lina Roch, neuf ans."]],
          },
          {
            name: "Effacer le tableau",
            text: "L'emprise d'Algol recule.",
            do: { grip: -18 },
            after: [["algol", "Ça soulage, d'effacer. Dorn a commencé comme ça."]],
          },
        ],
      },
      archives: {
        name: "Les archives",
        chart: [81, 75],
        main: true,
        after: [
          [null, "Les fiches des gens donnés aux étoiles sont blanches."],
          ["suri ask", "Cherche à K, comme Kanté."],
          [null, "Une seconde, à cause de sa voix, son visage te revient en entier.", "faceless"],

          ["ilan shock", "'Awa Kan... 57 ans, couturière. Une fille, infirm...'"],
          ["algol", "Un manteau bleu. Tu te souviens d'elle ?"],
          ["ilan grief", "Elle m'a demandé si j'étais sûr, pour le second bac. Je lui ai dit oui."],
        ],
        ask: "Suri est à la radio. Elle demande si tu as trouvé quelque chose.",
        answers: [
          {
            name: "Lui dire qui était sa mère",
            text: "Et où elle attendait.",
            do: { flags: ["awa", "confessed"], trust: { suri: 2 }, voice: "awa", grip: -14 },
            after: [
              ["ilan tender", "Elle s'appelait Awa Kanté. C'était ta mère."],
              ["suri grief", "Awa. Elle a les mains froides, elle chante faux. Où est-ce qu'elle était ?"],
              ["ilan grief", "Sur le quai. Je lui ai dit que le suivant venait."],
              ["suri shock", "L'homme qui leur a dit d'attendre, c'était toi.", "!early"],
              ["ilan sad", "Oui. Et je savais qu'il n'y en avait pas.", "!early"],
              ["suri grief", "Tu me l'avais avoué. Je ne savais pas que tu parlais de ma mère.", "early"],
              ["suri hard", "Coupe la radio. S'il te plaît."],
            ],
          },
          {
            name: "Rien d'intéressant",
            text: "Garder la fiche.",
            do: { flags: ["awaKept", "lied"], grip: 12 },
            after: [
              ["ilan away", "Non. Rien à K."],
              ["suri sad", "Ah. Rentre, alors. J'ai fait trop à manger."],
            ],
          },
          {
            name: "Rendre la fiche à Dorn",
            text: "Elle paie bien : soixante cendres.",
            do: { flags: ["awaGone"], trust: { dorn: 2, suri: -1 }, ashes: 60 },
            after: [["ilan tired", "Suri n'en saura rien."]],
          },
        ],
      },
      josue: {
        name: "La fenêtre de Josué",
        chart: [50, 62],
        when: "josue",
        after: [
          ["josue", "Je vous ai reconnu. Vous avez dit à une dame : 'Le suivant arrive.'"],

          ["josue", "J'étais derrière elle. Un manteau bleu."],
          ["ilan sad", "Dorn vous a tous effacés. Comment êtes-vous là ?"],
          ["josue wry", "J'avais donné un faux nom au guichet. C'est le faux qu'elle a effacé."],
        ],
        ask: "Il n'a pas l'air en colère. Il attend de voir ce que tu vas demander.",
        answers: [
          {
            name: "Dites-le à tout le monde",
            text: "Vous en avez le droit.",
            do: { flags: ["josueFree"], voice: "castan", grip: -8, trust: { nova: 1 } },
            after: [
              ["josue", "Non. C'est à vous de le dire. Moi, je serai là quand vous le ferez."],
              ["josue tender", "Le vieux monsieur à côté de moi s'appelait Émile Castan. Vous le notez ?"],
            ],
          },
          {
            name: "N'en parlez pas à Suri",
            text: "Pas encore.",
            do: { flags: ["josueHush"], grip: 10 },
            after: [["josue hard", "La dernière fois, vous aviez dit dix minutes."]],
          },
        ],
      },
      ferry: {
        name: "Le bac",
        chart: [22, 24],
        main: true,
        danger: 3,
        fight: "ferry",
        intro: [
          [null, "Un vaisseau rouge tourne autour du bac, sans lumières."],
          ["ilan shock", "Nova ! C'est moi."],
          ["nova hard", "Tu voles avec Algol. Je ne sais pas si c'est encore toi. Défends-toi."],
        ],
        after: [
          ["ilan grief", "Deux ans, Nova. Je t'ai crue morte.", "!novaHeard"],
          ["ilan grief", "Tu aurais pu me répondre, l'autre soir.", "novaHeard"],

          ["nova sad", "Regarde ce bac. C'est le tien. Il est revenu, cette nuit-là."],
          ["ilan shock", "Dorn m'avait dit qu'il n'y en aurait pas d'autre.", "!3.islet"],
          ["ilan sad", "Je sais. J'ai lu le journal de bord.", "3.islet"],
          ["nova", "Le pilote t'avait entendu promettre le suivant. Il a fait demi-tour pour que ce soit vrai."],
          ["nova grief", "Et quand il est arrivé, le quai était vide."],
        ],
        ask: "Elle a coupé ses moteurs. Elle attend la phrase que tu ne lui as jamais dite.",
        gives: { voice: "bel", ashes: 30 },
        answers: [
          {
            name: "J'ai menti, cette nuit-là. Je savais",
            text: "Sans rien ajouter.",
            do: { flags: ["confessed", "novaTruth"], trust: { nova: 2 }, grip: -10 },
            after: [
              ["ilan ask", "C'est pour ça que tu n'es pas montée ?"],
              ["nova tender", "Il fallait bien que l'un de nous deux reste avec eux."],
            ],
          },
          {
            name: "Il fallait qu'ils restent calmes",
            text: "Il y avait des enfants.",
            do: { flags: ["excuse"], ashes: 20 },
            after: [["nova sad", "Ils étaient calmes, Ilan. C'est ce qu'il y avait de pire."]],
          },
        ],
      },
      hush: {
        name: "Le stade",
        chart: [78, 24],
        fight: "hush",
        intro: [
          ["suri", "Le stade a servi d'hôpital. Tu ne les auras pas tous.", "!awa"],
          ["suri hard", "Le stade a servi d'hôpital. On ne parle pas de ma mère.", "awa"],

          ["suri", "Je compte ceux que j'ai. Pas les autres."],
        ],
        after: [
          ["suri tender", "Il y en a un qui m'a dit 'merci, madame'. Comme si j'étais de garde."],

          ["suri sad", "Elle m'a attendue au quai. Elle ne savait pas que j'étais partie.", "awa"],
          ["suri fear", "Et si quelqu'un m'avait attendue au mauvais endroit ?", "!awa"],
        ],
        gives: { voice: "castan", shard: true, trust: { suri: 1 } },
      },
      playground: {
        name: "L'aire de jeux",
        chart: [19, 48],
        after: [
          [null, "Un dessin, sous le toboggan."],
          ["suri doubt", "Un grand en gilet orange, une petite, et une femme aux cheveux d'un seul côté."],
          ["ilan doubt", "La femme, c'est Nova. Mais la petite..."],
          ["suri fear", "Il y avait trois lettres, en bas. Quelqu'un a donné le nom de cette enfant."],
        ],
        ask: "La petite, sur le dessin, n'a pas de visage. Le papier est usé à cet endroit.",
        answers: [
          {
            name: "Le garder contre toi",
            text: "Tu ne sais pas pourquoi. Tu le fais quand même.",
            do: { flags: ["drawing"], trust: { nova: 1 } },
            after: [
              ["ilan hard", "Qu'est-ce que tu sais, Algol ?"],
              ["algol", "Ce que j'ai vu. Et tu ne me poses pas la bonne question."],
            ],
          },
          {
            name: "Le reposer où il était",
            text: "Quelqu'un reviendra peut-être le chercher.",
            do: { grip: -10 },
            after: [["algol", "Tu l'avais déjà posé là, une fois."]],
          },
        ],
      },
      chapel: {
        name: "La chapelle des marins",
        chart: [81, 48],
        fight: "chapel",
        intro: [["suri", "Quelqu'un rallume ces bougies tous les soirs."]],
        after: [
          ["ilan sad", "Quarante et une. Une par personne du quai."],
          ["suri doubt", "Et une neuve, à part. 'Il me semble qu'il en manque une.'"],
          ["ilan shock", "C'est l'écriture de Nova."],
          ["ilan doubt", "J'avais compté cent un. Il y avait cent deux talons.", "stub"],
          ["suri ask", "Soixante partis, quarante et un restés. Le compte y est. Non ?"],
        ],
        ask: "Allumes-tu une bougie pour quelqu'un dont personne ne se souvient ?",
        gives: { voice: "odru", heal: true },
        answers: [
          {
            name: "Allumer la quarante-deuxième",
            text: "Sans savoir pour qui.",
            do: { flags: ["candle"], trust: { suri: 1 }, grip: -6 },
            after: [
              ["algol", "Souffle. Souffle ça tout de suite."],
              ["ilan doubt", "C'est la première fois que je t'entends avoir peur."],
            ],
          },
          {
            name: "Emporter la cire",
            text: "Quarante-cinq cendres.",
            do: { ashes: 45, trust: { suri: -1 } },
            after: [["suri hard", "Pars devant. J'en ai quarante et une à refaire."]],
          },
        ],
      },
      islet: {
        name: "L'îlot",
        chart: [50, 88],
        danger: 3,
        fight: "islet",
        intro: [
          ["dorn", "Encore une Main. Elle serre une bouée qui sonne depuis deux ans.", "1.pier"],
          ["dorn", "C'est une Main, Vesper. Elle serre une bouée, et elle ne la lâche plus.", "!1.pier"],
        ],
        after: [
          [null, "Elle serrait le journal du bac, tenu par Sofiane Bel, le pilote."],
          ["ilan shock", "'Quatre heures dix. Je reviens à vide, comme promis. Ils me font signe !'"],
          ["ilan grief", "'Quatre heures douze. Le quai est vide. Pourquoi est-ce que je suis là ?'"],
          ["ilan shock", "Il y a eu un second bac.", "!3.ferry"],

          ["algol", "Entre les deux, il manque une minute."],
        ],
        gives: { shard: true, ashes: 40, trust: { nova: 1 } },
      },
    },
  },

  {
    star: "capella",
    name: "Capella",
    title: "Quatre heures onze",
    aim: "Comprendre ce qui s'est passé sur le quai à quatre heures onze.",
    hours: 4,
    opening: [
      ["nova", "Dans le journal du bac, à 4 h 10, le quai est plein. À 4 h 12, il n'y a plus personne."],

      ["nova angry", "Entre les deux, Dorn a ouvert son livre. Je veux savoir si elle savait."],

      ["dorn tired", "Capella tombe ce soir. C'est mon étoile. Je vous répondrai devant elle."],
    ],
    /** What the past brings back by itself. The first event whose condition holds happens. */
    events: [
      {
        when: "josue !confessed",
        lines: [
          ["suri tired", "Josué n'a rien voulu me dire. Alors j'ai dit ton nom, et j'ai regardé sa tête.", "josueFree"],
          ["suri angry", "L'homme qui leur a dit d'attendre, c'était toi."],
        ],
        do: { flags: ["exposed", "confessed"], trust: { suri: -3 } },
      },
      {
        when: "awa",
        lines: [
          ["suri sad", "J'ai remis deux assiettes. Cette fois, je savais pour qui."],

          ["suri tired", "Ça ne veut pas dire que je te pardonne."],
        ],
        do: {},
      },
    ],
    places: {
      office: {
        name: "Le bureau de Dorn",
        chart: [19, 75],
        after: [
          ["dorn", "Sans mon étoile, je perds mon pacte. Il faudra quelqu'un pour tenir le livre."],

          ["dorn", "Vous savez mentir à des gens pour leur bien. C'est l'essentiel du métier."],
        ],
        ask: "La clé de la tour est posée entre les deux verres.",
        answers: [
          {
            name: "Prendre la clé",
            text: "Quatre-vingts cendres, un éclat, et le livre.",
            do: { flags: ["heir"], trust: { dorn: 2, suri: -1, nova: -1 }, ashes: 80, shard: true },
            after: [["dorn", "Le premier mois, on compte. Ensuite, on ne compte plus."]],
          },
          {
            name: "Refuser",
            text: "Elle n'insistera pas.",
            do: { trust: { nova: 1, suri: 1 } },
            after: [
              ["dorn hard", "Alors qu'est-ce que je donne à la prochaine étoile ?"],

              ["dorn tired", "Moi non plus, je ne savais pas. Le premier soir."],
            ],
          },
          {
            name: "Je veux d'abord les noms",
            text: "Tu as vu le livre.",
            need: "page|accused|dornName",
            do: { flags: ["tip"], hours: 1, trust: { dorn: 1 } },
            after: [["dorn", "Sous la tour, l'escalier de service. J'en ai assez d'être la seule à savoir les lire."]],
          },
        ],
      },
      guard: {
        name: "Le hangar",
        chart: [81, 75],
        fight: "guard",
        intro: [["suri", "Les derniers pilotes de Dorn. Vise les ailes."]],
        after: [["suri sad", "Le plus jeune payait les études de son frère. Son étoile a pris le prénom du frère."]],
        ask: "Son étoile bat encore dans la coque.",
        answers: [
          {
            name: "Le laisser repartir",
            text: "Avec son étoile.",
            do: { flags: ["spared"], trust: { suri: 1, nova: 1 }, heal: true },
            after: [["ilan tender", "Rentre chez toi. Quelqu'un t'attend, même si tu ne sais plus qui."]],
          },
          {
            name: "Prendre son étoile",
            text: "Soixante-dix cendres. Il ne volera plus.",
            do: { ashes: 70, grip: 10 },
            after: [["algol", "Une toute petite. Elle avait un nom."]],
          },
        ],
      },
      names: {
        name: "Sous la tour",
        chart: [50, 62],
        danger: 2,
        fight: "names",
        intro: [["ilan", "C'est ici qu'elle garde les noms qu'elle a donnés."]],
        after: [
          ["suri shock", "Il y en a des milliers. Trente ans."],
          ["ilan sad", "Et là, une boîte à chaussures. Quarante et une fiches."],
          ["suri ask", "Pourquoi garder ce qu'on a voulu effacer ?"],

          ["suri grief", "Il y en a une à K. Ne me la montre pas.", "awa"],
        ],
        ask: "Des noms lisibles encore, pour quelques nuits. La boîte ne pèse rien.",
        answers: [
          {
            name: "Emporter la boîte",
            text: "Trois voix de plus pour ton carnet.",
            do: { flags: ["box"], more: 3, trust: { dorn: -1, nova: 1 }, grip: 6 },
            after: [],
          },
          {
            name: "La brûler ici",
            text: "Personne ne devrait avoir à porter ça. Cinquante cendres.",
            do: { flags: ["boxBurnt"], ashes: 50, grip: -15 },
            after: [],
          },
        ],
      },
      valises: {
        name: "Le quai, encore",
        chart: [22, 24],
        after: [
          ["suri tired", "J'ai numéroté les valises. Quarante et une."],

          ["suri grief", "Celle-ci est à ma mère. Un pyjama, une boîte à couture. Elle pensait revenir.", "awa"],
          ["suri sad", "J'en ai ouvert une. Un pyjama, une boîte à couture. J'ai refermé.", "!awa"],
          ["suri tired", "Tu peux rester. Je ne te promets rien de plus.", "knows"],
        ],
        ask: "La mer est très calme.",
        answers: [
          {
            name: "Tout lui dire",
            text: "Ton mensonge, et le nom de celui qui l'a dit.",
            need: "!knows",
            do: { flags: ["confessed", "late"], trust: { suri: 1 }, grip: -15 },
            after: [
              ["ilan grief", "L'homme qui leur a promis le suivant, c'est moi. Je savais qu'il n'y en avait pas."],

              ["suri", "Personne ne regarde des valises comme toi."],
              ["suri hard", "Quatre nuits, Ilan."],
            ],
          },
          {
            name: "S'asseoir et compter avec elle",
            text: "Sans parler.",
            do: { trust: { suri: 1 }, heal: true, more: 1 },
            after: [[null, "Vous comptez chacun de votre côté, et vous arrivez au même nombre."]],
          },
          {
            name: "Lui prendre la lampe et rentrer",
            text: "Vingt cendres. Il est tard.",
            do: { ashes: 20, trust: { suri: -1 }, grip: 5 },
            after: [["suri tired", "Il est toujours tard, avec toi."]],
          },
        ],
      },
      radio: {
        name: "Une fréquence",
        chart: [78, 24],
        when: "nova>=1",
        after: [
          ["nova", "J'ai cherché ce qu'est Algol."],

          ["nova", "Deux étoiles, collées. La petite a vidé la grande, un peu chaque jour."],
          ["nova fear", "Et il y a cinq étoiles annoncées. On n'en connaît que quatre."],

          ["nova", "Je crois qu'elle t'attend au bout."],
        ],
        ask: "Que dis-tu à Nova ?",
        gives: { rite: "call" },
        answers: [
          {
            name: "Reste en ligne, demain",
            text: "Tu ne veux pas y aller seul.",
            do: { flags: ["novaAlly"], trust: { nova: 1 } },
            after: [["nova wry", "Je n'ai jamais raccroché. C'est toi qui avais baissé le son."]],
          },
          {
            name: "Éloigne-toi d'ici",
            text: "Au moins elle.",
            do: { flags: ["novaSafe"], trust: { nova: -1 }, grip: -5 },
            after: [["nova hard", "Tu ne décides plus qui monte dans le bac."]],
          },
        ],
      },
      tapes: {
        name: "La salle des bandes",
        chart: [50, 88],
        main: true,
        after: [
          ["nova", "La bande du port. Quatre heures dix."],
          [null, "'Ici Sofiane Bel, sur le bac. Je suis à deux cents mètres, je les vois !'"],

          [null, "Quatre heures onze. 'Il n'y a personne, sur ce quai.' Puis Dorn : 'Rentrez.'"],
          ["nova grief", "Ils l'appellent, Ilan. Et lui ne les entend déjà plus. Une minute de plus, et ils montaient."],
        ],
        ask: "La bande tourne encore. Ils appellent toujours.",
        answers: [
          {
            name: "Écouter jusqu'au silence",
            text: "Onze minutes.",
            do: { flags: ["tape"], voices: ["caron"], trust: { nova: 1 }, grip: 8 },
            after: [[null, "À la fin, une voix de garçon : 'Il nous a vus, non ? Il nous a forcément vus.'"]],
          },
          {
            name: "Emporter la bande chez Dorn",
            text: "Elle doit l'entendre avec toi.",
            do: { flags: ["tape", "shown"], trust: { dorn: 1 } },
            after: [
              ["dorn grief", "J'avais coupé la radio du port, pour ne pas les entendre."],

              ["dorn sad", "Il me restait une minute, et je ne le savais pas."],
            ],
          },
          {
            name: "Effacer la bande",
            text: "Personne n'a besoin d'entendre ça. L'emprise d'Algol recule.",
            do: { flags: ["tapeGone"], grip: -20 },
            after: [["nova hard", "Si, Ilan. Toi, tu avais besoin de l'entendre."]],
          },
        ],
      },
      camp: {
        name: "Les soixante",
        chart: [19, 48],
        after: [
          [null, "'C'est vous, le monsieur du quai ! On s'est comptés, à bord. Cinquante-neuf.'"],

          ["nova ask", "Et la petite, dans la cour ?"],
          [null, "'Elle vient tous les matins. Le soir, on l'a oubliée.'"],
        ],
        ask: "Ils sourient. Ils ne voient pas pourquoi tu t'es assis.",
        answers: [
          {
            name: "Demander à la voir",
            text: "Elle doit être dans la cour.",
            do: { flags: ["child"], grip: 6 },
            after: [["ilan fear", "'Je sais qui tu es. Toi non. C'est pas grave, j'ai l'habitude.'"]],
          },
          {
            name: "Accepter leur cadeau",
            text: "Ils ont fait une collecte : soixante cendres.",
            do: { ashes: 60, heal: true },
            after: [],
          },
          {
            name: "Leur parler des quarante et un",
            text: "Ils ont le droit de savoir à quoi ressemble leur chance.",
            do: { flags: ["toldSixty", "confessed"], trust: { nova: 1 }, voices: ["benali"], grip: -8 },
            after: [
              ["ilan grief", "Il restait quarante et une personnes. Vous les avez oubliées."],
              [null, "'On a gardé leurs sacs.'"],
            ],
          },
        ],
      },
      viaduct: {
        name: "Le viaduc",
        chart: [81, 48],
        danger: 3,
        fight: "viaduct",
        intro: [
          ["nova", "Un convoi quitte la ville. Quarante wagons de noms."],

          ["nova hard", "Tu croyais que Dorn était la seule ? Il y a une tour dans chaque port."],
        ],
        after: [["nova angry", "Un nom qu'on retrouve, on s'en souvient. Et après, on demande des comptes."]],
        ask: "Le convoi est arrêté au-dessus du vide.",
        gives: { ashes: 30 },
        answers: [
          {
            name: "Ouvrir les wagons",
            text: "Les noms rentreront chez eux, s'ils retrouvent le chemin.",
            do: { flags: ["convoy"], more: 1, trust: { nova: 1, dorn: -1 } },
            after: [["nova smile", "Demain, dans quarante ports, des gens mettront une assiette de plus."]],
          },
          {
            name: "Le laisser passer",
            text: "Au bout du viaduc, il y a une ville entière qui dort. Quatre-vingts cendres.",
            do: { flags: ["passed"], ashes: 80, trust: { dorn: 1 }, grip: 8 },
            after: [["dorn sad", "Vous l'avez laissé passer. Vous apprenez vite."]],
          },
        ],
      },
    },
  },

  {
    star: "algol",
    name: "Algol",
    title: "Celle qui regarde",
    aim: "Savoir ce que tu as donné à Algol, et arrêter la dernière étoile.",
    hours: 4,
    opening: [
      ["algol", "Il reste une étoile, Ilan. Tu es assis dedans."],
      ["ilan shock", "La cinquième, c'est toi.", "!4.radio"],
      ["ilan hard", "Nova avait raison. La cinquième, c'est toi.", "4.radio"],
      ["algol", "Je meurs, comme les autres. Cette nuit, je tombe."],

      ["ilan angry", "La nuit du bac, qu'est-ce que je t'ai donné ?"],
      ["algol", "C'est resté dans ta maison. Va voir. Ensuite, appelle-moi."],
    ],
    /** What the past brings back by itself. The first event whose condition holds happens. */
    events: [
      {
        when: "!knows",
        lines: [["suri hard", "Nova me l'a dit. L'homme qui leur a promis le suivant, c'était toi. Je vole ce soir, et c'est tout."]],
        do: { flags: ["exposed"] },
      },
    ],
    places: {
      house: {
        name: "La maison Vesper",
        chart: [22, 76],
        fight: "house",
        intro: [["ilan tender", "Notre père laissait cette lampe toute la nuit."]],
        after: [
          ["ilan doubt", "Nova a écrit sur le mur : 'Je suis restée parce que tu mentais.'"],

          ["ilan sad", "'Je leur ai dit la vérité, après ton départ. Ils ont dit que tu avais l'air épuisé.'"],
        ],
        ask: "L'interrupteur est à ta gauche.",
        gives: { voice: "oriol" },
        answers: [
          {
            name: "Laisser la lumière",
            text: "Il y a peut-être quelqu'un.",
            do: { flags: ["light"], trust: { nova: 1 }, heal: true },
            after: [["algol", "On la voit de très loin, cette lampe. Même moi, je la voyais."]],
          },
          {
            name: "Éteindre",
            text: "L'emprise d'Algol recule.",
            do: { grip: -25 },
            after: [["algol", "Elle restait allumée pour quelqu'un."]],
          },
        ],
      },
      water: {
        name: "L'eau",
        chart: [78, 76],
        danger: 3,
        fight: "water",
        intro: [["suri", "Les gens des valises sont restés là, au fond."]],
        after: [
          ["suri doubt", "J'en compte quarante, debout, bien rangés. Il y a une place vide."],
          ["ilan", "C'est celle de Josué. Il a nagé.", "josue"],
          ["ilan hard", "Quelqu'un a quitté la file. J'espère qu'il savait nager.", "!josue"],
          [null, "'Vous nous avez dit d'attendre, monsieur. C'était gentil.'"],
          ["ilan grief", "Je croyais vous mentir."],
          [null, "'On l'avait compris. Vous aviez l'air tellement fatigué.'"],
        ],
        gives: { more: 2, ashes: 40, shard: true },
      },
      microphone: {
        name: "Le micro du port",
        chart: [50, 27],
        after: [[null, "Sur l'autre rive, neuf mille personnes peuvent t'entendre."]],
        ask: "Le micro est ouvert.",
        answers: [
          {
            name: "Dire ce que tu as fait",
            text: "Ton nom, le quai, le mensonge, les quarante et un.",
            do: { flags: ["public", "confessed"], trust: { suri: 1, nova: 1 }, grip: -30 },
            after: [
              ["ilan", "Ici Ilan Vesper. Quarante et une personnes sont restées sur le quai. C'est moi qui leur ai dit d'attendre."],

              ["ilan tender", "Et j'ai une fille. Elle s'appelle Lou. Si vous la croisez, écrivez-le quelque part.", "lou"],
              [null, "En face, une fenêtre s'allume. Puis dix."],
            ],
          },
          {
            name: "Appeler les Veilleurs en renfort",
            text: "Quatre-vingts cendres, et des vies.",
            do: { ashes: 80, heal: true, trust: { dorn: 1 } },
            after: [
              ["dorn", "Ils arrivent. Pour de vrai, cette fois.", "!capella"],
              ["suri", "C'est moi qui te les envoie. Dorn ne sait plus qui elle est.", "capella"],
            ],
          },
          {
            name: "Reposer le micro",
            text: "Les laisser dormir.",
            do: { grip: 15, flags: ["silent"] },
            after: [["algol", "Voilà. Ne réveille personne."]],
          },
        ],
      },
      bedroom: {
        name: "La porte du fond",
        chart: [22, 50],
        main: true,
        when: "stub|seat|hand|asked|priced|drawing|candle|child|signal",
        after: [
          [null, "Sous le papier peint, une porte. Une chambre d'enfant. Le lit est fait."],

          ["ilan doubt", "Des traits au crayon. Un par anniversaire. Le dernier, c'est sept ans."],
          ["algol", "Elle en a neuf, maintenant."],
          ["ilan shock", "J'ai une fille."],

          ["algol", "Tu voulais voler, pour sauver les quarante et un. Tu as dit : prends ce qui pèse le plus."],
          ["algol", "Alors j'ai pris son prénom."],
          ["ilan grief", "Elle est morte ?"],
          ["algol", "Non. Un prénom seul la fait oublier, tous les soirs, par tout le monde."],
        ],
        ask: "Sur l'oreiller, il y a encore un creux.",
        answers: [
          {
            name: "Rends-le-moi",
            text: "Elle prendra autre chose à la place.",
            do: { flags: ["lou"], grip: 25, trust: { nova: 1 } },
            after: [
              ["algol", "Lou."],
              [null, "Ça revient d'un coup : son rire, ses dents, sa main qui lâche la tienne."],
              ["ilan grief", "Ma fille s'appelle Lou. C'est elle que j'oubliais de compter."],
              ["algol", "Elle t'a retrouvé, plusieurs fois. Et tous les soirs, tu l'oubliais."],
            ],
          },
          {
            name: "Qu'est-ce que je lui avais dit ?",
            text: "Avant de lui lâcher la main.",
            do: { flags: ["promise"], grip: 10 },
            after: [
              ["algol", "'Monte. Ne te retourne pas. Je prends le suivant.'"],
              ["ilan grief", "Le même mensonge. À elle aussi."],
            ],
          },
          {
            name: "Recoller le papier peint",
            text: "L'emprise d'Algol recule beaucoup.",
            do: { flags: ["sealed"], grip: -35 },
            after: [["algol", "On était bien, tous les deux."]],
          },
        ],
      },
      roof: {
        name: "Le toit de la clinique",
        chart: [78, 50],
        fight: "roof",
        intro: [
          ["suri", "Il en vient encore. Après, il faut que je te dise quelque chose."],

          ["ilan tender", "J'ai une fille, Suri. Elle s'appelle Lou.", "lou"],
          ["suri smile", "Alors finis cette nuit, et va la chercher.", "lou"],
        ],
        after: [
          ["suri", "Ce soir, mon étoile me demande un deuxième prix."],

          ["suri grief", "Le premier, c'était ma mère, déjà effacée. J'ai cru que je n'avais rien payé.", "awa"],
          ["suri sad", "Le premier, c'était quelqu'un que Dorn avait effacé. Je ne sais toujours pas qui.", "!awa"],
          ["suri", "Je peux lui rendre ses ailes. Je ne volerai plus."],
        ],
        ask: "Elle ne demande pas ton avis. Elle attend quand même que tu le donnes.",
        gives: { ashes: 25 },
        answers: [
          {
            name: "Rends-les",
            text: "Tu voleras sans elle.",
            do: { flags: ["freed"], trust: { suri: 2 } },
            after: [["suri smile", "Merci. J'avais peur que tu dises autre chose."]],
          },
          {
            name: "J'ai besoin de toi ce soir",
            text: "C'est vrai aussi. Toutes tes vies reviennent.",
            do: { flags: ["leaned"], trust: { suri: -1 }, heal: true, ashes: 40 },
            after: [["suri tired", "C'est toujours vrai, ce que tu demandes. C'est ça qui est fatigant."]],
          },
        ],
      },
      abyss: {
        name: "La fosse",
        chart: [50, 90],
        danger: 3,
        fight: "abyss",
        intro: [["nova", "Une Main, là-dessous, tient quelque chose à moi."]],
        after: [
          ["ilan shock", "Un billet de bac. Le numéro soixante, à ton nom."],
          ["nova shock", "J'avais une place. Je l'ai donnée."],

          ["nova grief", "Je ne sais plus à qui. C'est ça qui me réveille, la nuit."],
          ["ilan tender", "À Lou. Ma fille. Elle est en vie, Nova. Tu l'as fait monter.", "lou"],
          ["ilan doubt", "À quelqu'un qui est arrivé de l'autre côté.", "!lou"],
        ],
        gives: { more: 2, ashes: 50, shard: true, trust: { nova: 1 } },
      },
    },
  },

  {
    star: "sol",
    name: "le coucher du soleil",
    title: "Le jour",
    aim: "Il fait beau. Profiter de la journée.",
    /** The day after the false ending: ink on paper. */
    day: true,
    hours: 4,
    opening: [
      [null, "Il fait jour. Une odeur de pain. Port-Sel est plein de monde."],

      [null, "Son visage. Tu l'avais vendu, et il est là.", "faceless"],
      [null, "En bas, quelqu'un siffle l'air que tu avais donné.", "tuneless"],
      ["ilan doubt", "Suri me fait signe, avec sa mère. Sa mère."],

      ["ilan tired", "J'ai rêvé qu'il n'y avait qu'un seul bac."],
      ["nova wry", "Un seul ? Il y en a deux, regarde."],
    ],
    places: {
      table: {
        name: "À table",
        chart: [50, 86],
        first: true,
        main: true,
        after: [
          ["awa smile", "Asseyez-vous, monsieur Vesper. Je le disais à tout le monde : ce monsieur ne ment pas."],
          ["ilan shock", "Madame. Vous aviez un manteau bleu."],
          ["awa", "Je l'ai toujours ! Le suivant est arrivé dix minutes après."],

          ["ilan doubt", "On est six, et il y a sept assiettes."],
          ["awa", "Ah bon ? Reprenez du pain."],
        ],
        ask: "La soupe est chaude. Elle ne refroidit pas.",
        answers: [
          {
            name: "Demander pour qui est la septième",
            text: "Doucement. Ils ont l'air si heureux.",
            do: { flags: ["plate"] },
            after: [["awa", "Pour personne. C'est une habitude."]],
          },
          {
            name: "Manger",
            text: "Toutes tes vies reviennent.",
            do: { flags: ["ate"], heal: true, grip: -15 },
            after: [["awa smile", "Vous voyez. Il suffisait d'attendre un peu."]],
          },
        ],
      },
      noon: {
        name: "Le quai, à midi",
        chart: [20, 70],
        after: [
          [null, "Ils sont tous sur le quai. Ils te serrent la main."],

          [null, "'Grâce à vous, monsieur.' Ils le disent ensemble, sur le même ton."],

          [null, "'Cent un', dit le gardien du phare. 'Le compte est bon. Le compte est bon.'"],
        ],
        ask: "Le compte est bon. Il l'a dit deux fois.",
        answers: [
          {
            name: "Recompter",
            text: "Tu l'as déjà fait. Tu avais trouvé autre chose.",
            do: { flags: ["count"] },
            after: [["ilan hard", "Cent un, et ma fille. Il devrait y en avoir cent deux."]],
          },
          {
            name: "Prendre un billet",
            text: "Aller simple. Soixante cendres au fond de ta poche.",
            do: { ashes: 60, grip: 5 },
            after: [[null, "Le bac fait le tour de la rade et revient au même quai. 'Terminus.'"]],
          },
        ],
      },
      beach: {
        name: "La plage",
        chart: [80, 70],
        fight: "beach",
        intro: [["ilan doubt", "Il est midi. Les gens n'ont pas d'ombre. Moi, si."]],
        after: [
          [null, "Dans le sable : 'Rien de tout ça n'existe. Tu es dans son oeil.'"],
          ["ilan shock", "L'oeil d'Algol. Elle m'a endormi.", "!called"],
          ["ilan tired", "Son oeil. Elle me l'a dit, et je suis encore là.", "called"],
        ],
        gives: { shard: true, ashes: 40 },
      },
      checkup: {
        name: "La clinique, ouverte",
        chart: [20, 43],
        after: [
          ["suri smile", "Ton oeil va très bien. Les deux, même."],

          ["ilan doubt", "Ta mère, elle s'appelle comment ?"],
          ["suri smile", "Maman."],
        ],
        ask: "Le silence est très confortable.",
        answers: [
          {
            name: "L'appeler quand même",
            text: "Tu n'en reviens pas de le faire.",
            do: { flags: ["called"], grip: 12 },
            after: [
              ["ilan hard", "Algol. Je sais que c'est toi. Où est-ce qu'on est ?", "!6.beach"],
              ["algol", "Dans mon oeil. Je tiens la paupière fermée, et c'est lourd.", "!6.beach"],
              ["ilan hard", "Algol. Je sais que je suis dans ton oeil.", "6.beach"],
              ["algol", "Je tiens la paupière fermée, et c'est lourd.", "6.beach"],

              ["algol", "Tu étais tellement fatigué. J'ai pensé que ça te ferait plaisir."],
            ],
          },
          {
            name: "Profiter du silence",
            text: "L'emprise tombe presque à rien.",
            do: { flags: ["quiet"], grip: -60 },
            after: [],
          },
        ],
      },
      outing: {
        name: "La sortie à la mer",
        chart: [80, 43],
        fight: "outing",
        intro: [
          [null, "Vingt-trois enfants vont à la mer. Une vingt-quatrième suit."],
          ["child", "Quand la maîtresse se retourne, ne bouge plus."],
        ],
        after: [
          ["child ask", "Tu me vois, toi ?"],

          ["child", "Les autres, c'est seulement le matin."],
          ["ilan doubt", "Ce gilet est beaucoup trop grand pour toi."],
          ["child", "C'est le tien. Tu me l'as fermé jusqu'au menton."],
        ],
        ask: "Elle est la seule, dans cette ville, à avoir une ombre.",
        answers: [
          {
            name: "Comment tu t'appelles ?",
            text: "Tu as envie de le savoir plus que tout.",
            do: { flags: ["met"] },
            after: [
              ["child", "Tu le sais. Enfin, tu le savais."],
              ["ilan tender", "Lou.", "lou"],
              ["child smile", "Personne ne me l'avait dit en face, depuis le bac.", "lou"],
              ["ilan grief", "Je ne le retrouve pas.", "!lou"],
              ["child", "C'est pas grave. Moi, j'écris tout en attendant.", "!lou"],
            ],
          },
          {
            name: "Tu attends quelqu'un ?",
            text: "Elle a l'air d'attendre.",
            do: { flags: ["met", "waiting"] },
            after: [
              ["child", "Le suivant. Tu m'as dit qu'il arrivait."],

              ["child doubt", "Alors, tu l'as pris ?"],
            ],
          },
        ],
      },
      edge: {
        name: "La sortie de la ville",
        chart: [50, 58],
        danger: 3,
        fight: "edge",
        intro: [[null, "Après le dernier virage, les immeubles ne sont plus que des traits."]],
        after: [["ilan shock", "Le dessin s'arrête ici. Dessous, c'est du papier."]],
        gives: { flags: ["margin"], ashes: 70, shard: true },
      },
      chair: {
        name: "La septième chaise",
        chart: [50, 30],
        when: "plate|ate|met|count",
        after: [
          ["nova tired", "Il reste une chaise, Ilan. Pour une fois, reste."],
          ["algol", "La journée peut durer aussi longtemps que tu voudras. Je la tiens."],

          ["algol", "Il fera nuit, et tu ne le sauras pas."],
          ["algol", "Ici, je te laisse tout ce que tu m'as vendu.", "faceless|tuneless"],
        ],
        ask: "Si tu t'assieds, l'histoire s'arrête ici.",
        answers: [
          {
            name: "Rester debout",
            text: "Quelqu'un attend, de l'autre côté. Toutes tes vies reviennent.",
            do: { flags: ["stood"], heal: true, grip: -10 },
            after: [["awa tender", "Alors emportez au moins du pain, monsieur."]],
          },
          { name: "T'asseoir, et rester", text: "Une fin. Tu ne verras pas la suite.", do: { end: "stay" }, after: [] },
        ],
      },
    },
  },

  {
    star: "vesper",
    name: "Vesper",
    title: "Le quai",
    aim: "Revivre la nuit du bac, et la finir autrement.",
    hours: 4,
    opening: [
      [null, "Vingt-trois heures quarante. C'est le quai, il y a deux ans."],
      [null, "Ce que tu avais vendu est reparti avec le jour.", "faceless|tuneless"],
      ["algol", "Voilà ce que j'ai vu. Ça finira pareil."],
      ["ilan sad", "Cent deux personnes, avec ma fille. Et l'homme en gilet orange qui les compte."],

      ["ilan hard", "Je le déteste."],
    ],
    places: {
      queue: {
        name: "La file d'attente",
        chart: [50, 84],
        first: true,
        main: true,
        fight: "queue",
        intro: [
          ["ilan shock", "Suri ? Comment tu es entrée ici ?"],
          ["suri", "Par le même oeil que toi.", "!freed"],
          ["suri", "Par le même oeil que toi. Véga m'a accordé un dernier vol.", "freed"],
          ["suri grief", "Ma mère est là. Je la vois.", "awa"],
          ["suri fear", "Cette dame, au manteau bleu. Ilan, je la connais.", "!awa"],
        ],
        after: [
          [null, "La dame te touche la manche. Un manteau bleu."],
          ["awa ask", "Pardon, monsieur. J'attends ma fille, elle est de garde. Le bac part déjà ?"],
          ["suri shock", "Ilan, c'est moi qu'elle attend. C'est ma mère.", "!awa"],
          ["ilan grief", "Il est plein, madame."],
          ["awa doubt", "Il y en a un autre, après ?"],
        ],
        ask: "Cette fois, que réponds-tu ?",
        answers: [
          {
            name: "Oui, madame. Il arrive",
            text: "C'est vrai, cette fois. Tu le sais, maintenant.",
            do: { flags: ["again"] },
            after: [
              ["awa smile", "Alors j'attends. On est plus tranquille quand on sait."],
              ["suri grief", "Regarde sa main, sur le banc. Elle me garde une place."],
            ],
          },
          {
            name: "Je ne sais pas",
            text: "C'est ce que tu aurais dû répondre.",
            do: { flags: ["confessed", "honest"], trust: { suri: 1 }, grip: -20 },
            after: [["awa tender", "Merci. On va attendre quand même. Mais on va s'asseoir."]],
          },
          {
            name: "Votre fille s'appelle Suri. Elle est là",
            text: "Lui montrer la vitre du cockpit.",
            need: "awa",
            do: { flags: ["reunited"], trust: { suri: 2 }, grip: -10 },
            after: [
              ["awa smile", "Mon Dieu, comme elle a l'air fatiguée. Elle mange, au moins ?"],
              ["suri grief", "Oui, maman. Je mange."],
            ],
          },
        ],
      },
      gangway: {
        name: "La passerelle",
        chart: [21, 58],
        after: [
          [null, "Nova met son billet dans la main d'une enfant de sept ans."],
          ["nova tender", "Tiens, puce. Moi, j'ai le mal de mer."],
          ["child ask", "Et papa, il monte ?"],

          [null, "L'homme en gilet orange lui ferme son gilet jusqu'au menton."],
          ["ilan grief", "'Monte. Ne te retourne pas. Je prends le suivant.'"],
        ],
        ask: "C'est ta fille. Tu es à trois mètres. Tu pourrais la toucher.",
        answers: [
          {
            name: "Dire son prénom",
            text: "Tu l'as payé assez cher.",
            need: "lou",
            do: { flags: ["named"], trust: { nova: 1 }, grip: -15 },
            after: [
              ["ilan tender", "Lou."],
              [null, "Elle se retourne. Cette nuit-là, elle ne s'était pas retournée."],
              ["lou ask", "Tu vas mettre longtemps ?"],
            ],
          },
          {
            name: "Marcher à côté d'elle",
            text: "Jusqu'à la dernière planche.",
            do: { flags: ["lou"], grip: 15 },
            after: [[null, "Elle dit : 'Lou Vesper, présente', et elle saute à bord."]],
          },
          {
            name: "Détourner les yeux",
            text: "Comme la première fois.",
            do: { flags: ["averted"], grip: 5 },
            after: [
              ["algol", "Je n'ai jamais compris pourquoi tu me demandais de regarder à ta place."],
              ["ilan sad", "Pour que quelqu'un l'ait vue partir."],
            ],
          },
        ],
      },
      second: {
        name: "Quatre heures dix",
        chart: [79, 58],
        fight: "second",
        intro: [
          [null, "Un petit vaisseau d'os tombe dans la rade. C'est le tien."],

          ["algol", "Tu as tenu deux heures, tout seul."],
        ],
        after: [
          [null, "Un garçon baisse ses jumelles : 'Il arrive ! Monsieur, il arrive !'"],

          [null, "Quatre heures onze. Pour le pilote, d'un coup, le quai est vide."],
        ],
        ask: "Il commence à tourner. Dans deux minutes, il sera trop loin.",
        answers: [
          {
            name: "Allumer tes phares",
            text: "Trois coups brefs, une pause.",
            need: "signal|light|candle",
            do: { flags: ["seen"], trust: { nova: 1 }, voices: ["bel"] },
            after: [
              ["ilan hard", "Trois coups, une pause. Regarde-moi."],
              [null, "Le pilote voit une lumière. Il coupe le moteur, et il attend."],
            ],
          },
          {
            name: "Monter à bord du bac",
            text: "Pour voir ce qu'il a vu.",
            do: { flags: ["aboard"], voices: ["bel"], grip: 5 },
            after: [[null, "De là, le quai est vraiment vide. Quarante et une valises, et la pluie dessus."]],
          },
          {
            name: "Le laisser partir",
            text: "Il ne t'entendra pas. Quarante cendres d'écume.",
            do: { ashes: 40, grip: 8 },
            after: [[null, "'Il nous a vus, non ?' demande le garçon."]],
          },
        ],
      },
      ledger: {
        name: "La tour, quatre heures onze",
        chart: [50, 32],
        fight: "ledger",
        intro: [
          [null, "Une femme seule, un livre, un stylo. À la fenêtre, une étoile."],
          ["dorn shock", "Vesper ? Je viens de vous voir tomber."],
          ["ilan hard", "Attendez une minute, commandante. Un bac arrive. Il est à deux cents mètres."],
        ],
        after: [["dorn grief", "Et l'étoile touche l'eau dans une minute. Il me faut quarante et un noms. Ou un seul, qui pèse autant."]],
        ask: "Tu sais comment ça finit. Elle, pas encore.",
        answers: [
          {
            name: "Lui proposer le tien",
            text: "Vesper. Ça devrait suffire.",
            do: { flags: ["offered"], trust: { dorn: 2 }, grip: 10 },
            after: [
              ["dorn tender", "Cette nuit est déjà finie, Vesper. Mais gardez l'idée."],
              ["algol", "Non. Ne garde pas l'idée."],
            ],
          },
          {
            name: "Lui prendre le stylo",
            text: "Pour voir ce que fait une nuit sans prix.",
            do: { flags: ["pen"], trust: { nova: 1, dorn: -1 } },
            after: [
              ["dorn angry", "Et maintenant ? Regardez-la descendre, et dites-moi ce que vous faites."],

              ["dorn sad", "J'aurais voulu que quelqu'un d'autre le voie."],
            ],
          },
          {
            name: "Rester à côté d'elle",
            text: "Elle était seule, elle aussi.",
            do: { flags: ["witness"], trust: { dorn: 1 }, heal: true },
            after: [["dorn", "Lisez-les avec moi, alors. Qu'on soit deux à les avoir lus."]],
          },
        ],
      },
    },
  },
];

/**
 * A night, by its number in the story.
 * @param {number} n
 */
export const nightAt = (n) => NIGHTS[Math.min(n, NIGHTS.length) - 1];
