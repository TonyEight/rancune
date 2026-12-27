/**
 * The five nights: their places, who waits there, what can be decided.
 *
 * A place takes one hour or two out of those that remain before the star. Nobody can see them all in one
 * story. Lines and answers may carry a condition, read by fate.js: "awa", "!awa", "suri>=2".
 *
 * An answer changes things through do: flags, trust in someone, voices found, ashes, hold, rite, hours.
 */

/** Nights in order. chart: where a place stands on the map of the night, in hundredths. */
export const NIGHTS = [
  {
    star: "betelgeuse",
    name: "Bételgeuse",
    hours: 5,
    opening: [
      ["dorn", "Port-Sel est vide. Ce qui bouge là-bas n'est plus quelqu'un."],
      ["algol", "Cinq heures avant que l'étoile se lève. Tu ne verras pas tout. Personne ne voit tout."],
    ],
    places: {
      quay: {
        name: "L'embarcadère",
        chart: [50, 82],
        first: true,
        teaser: "Le quai où tu chargeais le bac. Personne n'y est revenu.",
        fight: "quay",
        intro: [
          ["suri", "Suri Kanté. Je couvre ta gauche. Tu voles comme quelqu'un qui n'a pas prévu de rentrer."],
          ["ilan", "On entre, on sort les gens, on compte après."],
          ["suri", "Et si le compte n'est pas bon ?"],
        ],
        after: [["suri", "Il y a des valises sur le quai. Fermées, bien alignées. Comme si on leur avait dit de ne pas s'inquiéter."]],
        ask: "Suri attend une explication.",
        answers: [
          {
            name: "Ils ont cru qu'un autre bac venait",
            text: "C'est vrai. Ce n'est pas tout.",
            do: { flags: ["half"], trust: { suri: 1 } },
            after: [
              ["suri", "Qui leur a dit ça ?"],
              ["ilan", "Quelqu'un qui voulait qu'ils restent calmes."],
              ["suri", "Je n'aimerais pas être à sa place."],
            ],
          },
          {
            name: "Je ne sais pas",
            text: "Personne ne te demandera rien de plus.",
            do: { flags: ["lied"], grip: 12, rite: "witness" },
            after: [["algol", "Voilà. Ça, c'est bon. Tiens, regarde comme je vois bien quand tu me nourris."]],
          },
          {
            name: "C'est moi qui le leur ai dit",
            text: "Et il n'y avait pas d'autre bac.",
            do: { flags: ["confessed"], trust: { suri: -1 }, grip: -10 },
            after: [
              ["suri", "Le premier soir. Tu me dis ça le premier soir."],
              ["ilan", "Tu as demandé."],
              ["suri", "Ne me parle plus avant demain."],
            ],
          },
        ],
      },
      market: {
        name: "La halle",
        chart: [21, 62],
        teaser: "Des lumières bougent sous le marché couvert. Hier, tout était éteint.",
        fight: "market",
        intro: [["algol", "Des lanternes. Tant que l'une brille, tes aiguilles glissent sur les autres. Attends qu'elle respire."]],
        after: [
          [null, "Des étals intacts. Un carnet de crédit ouvert à la dernière page : 'Awa K., deux pains, paiera demain.'"],
          [null, "Au fond, un groupe électrogène tourne encore. Il peut éclairer la halle, ou nourrir ta coque."],
        ],
        ask: "Il n'y a de courant que pour l'un des deux.",
        gives: { rite: "swarm" },
        answers: [
          {
            name: "Rallumer la halle",
            text: "Au cas où quelqu'un regarderait encore.",
            do: { flags: ["josue"], trust: { suri: 1 } },
            after: [
              [null, "Dix minutes plus tard, en face, une fenêtre s'allume. Un homme vivait là depuis deux ans."],
              ["suri", "Il s'appelle Josué. Il était sur le quai. Il ne te quitte pas des yeux."],
            ],
          },
          {
            name: "Prendre le courant",
            text: "Quarante cendres pour tes rites.",
            do: { ashes: 40 },
            after: [[null, "La halle s'éteint. En face, derrière une vitre, quelque chose a bougé. Ou pas."]],
          },
        ],
      },
      clinic: {
        name: "La clinique",
        chart: [80, 60],
        teaser: "Suri y travaillait. Elle n'en parle pas.",
        fight: "clinic",
        intro: [
          ["suri", "J'étais infirmière ici. Il en reste en l'air. Ne tire pas dessus : va les chercher."],
          ["algol", "Ils sont morts depuis deux ans."],
          ["suri", "Alors explique-moi pourquoi ils pèsent encore quelque chose."],
        ],
        after: [[null, "Dans un tiroir, une photo : Suri, et une femme plus âgée qui rit. Au dos, une tache blanche à la place du nom."]],
        ask: "Suri range ses affaires. Elle n'a rien vu.",
        gives: { rite: "suture", voice: "serac" },
        answers: [
          {
            name: "Lui donner la photo",
            text: "Elle ne reconnaîtra peut-être pas la femme.",
            do: { flags: ["photo"], trust: { suri: 1 } },
            after: [
              ["suri", "Je ne connais pas cette femme."],
              ["suri", "Ilan. Pourquoi est-ce que je pleure ?"],
            ],
          },
          {
            name: "Garder la photo",
            text: "Le temps de comprendre.",
            do: { flags: ["photoKept"], grip: 6 },
            after: [["algol", "Tu gardes beaucoup de choses. Je commence à manquer de place."]],
          },
        ],
      },
      lighthouse: {
        name: "Le phare",
        chart: [27, 27],
        teaser: "Le gardien notait tout. Son registre est peut-être encore là.",
        after: [
          [null, "Le registre du phare. La nuit du bac, une ligne : '23 h 40, radio de Dorn. Pas de second bac. Vesper confirme.'"],
          ["ilan", "Vesper, c'est moi."],
          ["algol", "Belle page. Bien sèche."],
        ],
        ask: "C'est la seule preuve écrite.",
        gives: { voice: "pinel" },
        answers: [
          {
            name: "La lire sur la fréquence de Nova",
            text: "Elle écoute peut-être.",
            do: { flags: ["novaHeard"], trust: { nova: 1 }, rite: "call" },
            after: [
              [null, "Un grésillement. Puis une voix que tu n'as pas entendue depuis deux ans."],
              ["nova", "Tu l'as gardée combien de temps, avant de la lire ?"],
            ],
          },
          {
            name: "La glisser dans ta veste",
            text: "Elle servira. Ou pas.",
            do: { flags: ["logbook"] },
            after: [["algol", "Elle est contre ton coeur, maintenant. C'est touchant. Ça ne veut rien dire, mais c'est touchant."]],
          },
          {
            name: "La brûler",
            text: "Vingt-cinq cendres, et plus de preuve.",
            do: { flags: ["burned"], ashes: 25, grip: 8 },
            after: [["algol", "Les noms brûlent mieux que le papier. Tu verras."]],
          },
        ],
      },
      pier: {
        name: "La jetée",
        chart: [72, 25],
        hours: 2,
        danger: 2,
        teaser: "Quelque chose tient la jetée. De loin, on dirait des doigts.",
        fight: "pier",
        intro: [
          ["dorn", "Cette main, nous l'avons déjà vue. Une pilote lui a tenu tête, seule."],
          ["ilan", "Nova."],
          ["dorn", "Elle n'est pas rentrée. Elle ne s'est pas perdue non plus."],
        ],
        after: [
          [null, "La main s'ouvre. Dans la paume, un ticket de bac. Numéro soixante et un."],
          ["algol", "Le premier de ceux qui sont restés. À une place près."],
        ],
        gives: { rite: "grasp", voice: "arnoux", ashes: 25 },
      },
    },
  },

  {
    star: "antares",
    name: "Antarès",
    hours: 4,
    opening: [
      ["dorn", "Treize pilotes refusent de décoller. Ils disent qu'on les appelle par leur prénom."],
      ["ilan", "Qui ?"],
      ["dorn", "Personne dont ils se souviennent. C'est bien le problème."],
      ["suri", "Je t'écoute. Je n'ai pas dit que je te parlais.", "confessed"],
    ],
    places: {
      tunnel: {
        name: "Le tunnel",
        chart: [22, 78],
        teaser: "La seule route pour sortir de la ville. Elle n'a jamais été dégagée.",
        fight: "tunnel",
        intro: [["algol", "Des cornes. Ils foncent droit devant. Ils ont toujours foncé droit devant."]],
        after: [[null, "Des voitures vides, toutes tournées vers la mer. Sur un pare-brise, au doigt : 'POUSSEZ PAS, IL Y A UN ENFANT.'"]],
        ask: "Les portières sont ouvertes. Les papiers sont restés dans les boîtes à gants.",
        answers: [
          {
            name: "Relever les noms, voiture par voiture",
            text: "Une heure de plus. Deux voix pour ton carnet.",
            do: { hours: -1, voices: ["ferrer", "marchal"] },
            after: [[null, "Tu écris. Tu ne savais plus que tu avais une aussi petite écriture."]],
          },
          {
            name: "Siphonner les réservoirs",
            text: "Quarante cendres.",
            do: { ashes: 40 },
            after: [["algol", "Ils n'iront plus nulle part. Ce n'est pas du vol, c'est du ménage."]],
          },
        ],
      },
      cranes: {
        name: "Les grues",
        chart: [78, 74],
        teaser: "Des fils tendus entre les flèches. On dirait que quelqu'un recoud le port.",
        fight: "cranes",
        intro: [["suri", "Ne touche pas les fils. Ils coupent. Passe entre deux, ou coupe celle qui les tend."]],
        after: [
          ["suri", "Ma mère cousait comme ça. Très serré."],
          ["suri", "Je ne sais pas pourquoi j'ai dit ça. Je n'ai pas de mère."],
        ],
        ask: "Elle regarde ses mains.",
        gives: { rite: "web" },
        answers: [
          {
            name: "Lui demander son prénom",
            text: "Doucement.",
            do: { flags: ["mother"], trust: { suri: 1 } },
            after: [["suri", "Je l'avais sur le bout de la langue. Il y a un trou, exactement de la taille d'un prénom."]],
          },
          {
            name: "Parler d'autre chose",
            text: "Elle a l'air fatiguée.",
            do: { ashes: 15 },
            after: [["algol", "Délicat. Elle ne saura jamais que tu as entendu."]],
          },
        ],
      },
      register: {
        name: "La salle des signatures",
        chart: [52, 52],
        teaser: "Le livre où signent les Veilleurs. Dorn ne le laisse jamais ouvert.",
        fight: "register",
        intro: [["algol", "J'ai signé ici aussi. Avec ta main, mais c'était moi."]],
        after: [
          [null, "Quarante et une lignes écrites la même nuit, de la même main. En face de chacune, un seul mot : 'Réglé.'"],
          ["ilan", "Ce n'est pas une liste de recrues."],
          ["algol", "Non. C'est une addition."],
        ],
        ask: "L'encre des noms a blanchi. Il en reste un, presque lisible.",
        answers: [
          {
            name: "Arracher la page",
            text: "Dorn le verra.",
            do: { flags: ["page"], trust: { dorn: -1 }, voice: "talbot" },
            after: [[null, "Irène Talbot. En la lisant à voix haute, tu te souviens d'une femme qui comptait."]],
          },
          {
            name: "Remettre le livre en place",
            text: "Et reprendre ce qui est rangé derrière : trente cendres.",
            do: { ashes: 30, trust: { dorn: 1 } },
            after: [["dorn", "Vous avez regardé. Et vous l'avez refermé. C'est ce que j'aurais fait."]],
          },
        ],
      },
      tower: {
        name: "La tour",
        chart: [26, 30],
        teaser: "Dorn y vit, toutes lampes allumées. Elle t'a laissé la porte ouverte.",
        after: [
          ["dorn", "Vous voulez savoir ce que mange une étoile. Un nom."],
          ["dorn", "J'en donne un. Tout le monde oublie la personne. L'étoile se calme, et le jour se lève."],
          ["ilan", "Qui choisit ?"],
          ["dorn", "Qui choisissait, sur votre quai ?"],
        ],
        ask: "Elle ne baisse pas les yeux.",
        answers: [
          {
            name: "Vous avez donné les quarante et un",
            text: "Le dire à voix haute.",
            do: { flags: ["accused"], trust: { dorn: -1, nova: 1 }, grip: -5 },
            after: [
              ["dorn", "Quarante et un contre neuf mille. Vous auriez fait le même calcul."],
              ["dorn", "D'ailleurs, vous l'avez fait. Moi, je n'ai fait que ranger derrière vous."],
            ],
          },
          {
            name: "Je comprends",
            text: "C'est peut-être vrai.",
            do: { flags: ["understood"], trust: { dorn: 2 }, ashes: 30, grip: 5 },
            after: [["dorn", "Je ne vous le demandais pas. Mais ça fait deux ans que j'attendais que quelqu'un le dise."]],
          },
          {
            name: "Et votre nom à vous ?",
            text: "Personne n'a l'air de l'avoir demandé.",
            do: { flags: ["dornName"], trust: { dorn: 1 } },
            after: [
              ["dorn", "Je l'ai donné en premier. Il fallait bien vérifier que ça marchait."],
              ["dorn", "Dorn, c'est le quai où l'on m'a trouvée. Capella, c'est elle. Il ne reste que l'adresse et l'employeur."],
            ],
          },
        ],
      },
      dinner: {
        name: "Chez Suri",
        chart: [76, 28],
        when: "suri>=0",
        teaser: "Elle a dit : viens, j'ai encore fait trop à manger.",
        after: [
          [null, "Deux assiettes, deux verres. Elle t'apporte une troisième assiette."],
          ["suri", "Celle-là n'est pas pour toi. J'en mets toujours une de trop."],
          ["suri", "Je ne sais pas pour qui."],
        ],
        ask: "La soupe refroidit.",
        gives: { heal: true },
        answers: [
          {
            name: "Poser la photo sur l'assiette vide",
            text: "Celle du tiroir de la clinique.",
            need: "photoKept",
            do: { flags: ["photo", "mother"], trust: { suri: 2 }, grip: -6 },
            after: [
              ["suri", "Elle a mes mains."],
              ["suri", "Tu l'avais depuis quand ? Non. Ne réponds pas. Mange."],
            ],
          },
          {
            name: "Raconte-moi ce que tu sais d'elle",
            text: "Même si ce n'est rien.",
            do: { flags: ["mother"], trust: { suri: 1 } },
            after: [["suri", "Elle a les mains froides. Elle chante en épluchant. Elle m'attend. C'est tout ce qu'il reste."]],
          },
          {
            name: "C'est une habitude, rien de plus",
            text: "Elle dormira mieux.",
            do: { flags: ["lied"], grip: 8, ashes: 10 },
            after: [
              ["suri", "Oui. Sûrement."],
              ["algol", "Celui-là était presque tendre."],
            ],
          },
        ],
      },
    },
  },

  {
    star: "mira",
    name: "Mira",
    hours: 4,
    opening: [
      ["dorn", "Mira disparaît une bonne partie de l'année. À chaque fois qu'elle revient, on l'a oubliée. Ce soir, elle revient."],
      ["suri", "Quelqu'un a dormi chez moi. Le lit était refait. Au carré, comme à l'hôpital."],
    ],
    places: {
      school: {
        name: "L'école",
        chart: [24, 80],
        teaser: "La cloche sonne à huit heures. Il n'y a plus de courant depuis deux ans.",
        fight: "school",
        intro: [["algol", "Quand elle sonne, les autres se pressent. Comme avant. C'est émouvant, si on ne fait pas attention."]],
        after: [[null, "Au tableau, la date de la nuit du bac. En dessous, à la craie : 'Demain, sortie à la mer.'"]],
        ask: "Sur le bureau, le cahier d'appel.",
        gives: { rite: "toll" },
        answers: [
          {
            name: "Recopier le cahier d'appel",
            text: "Deux voix pour ton carnet. Tu vas les entendre longtemps.",
            do: { voices: ["delmas", "roch"], grip: 8 },
            after: [[null, "Vingt-trois noms. Deux avec une croix : ceux qui n'ont pas pu monter avec les autres."]],
          },
          {
            name: "Effacer le tableau",
            text: "L'emprise d'Algol recule.",
            do: { grip: -18 },
            after: [
              ["ilan", "Il n'y aura pas de sortie."],
              ["algol", "Tu vois. Oublier, ça soulage. Dorn n'a pas tout inventé."],
            ],
          },
        ],
      },
      archives: {
        name: "Les archives",
        chart: [77, 78],
        teaser: "Un nom effacé laisse une fiche blanche. Quelqu'un les a rangées par ordre alphabétique.",
        after: [
          [null, "Des tiroirs de fiches blanches. À la lettre K, l'une d'elles n'est pas tout à fait vide."],
          [null, "'Awa Kan... 57 ans, couturière. Une fille, infirm...'"],
          ["algol", "Elle met deux assiettes, et tu tiens la deuxième."],
        ],
        ask: "Suri est à la radio. Elle demande si tu as trouvé quelque chose.",
        answers: [
          {
            name: "Lui dire qui était sa mère",
            text: "Et où elle attendait.",
            do: { flags: ["awa", "confessed"], trust: { suri: 2 }, voice: "awa", grip: -14 },
            after: [
              ["suri", "Awa."],
              ["suri", "Elle était sur le quai ?"],
              ["ilan", "Elle disait que sa fille allait arriver. Je lui ai répondu qu'il y avait un second bac."],
              ["suri", "Tu me l'avais dit, le premier soir. Je n'avais pas compris que c'était à moi que tu le disais.", "early"],
              ["suri", "Raccroche. Raccroche, s'il te plaît."],
            ],
          },
          {
            name: "Rien d'intéressant",
            text: "Garder la fiche.",
            do: { flags: ["awaKept", "lied"], grip: 12 },
            after: [
              ["suri", "D'accord. Rentre vite, j'ai fait trop à manger."],
              ["algol", "Tu me nourris bien."],
            ],
          },
          {
            name: "Rendre la fiche à Dorn",
            text: "Elle paie bien : soixante cendres.",
            do: { flags: ["awaGone"], trust: { dorn: 2, suri: -1 }, ashes: 60 },
            after: [["dorn", "Vous auriez pu vous en servir. Je m'en souviendrai. Moi, au moins."]],
          },
        ],
      },
      josue: {
        name: "La fenêtre de Josué",
        chart: [51, 58],
        when: "josue",
        teaser: "Le seul du quai qui soit encore vivant. Il veut te parler seul à seul.",
        after: [
          ["josue", "Je vous ai entendu, ce soir-là. Vous parliez à une vieille dame."],
          ["josue", "Vous avez dit : 'Le suivant arrive, madame, gardez bien votre place.'"],
          ["josue", "Moi, j'ai gardé la mienne. J'étais trop poli pour partir à la nage avant quatre heures."],
        ],
        ask: "Il n'a pas l'air en colère.",
        answers: [
          {
            name: "Dites-le à tout le monde",
            text: "Vous en avez le droit.",
            do: { flags: ["josueFree"], voice: "castan", grip: -8, trust: { nova: 1 } },
            after: [
              ["josue", "Non. C'est à vous de le dire. Moi, je veux seulement être là quand vous le ferez."],
              ["josue", "Le vieux monsieur à côté de moi s'appelait Émile. Notez-le, si vous notez."],
            ],
          },
          {
            name: "N'en parlez pas à Suri",
            text: "Pas encore.",
            do: { flags: ["josueHush"], grip: 10 },
            after: [["josue", "Vous me demandez encore d'attendre."]],
          },
        ],
      },
      ferry: {
        name: "Le bac",
        chart: [24, 34],
        hours: 2,
        danger: 3,
        teaser: "Il est couché devant le quai. Nova tourne autour depuis deux nuits.",
        fight: "ferry",
        intro: [
          ["nova", "Tu voles avec la menteuse."],
          ["ilan", "Rentre avec moi."],
          ["nova", "Elle a mangé sa propre soeur. Elle te l'a dit, ça ?"],
          ["algol", "Il n'a jamais demandé."],
        ],
        after: [
          ["nova", "Il est revenu, ton bac."],
          ["nova", "Le pilote t'avait entendu. Il t'a cru. Il a déposé ses soixante, et il a fait demi-tour pour être le suivant."],
          ["nova", "Quand il est arrivé, il n'y avait plus personne sur le quai."],
        ],
        ask: "Elle a coupé ses moteurs. Elle attend.",
        gives: { voice: "bel", ashes: 30 },
        answers: [
          {
            name: "Je savais qu'il n'y en avait pas",
            text: "Sans rien ajouter.",
            do: { flags: ["confessed", "novaTruth"], trust: { nova: 2 }, grip: -10 },
            after: [
              ["nova", "Deux ans pour une phrase."],
              ["nova", "Je ne suis pas morte, Ilan. J'étais restée pour entendre si tu la dirais."],
            ],
          },
          {
            name: "Il fallait qu'ils restent calmes",
            text: "Il y avait des enfants.",
            do: { flags: ["excuse"], ashes: 20 },
            after: [["nova", "Ils étaient calmes. C'est ce qu'il y avait de pire."]],
          },
        ],
      },
      hush: {
        name: "Le stade",
        chart: [76, 32],
        teaser: "Il a servi d'hôpital. On y parle encore, tout bas.",
        fight: "hush",
        intro: [["suri", "Ils sont beaucoup, cette fois. Tu ne les auras pas tous. Prends ceux que tu peux."]],
        after: [
          ["suri", "Il y en a un qui m'a dit merci, madame. Comme si je faisais mon service."],
          ["ilan", "Tu le faisais."],
        ],
        gives: { voice: "castan", shard: true, trust: { suri: 1 } },
      },
    },
  },

  {
    star: "capella",
    name: "Capella",
    hours: 4,
    opening: [
      ["dorn", "Cette nuit, c'est mon étoile. Elle n'a plus rien à manger. Elle m'a demandé un nom que je n'ai pas."],
      ["algol", "Je te l'avais dit. C'est une addition. Un jour, on n'a plus de monnaie."],
    ],
    /** What the past brings back by itself. The first event whose condition holds happens. */
    events: [
      {
        when: "josue !confessed",
        lines: [
          ["suri", "Josué m'a raconté le quai."],
          ["suri", "Tout. Même ta voix. Il l'imite bien."],
          ["ilan", "Suri."],
          ["suri", "Tu as mangé à ma table. À côté de son assiette.", "mother"],
          ["suri", "Je vole encore avec toi parce qu'il y a des gens en bas. Pour rien d'autre."],
        ],
        do: { flags: ["exposed", "confessed"], trust: { suri: -3 } },
      },
      {
        when: "awa",
        lines: [
          ["suri", "J'ai remis deux assiettes, hier. Cette fois je savais pour qui."],
          ["suri", "Ça ne veut pas dire que je te pardonne. Ça veut dire que j'ai mangé."],
        ],
        do: {},
      },
    ],
    places: {
      office: {
        name: "Le bureau de Dorn",
        chart: [27, 80],
        teaser: "Elle t'attend. Elle a sorti deux verres.",
        after: [
          ["dorn", "Je suis fatiguée, Ilan. Il faut quelqu'un pour tenir le livre après moi."],
          ["dorn", "Vous savez mentir à des gens pour leur bien. C'est tout le métier."],
        ],
        ask: "La clé de la tour est posée entre les deux verres.",
        answers: [
          {
            name: "Prendre la clé",
            text: "Quatre-vingts cendres, un éclat, et le livre.",
            do: { flags: ["heir"], trust: { dorn: 2, suri: -1, nova: -1 }, ashes: 80, shard: true },
            after: [["dorn", "Vous verrez. Le premier mois, on compte. Ensuite, on ne compte plus."]],
          },
          {
            name: "Refuser",
            text: "Elle n'insistera pas.",
            do: { trust: { nova: 1, suri: 1 } },
            after: [["dorn", "Alors dites-moi ce que je leur donne, demain, à votre place. Non ? C'est bien ce que je pensais."]],
          },
          {
            name: "Je veux d'abord les noms",
            text: "Tu as vu le livre.",
            need: "page|accused|dornName",
            do: { flags: ["tip"], hours: 1, trust: { dorn: 1 } },
            after: [["dorn", "Sous la tour. L'escalier de service. Je ne vous ai rien dit, et je l'oublierai très bien."]],
          },
        ],
      },
      guard: {
        name: "Le hangar",
        chart: [76, 80],
        teaser: "Les derniers pilotes de Dorn ont l'ordre de te barrer la route.",
        fight: "guard",
        intro: [["algol", "Des gens, cette fois. Enfin, ce qu'il en reste. Ils volent mieux que tes monstres."]],
        after: [[null, "Le plus jeune a dix-neuf ans. Il a signé pour payer les études de son frère. Il ne sait plus le prénom du frère."]],
        ask: "Son étoile bat encore dans la coque.",
        answers: [
          {
            name: "Le laisser repartir",
            text: "Avec son étoile.",
            do: { flags: ["spared"], trust: { suri: 1, nova: 1 }, heal: true },
            after: [[null, "Il décolle de travers. Au bout de la piste, il fait clignoter ses feux. Merci, ou attention."]],
          },
          {
            name: "Prendre son étoile",
            text: "Soixante-dix cendres. Il ne volera plus.",
            do: { ashes: 70, grip: 10 },
            after: [["algol", "Une toute petite. Elle s'appelait comment ? Trop tard."]],
          },
        ],
      },
      names: {
        name: "Sous la tour",
        chart: [52, 56],
        danger: 2,
        teaser: "La chambre où Dorn range ce qu'elle a donné. Elle n'y descend plus.",
        fight: "names",
        intro: [["suri", "Il fait froid. On dirait une salle d'attente."]],
        after: [
          [null, "Des milliers de fiches blanches. À part, dans une boîte à chaussures, quarante et une."],
          [null, "Celles-là, elle ne les a jamais mélangées aux autres."],
        ],
        ask: "La boîte ne pèse rien.",
        answers: [
          {
            name: "Emporter la boîte",
            text: "Trois voix de plus pour ton carnet.",
            do: { flags: ["box"], more: 3, trust: { dorn: -1, nova: 1 }, grip: 6 },
            after: [["ilan", "Je les ai comptés une fois. Je peux recommencer."]],
          },
          {
            name: "La brûler ici",
            text: "Personne ne devrait avoir à porter ça. Cinquante cendres.",
            do: { flags: ["boxBurnt"], ashes: 50, grip: -15 },
            after: [["algol", "C'est ce qu'elle espérait, tu sais. Depuis deux ans, elle attend que quelqu'un le fasse à sa place."]],
          },
        ],
      },
      valises: {
        name: "Le quai, encore",
        chart: [25, 32],
        teaser: "Suri est assise au milieu des valises. Elle les compte.",
        after: [
          ["suri", "Quarante et une. J'en ai ouvert une. Il y avait un pyjama et une boîte à couture.", "awa|mother"],
          ["suri", "Quarante et une. Je n'ose pas les ouvrir.", "!awa !mother"],
          ["suri", "Tu peux t'asseoir. Je ne te promets rien.", "confessed"],
          ["suri", "Tu te souviens de ma question, le premier soir ?", "!confessed"],
        ],
        ask: "La mer est très calme.",
        answers: [
          {
            name: "Tout lui dire",
            text: "Le quai, la radio, le second bac.",
            need: "!confessed",
            do: { flags: ["confessed", "late"], trust: { suri: 1 }, grip: -15 },
            after: [
              ["suri", "Tu aurais pu le dire le premier soir."],
              ["ilan", "Oui."],
              ["suri", "Bon. Au moins, celle-là, tu ne l'as pas arrangée."],
            ],
          },
          {
            name: "S'asseoir et compter avec elle",
            text: "Sans parler.",
            do: { trust: { suri: 1 }, heal: true, more: 1 },
            after: [[null, "Vous arrivez au même nombre. Elle pose sa main sur la dernière valise et ne la retire pas."]],
          },
          {
            name: "Lui prendre la lampe et rentrer",
            text: "Vingt cendres. Il est tard.",
            do: { ashes: 20, trust: { suri: -1 }, grip: 5 },
            after: [["suri", "Il est toujours tard, avec toi."]],
          },
        ],
      },
      radio: {
        name: "Une fréquence",
        chart: [76, 34],
        when: "nova>=1",
        teaser: "Un grésillement sur une bande que personne n'utilise. Tu connais ce souffle.",
        after: [
          ["nova", "Deux étoiles. La petite a mangé la grosse, et c'est elle qui brille maintenant. C'est écrit dans tous les livres."],
          ["nova", "Elle ne veut pas ton corps, Ilan. Elle cherche quelqu'un qui ait fait pareil. Pour ne plus être la seule."],
          ["algol", "Elle a toujours été la plus fine des deux."],
        ],
        ask: "Demain, il ne restera qu'une étoile à abattre.",
        gives: { rite: "call" },
        answers: [
          {
            name: "Reste en ligne, demain",
            text: "Tu ne veux pas y aller seul.",
            do: { flags: ["novaAlly"], trust: { nova: 1 } },
            after: [["nova", "J'ai jamais raccroché. C'est toi qui avais baissé le son."]],
          },
          {
            name: "Éloigne-toi d'ici",
            text: "Au moins elle.",
            do: { flags: ["novaSafe"], trust: { nova: -1 }, grip: -5 },
            after: [["nova", "Tu ne décides plus qui monte dans le bac."]],
          },
        ],
      },
    },
  },

  {
    star: "algol",
    name: "Algol",
    hours: 2,
    opening: [
      [null, "Ce soir, aucune étoile n'est tombée."],
      ["algol", "Tu as remarqué ? Il ne reste que moi."],
      ["ilan", "C'était toi, depuis le début ?"],
      ["algol", "Non. C'était toi. Moi, je regardais."],
    ],
    places: {
      house: {
        name: "La maison Vesper",
        chart: [26, 72],
        teaser: "La lumière du couloir est allumée.",
        fight: "house",
        intro: [["ilan", "Notre père la laissait toute la nuit. Pour qu'on sache qu'il y avait quelqu'un."]],
        after: [
          [null, "Sur le mur du couloir, l'écriture de Nova : 'Je ne suis pas restée pour mourir. Je suis restée parce que tu mentais.'"],
          [null, "Et plus bas, plus petit : 'Il fallait bien que quelqu'un leur dise la vérité. Ils l'ont mieux prise que toi.'"],
        ],
        ask: "L'interrupteur est à ta gauche.",
        gives: { voice: "oriol" },
        answers: [
          {
            name: "Laisser la lumière",
            text: "Il y a peut-être quelqu'un.",
            do: { flags: ["light"], trust: { nova: 1 }, heal: true },
            after: [["algol", "On la voit de très loin, tu sais. Même moi, je la voyais."]],
          },
          {
            name: "Éteindre",
            text: "L'emprise d'Algol recule.",
            do: { grip: -25 },
            after: [["ilan", "Il n'y a plus personne ici."]],
          },
        ],
      },
      water: {
        name: "L'eau",
        chart: [74, 70],
        danger: 3,
        teaser: "À cet endroit, la mer est plate. Ils sont en dessous.",
        fight: "water",
        intro: [["suri", "Descends tout doucement. On n'entre pas chez les gens en courant."]],
        after: [
          [null, "'On vous a entendu, monsieur. On vous a cru. C'était gentil.'"],
          ["ilan", "Ce n'était pas gentil."],
          [null, "'On sait. On le savait déjà. Vous aviez l'air tellement fatigué.'"],
        ],
        gives: { more: 2, ashes: 40, shard: true },
      },
      microphone: {
        name: "Le micro du port",
        chart: [50, 32],
        teaser: "Il fonctionne encore. Toute la côte peut l'entendre.",
        after: [
          [null, "Un voyant rouge. Neuf mille personnes dorment à portée de voix."],
          ["algol", "Tu ne vas quand même pas faire ça maintenant."],
        ],
        ask: "Le micro est ouvert.",
        answers: [
          {
            name: "Dire ce que tu as fait",
            text: "Ton nom, le quai, le second bac.",
            do: { flags: ["public", "confessed"], trust: { suri: 1, nova: 1 }, grip: -30 },
            after: [
              ["ilan", "Ici Ilan Vesper. Je chargeais le bac. Il n'y avait pas de second bac, et je le savais."],
              [null, "Personne ne répond. Puis, sur la côte, une fenêtre s'allume. Puis dix."],
            ],
          },
          {
            name: "Appeler les Veilleurs en renfort",
            text: "Quatre-vingts cendres, et des vies.",
            do: { ashes: 80, heal: true, trust: { dorn: 1 } },
            after: [["dorn", "Ils arrivent. Pour de vrai, cette fois."]],
          },
          {
            name: "Reposer le micro",
            text: "Les laisser dormir.",
            do: { grip: 15, flags: ["silent"] },
            after: [["algol", "Voilà. Ne réveille personne. C'est ce que tu fais de mieux."]],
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
