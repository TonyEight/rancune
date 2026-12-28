/**
 * The seven nights: their places, who waits there, what can be decided.
 *
 * A place takes one hour or two out of those that remain before the star. Nobody can see them all in one
 * story. Lines and answers may carry a condition, read by fate.js: "awa", "!awa", "suri>=2".
 *
 * An answer changes things through do: flags, trust in someone, voices found or lost, ashes, hold, rite, hours.
 *
 * What the player must not guess too early is said in docs/RECIT.md: who sat on the sixtieth seat, what the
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
    aim: "Retrouver la trace des quarante et une personnes restées sur le quai.",
    hours: 7,
    opening: [
      [
        "dorn hard",
        "Vous voilà Veilleur. Cinq étoiles vont tomber sur Port-Sel, une par nuit. En face, de l'autre côté de l'eau, neuf mille personnes dorment.",
      ],
      [
        "dorn tired",
        "La ville est vide depuis deux ans. Ce qui bouge encore, ce sont des rancunes : ce qui reste de ceux que tout le monde a oubliés.",
      ],
      ["dorn", "Ne leur parlez pas. Abattez-les, puis cherchez ce que vous voulez dans la ville."],
      ["algol", "Première étoile : Bételgeuse. D'ici là, chaque endroit te prend une heure. Tu ne verras pas tout. Personne ne voit tout."],
    ],
    recap:
      "Cinq étoiles vont tomber sur Port-Sel, une par nuit, en face de neuf mille personnes endormies. D'ici là, chaque endroit visité prend une heure, et ce qui bouge encore est une rancune : il faut l'abattre.",
    places: {
      quay: {
        name: "L'embarcadère",
        chart: [50, 88],
        first: true,
        teaser: "Le quai où tu chargeais le bac. Personne n'y est revenu depuis.",
        fight: "quay",
        intro: [
          ["suri", "Suri Kanté. Je vole à ta gauche. Avant, j'étais infirmière dans cette ville."],
          ["ilan tender", "Ilan. On entre, on cherche des survivants, on compte après."],
          ["suri doubt", "Et si le compte n'est pas bon ?"],
        ],
        after: [
          ["suri", "Il y a des valises sur le quai. Fermées, bien alignées. Une quarantaine."],
          ["suri away", "Les gens qui les ont posées là avaient l'air tranquilles. On ne range pas sa valise quand on a peur."],
          ["suri doubt", "Tu étais secouriste, toi. Tu sais pourquoi ils ont attendu ici, au lieu de partir à la nage ?"],
          [null, "Elle ne sait pas que c'était toi, l'homme au gilet orange."],
        ],
        ask: "Que réponds-tu à Suri ?",
        answers: [
          {
            name: "Ils ont cru qu'un autre bac venait",
            text: "C'est vrai. Tu ne dis pas qui le leur a fait croire.",
            do: { flags: ["half"], trust: { suri: 1 } },
            after: [
              ["suri shock", "Qui leur a dit ça ?"],
              ["ilan sad", "Quelqu'un qui voulait qu'ils restent calmes."],
              ["suri doubt", "Je n'aimerais pas être à sa place."],
            ],
          },
          {
            name: "Je ne sais pas",
            text: "Elle ne te demandera rien de plus. Pour l'instant.",
            do: { flags: ["lied"], grip: 12, rite: "witness" },
            after: [["algol", "Voilà. Ça, c'est bon. Tiens, regarde comme je vois bien quand tu me nourris."]],
          },
          {
            name: "C'est moi qui le leur ai dit",
            text: "Et tu savais qu'il n'y avait pas d'autre bac.",
            do: { flags: ["confessed"], trust: { suri: -1 }, grip: -10 },
            after: [
              ["suri shock", "C'est toi."],
              ["ilan", "Il restait quarante et une personnes et pas une place. Je leur ai dit que le suivant arrivait. Ils se sont assis."],
              ["suri shock", "Le premier soir. Tu me dis ça le premier soir."],
              ["ilan", "Tu as demandé."],
              ["suri angry", "Ne me parle plus avant demain."],
            ],
          },
        ],
      },
      market: {
        name: "La halle",
        chart: [19, 75],
        teaser: "Des lumières bougent sous le marché couvert. Hier, tout était éteint.",
        fight: "market",
        intro: [
          ["suri sad", "C'est là que je faisais mes courses. Enfin, je crois. Je me souviens des étals, pas de qui portait le panier."],
          ["algol", "Attention aux lanternes. Tant que l'une brille, elle protège les autres. Attends qu'elle s'éteigne, et frappe."],
        ],
        after: [
          [null, "Des étals intacts. Un carnet de crédit ouvert à la dernière page : 'Awa K., deux pains, paiera demain.'"],
          ["ilan ask", "Awa K. Ça te dit quelque chose ?"],
          ["suri doubt", "Non. Kanté commence par un K, si c'est ta question. On est plus d'un dans l'annuaire."],
          [null, "Au fond, un groupe électrogène tourne encore. Il peut éclairer la halle, ou nourrir ton vaisseau."],
        ],
        ask: "Il n'y a de courant que pour l'un des deux.",
        gives: { rite: "swarm" },
        answers: [
          {
            name: "Rallumer la halle",
            text: "La lumière se verra de toute la ville. Si quelqu'un y vit encore, il saura.",
            do: { flags: ["josue"], trust: { suri: 1 } },
            after: [
              [null, "Dix minutes plus tard, en face, une fenêtre s'allume. Un homme y vit seul, depuis deux ans."],
              ["suri wry", "Il s'appelle Josué. Il dit qu'il était sur le quai, la nuit du bac. Il a nagé."],
              ["ilan shock", "Un survivant."],
              ["suri doubt", "Le seul. Il ne te quitte pas des yeux. Vous vous connaissez ?"],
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
        chart: [81, 75],
        teaser: "Suri y travaillait. Elle n'en parle pas.",
        fight: "clinic",
        intro: [
          ["suri fear", "Je travaillais ici. Regarde : des gens tombent encore du toit, lentement, depuis deux ans."],
          ["suri tender", "Ceux-là, ne tire pas dessus. Va les chercher en vol."],
          ["algol", "Ils sont morts depuis longtemps."],
          ["suri sad", "Alors explique-moi pourquoi ils pèsent encore quelque chose dans mes bras."],
        ],
        after: [
          [null, "Dans son ancien vestiaire, une photo : Suri, et une femme plus âgée qui rit. Elles ont les mêmes mains."],
          [null, "Au dos, il y avait un nom. Il ne reste qu'une tache blanche, comme si l'encre avait eu honte."],
        ],
        ask: "Suri range ses affaires à côté. Elle n'a pas vu la photo.",
        gives: { rite: "suture", voice: "serac" },
        answers: [
          {
            name: "Lui donner la photo",
            text: "Elle ne reconnaîtra peut-être pas la femme.",
            do: { flags: ["photo"], trust: { suri: 1 } },
            after: [
              ["suri doubt", "C'est qui ? Elle me tient par l'épaule. On dirait qu'on se connaît bien."],
              ["ilan ask", "Elle te ressemble."],
              ["suri shock", "Je ne connais pas cette femme."],
              ["suri grief", "Ilan. Pourquoi est-ce que je pleure ?"],
            ],
          },
          {
            name: "Garder la photo",
            text: "Tu veux comprendre avant de lui en parler.",
            do: { flags: ["photoKept"], grip: 6 },
            after: [["algol", "Tu gardes beaucoup de choses. Je commence à manquer de place."]],
          },
        ],
      },
      lighthouse: {
        name: "Le phare",
        chart: [22, 24],
        teaser: "Le gardien notait tout. Son registre est peut-être encore là.",
        after: [
          [
            null,
            "Le gardien notait tout. Voici la nuit du bac : '23 h 40, radio de la commandante Dorn. Pas de second bac. Vesper confirme.'",
          ],
          ["ilan grief", "Vesper, c'est moi. C'est l'heure où je l'ai su."],
          [null, "'23 h 55. Vesper annonce aux gens que le suivant arrive. Je laisse la lampe allumée, au cas où ce serait vrai.'"],
          ["algol", "Belle page. La seule preuve écrite que tu as menti. Bien sèche, elle brûlerait en trois secondes."],
        ],
        ask: "Que fais-tu de cette page ?",
        gives: { voice: "pinel" },
        answers: [
          {
            name: "La lire sur la fréquence de Nova",
            text: "Elle écoute peut-être.",
            do: { flags: ["novaHeard"], trust: { nova: 1 }, rite: "call" },
            after: [
              ["ilan ask", "Nova, si tu m'entends. J'ai trouvé le registre du phare. Je te le lis."],
              [null, "Tu lis tout. Un grésillement. Puis une voix que tu n'as pas entendue depuis deux ans."],
              ["nova wry", "Tu l'as gardée combien de temps, avant de la lire ?"],
              ["ilan shock", "Nova ! Tu es où ?"],
              [null, "Elle a déjà coupé. Mais elle est vivante."],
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
        chart: [78, 24],
        hours: 2,
        danger: 2,
        teaser: "Quelque chose tient la jetée. De loin, on dirait des doigts.",
        fight: "pier",
        intro: [
          [
            "dorn hard",
            "Une Main tient la jetée. C'est le nom des plus grosses rancunes : elles serrent quelque chose et ne le lâchent plus.",
          ],
          ["dorn ask", "Une pilote lui a tenu tête il y a deux ans, seule. Votre soeur."],
          ["ilan doubt", "Et après ?"],
          ["dorn doubt", "Elle n'est pas rentrée. Son vaisseau non plus. Je n'ai jamais dit qu'elle était morte."],
        ],
        after: [
          [null, "La Main s'ouvre. Dans la paume, un ticket de bac. Numéro soixante et un."],
          ["ilan hard", "Le bac avait soixante places."],
          ["algol", "Le premier de ceux qui sont restés, donc. À une place près."],
          [null, "Au dos, un nom presque effacé : Paul Arnoux. Tu le recopies vite, avant qu'il disparaisse."],
        ],
        gives: { rite: "grasp", voice: "arnoux", ashes: 25 },
      },
      tickets: {
        name: "La billetterie",
        chart: [50, 62],
        teaser: "Un guichet, un tampon, un carnet à souches. Le port tenait ses comptes.",
        after: [
          [null, "Le carnet à souches de cette nuit-là. Un talon par billet donné, places assises ou non. Tu les comptes : cent deux."],
          ["ilan", "On était cent un. J'ai compté les gens moi-même, trois fois."],
          [null, "Tu recommences. Cent deux. Quelqu'un était sur ce quai, et tu ne t'en souviens pas."],
          [null, "Le talon soixante est déchiré de travers. Au dos, on a dessiné un bateau au crayon de couleur."],
        ],
        ask: "Qui était la cent deuxième personne ?",
        gives: { voice: "mercier" },
        answers: [
          {
            name: "Garder le talon soixante",
            text: "Le bateau a une seule passagère. Elle fait signe.",
            do: { flags: ["stub"] },
            after: [
              ["algol", "Qu'est-ce que tu veux faire de ça ? Ce n'est qu'un bout de papier."],
              ["algol", "Jette-le."],
            ],
          },
          {
            name: "Brûler le carnet",
            text: "Quarante cendres. Les comptes sont faux, de toute façon.",
            do: { ashes: 40, grip: 5 },
            after: [["algol", "Bien. Je n'aime pas les gens qui recomptent."]],
          },
        ],
      },
      car: {
        name: "Ta voiture",
        chart: [19, 48],
        teaser: "Elle est restée sur le parking du port, portière ouverte. La clé est dessus.",
        after: [
          [null, "Ça sent encore le café. Une veste, une carte marine. À l'arrière, un siège d'enfant, et des miettes de biscuit."],
          ["suri doubt", "Tu as des enfants ?"],
          ["ilan", "Non."],
          ["suri doubt", "Alors ce siège, c'est à qui ?"],
        ],
        ask: "La question est simple. Tu mets longtemps à répondre.",
        answers: [
          {
            name: "Je ne sais pas",
            text: "C'est la vérité. Elle te fait peur.",
            do: { flags: ["seat"], trust: { suri: 1 }, grip: 4 },
            after: [
              ["suri doubt", "Comment ça, tu ne sais pas ? C'est ta voiture."],
              ["ilan sad", "Je sais. Je le regarde, et il n'y a rien. Comme toi avec la photo.", "photo"],
              ["ilan sad", "Je sais. Je le regarde, et il n'y a rien.", "!photo"],
              ["algol", "Elle était d'occasion. Tu l'as achetée d'occasion. Dis-lui, et changeons de sujet."],
            ],
          },
          {
            name: "Elle était d'occasion",
            text: "Ça doit être ça.",
            do: { flags: ["lied"], grip: 8 },
            after: [[null, "Suri hoche la tête. Dans la boîte à gants, la facture dit : neuve."]],
          },
          {
            name: "Siphonner le réservoir",
            text: "Quarante cendres, et on ne parle plus de la voiture.",
            do: { ashes: 40 },
            after: [["suri tired", "D'accord. On ne parle plus de la voiture."]],
          },
        ],
      },
      tank: {
        name: "Le château d'eau",
        chart: [81, 48],
        teaser: "De là-haut, on voit l'autre rive. Neuf mille personnes, et leurs lumières.",
        fight: "tank",
        intro: [
          ["algol", "Regarde en face, de l'autre côté de l'eau. Les neuf mille. Ils dorment."],
          ["ilan", "Ce sont ceux qu'on a évacués avant. Et les soixante du bac."],
          ["algol", "Ils ne savent même pas ce que tu leur coûtes. Ni ce qu'ils t'ont coûté."],
        ],
        after: [
          [null, "En face, une seule fenêtre clignote. Trois coups brefs, une pause. Trois coups brefs."],
          ["suri away", "Un faux contact."],
          ["ilan", "Non. C'est un signal. On apprend ça aux enfants, sur les bateaux : trois coups, je suis là."],
          ["suri wry", "On l'apprend à qui ? Tu m'as dit que tu n'avais pas d'enfant."],
        ],
        ask: "Ça recommence. Trois coups, une pause.",
        gives: { voice: "petit" },
        answers: [
          {
            name: "Répondre avec tes phares",
            text: "Trois coups. Pour voir.",
            do: { flags: ["signal"], grip: -5 },
            after: [
              [null, "La fenêtre s'éteint d'un coup. Puis elle se rallume, et elle ne clignote plus."],
              ["ilan wry", "On dirait que ça l'a surpris."],
            ],
          },
          {
            name: "Couper tes feux",
            text: "Une lumière attire les étoiles. Trente cendres sur les épaves du toit.",
            do: { ashes: 30 },
            after: [
              ["algol", "Voilà. Reste avec moi."],
              [null, "En face, ça clignote encore longtemps."],
            ],
          },
        ],
      },
    },
  },

  {
    star: "antares",
    name: "Antarès",
    title: "Ce que mange une étoile",
    aim: "Découvrir qui a effacé les noms des quarante et un, et pourquoi.",
    hours: 7,
    opening: [
      [null, "Bételgeuse est tombée. Les gens que tu as entendus dans son feu étaient ceux du quai. Tu en es sûr."],
      ["ilan doubt", "Commandante, j'ai cherché leurs noms partout. Il n'y en a nulle part. Ni registre, ni avis de recherche."],
      ["dorn hard", "Treize pilotes refusent de décoller, ce soir. Ils disent qu'on les appelle par leur prénom."],
      ["ilan doubt", "Vous ne m'avez pas répondu."],
      ["dorn hard", "Non. Antarès se lève dans quelques heures. Bonne nuit, Vesper."],
      ["suri doubt", "Je vole avec toi. Je n'ai pas dit que je te parlais.", "confessed"],
      [
        "suri doubt",
        "Quarante valises et pas un seul nom. On n'oublie pas quarante personnes, Ilan. Pas toute une ville en même temps.",
        "!confessed",
      ],
    ],
    places: {
      tunnel: {
        name: "Le tunnel",
        chart: [19, 75],
        teaser: "La seule route pour sortir de la ville. Elle n'a jamais été dégagée.",
        fight: "tunnel",
        intro: [
          ["suri away", "C'était la seule route pour sortir de la ville. Elle s'est bouchée en une heure."],
          ["algol", "Des cornes. Ils foncent droit devant. Ils ont toujours foncé droit devant."],
        ],
        after: [
          [null, "Des voitures vides, toutes tournées vers la mer. Leurs occupants ont fini à pied. Certains sont arrivés jusqu'au quai."],
          [null, "Sur un pare-brise, au doigt : 'POUSSEZ PAS, IL Y A UN ENFANT.'"],
          ["ilan", "Les papiers sont restés dans les boîtes à gants. Il y a encore des noms lisibles."],
        ],
        ask: "Des noms qu'on peut encore sauver, ou de l'essence.",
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
        chart: [81, 75],
        teaser: "Des fils tendus entre les flèches. On dirait que quelqu'un recoud le port.",
        fight: "cranes",
        intro: [["suri fear", "Ne touche pas les fils. Ils coupent. Passe entre deux, ou coupe celle qui les tend."]],
        after: [
          [null, "Les fils retombent. Quelqu'un avait recousu les voiles, les bâches, les filets. Des points minuscules, très serrés."],
          ["suri away", "Ma mère cousait comme ça."],
          ["ilan doubt", "Tu ne m'as jamais parlé de ta mère."],
          [
            "suri sad",
            "Je ne sais pas pourquoi j'ai dit ça. Je n'ai pas de mère. Enfin, tout le monde en a une. Mais moi, je n'en trouve pas.",
          ],
        ],
        ask: "Elle regarde ses mains.",
        gives: { rite: "web" },
        answers: [
          {
            name: "Lui demander le prénom de sa mère",
            text: "Doucement.",
            do: { flags: ["mother"], trust: { suri: 1 } },
            after: [["suri sad", "Je l'avais sur le bout de la langue. Il y a un trou, exactement de la taille d'un prénom."]],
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
        chart: [50, 62],
        teaser: "Le livre où signent les Veilleurs. Dorn ne le laisse jamais ouvert.",
        fight: "register",
        intro: [
          ["suri wry", "On cambriole notre propre commandante. Tu cherches quoi, exactement ?"],
          ["ilan doubt", "Une liste. Quarante et un noms, qui n'existent nulle part ailleurs."],
          ["algol", "J'ai signé dans ce livre aussi. Avec ta main, mais c'était moi."],
        ],
        after: [
          [null, "Quarante et une lignes, écrites la même nuit, de la même main. En face de chacune, un seul mot : 'Réglé.'"],
          ["suri sad", "Ce n'est pas une liste de pilotes."],
          ["algol", "Non. C'est une addition."],
          [null, "L'encre des noms a blanchi, comme au dos de la photo. Il en reste un seul, presque lisible."],
        ],
        ask: "C'est l'écriture de Dorn. Que fais-tu de la page ?",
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
            after: [["dorn hard", "Vous avez regardé. Et vous l'avez refermé. C'est ce que j'aurais fait."]],
          },
        ],
      },
      tower: {
        name: "La tour",
        chart: [24, 24],
        teaser: "Dorn y vit, toutes lampes allumées. Elle t'a laissé la porte ouverte.",
        after: [
          ["ilan hard", "Quarante et un noms dans votre livre, et le mot 'réglé'. Expliquez-moi."],
          ["dorn hard", "Asseyez-vous. Vous savez comment on arrête une étoile en se battant. Il y a une autre façon."],
          ["dorn hard", "On lui donne un nom. Celui d'une vraie personne. L'étoile le mange, et elle s'arrête de tomber."],
          ["ilan doubt", "Et la personne ?"],
          ["dorn tired", "Tout le monde l'oublie. Ses amis, ses enfants, les registres. Et au bout d'une minute, elle s'efface aussi."],
          ["dorn tired", "La nuit du bac, une étoile tombait sur les neuf mille. Je n'avais plus un seul pilote en l'air."],
          ["ilan tired", "Vous avez donné les quarante et un du quai."],
          ["dorn hard", "Vous leur aviez dit d'attendre. Moi, je les ai comptés."],
        ],
        ask: "Elle ne baisse pas les yeux.",
        answers: [
          {
            name: "Vous les avez tués",
            text: "Le dire à voix haute.",
            do: { flags: ["accused"], trust: { dorn: -1, nova: 1 }, grip: -5 },
            after: [
              ["dorn hard", "Quarante et un contre neuf mille. Vous auriez fait le même calcul."],
              [
                "dorn hard",
                "D'ailleurs, vous l'avez fait. Soixante places, et vous avez choisi qui montait. Moi, je n'ai fait que ranger derrière vous.",
              ],
            ],
          },
          {
            name: "Je comprends",
            text: "C'est peut-être vrai.",
            do: { flags: ["understood"], trust: { dorn: 2 }, ashes: 30, grip: 5 },
            after: [["dorn sad", "Je ne vous le demandais pas. Mais ça fait deux ans que j'attendais que quelqu'un le dise."]],
          },
          {
            name: "Et votre nom à vous ?",
            text: "Personne n'a l'air de l'avoir demandé.",
            do: { flags: ["dornName"], trust: { dorn: 1 } },
            after: [
              ["dorn tired", "Je l'ai donné en premier. Il fallait bien vérifier que ça marchait."],
              [
                "dorn sad",
                "Dorn, c'est le quai où l'on m'a trouvée. Capella, c'est mon étoile. Il ne me reste que l'adresse et l'employeur.",
              ],
              ["ilan sad", "Et quelqu'un vous cherche ?"],
              ["dorn doubt", "Si quelqu'un me cherche, il ne sait pas qui."],
            ],
          },
        ],
      },
      dinner: {
        name: "Chez Suri",
        chart: [76, 24],
        when: "suri>=0",
        teaser: "Elle a dit : viens, j'ai encore fait trop à manger.",
        after: [
          ["suri smile", "Assieds-toi. Ce n'est pas un rendez-vous, c'est du riz."],
          [null, "Elle a mis deux assiettes. Puis elle en sort une troisième, la pose, et la regarde."],
          ["suri wry", "Celle-là n'est pas pour toi. J'en mets toujours une de trop. Tous les soirs, depuis deux ans."],
          ["ilan", "Pour qui ?"],
          ["suri sad", "Je ne sais pas. C'est idiot. Je crois que j'attends quelqu'un."],
          [
            null,
            "Toi, tu sais ce que font les étoiles, maintenant. Tu sais ce que veut dire cette assiette.",
            "accused|understood|dornName",
          ],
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
              ["suri away", "Elle a mes mains."],
              ["suri ask", "Tu l'avais depuis quand ? Non. Ne réponds pas. Mange."],
            ],
          },
          {
            name: "Raconte-moi ce que tu sais d'elle",
            text: "Même si ce n'est rien.",
            do: { flags: ["mother"], trust: { suri: 1 } },
            after: [["suri sad", "Elle a les mains froides. Elle chante en épluchant. Elle m'attend. C'est tout ce qu'il reste."]],
          },
          {
            name: "C'est une habitude, rien de plus",
            text: "Elle dormira mieux.",
            do: { flags: ["lied"], grip: 8, ashes: 10 },
            after: [
              ["suri sad", "Oui. Sûrement."],
              ["algol", "Celui-là était presque tendre."],
            ],
          },
        ],
      },
      dam: {
        name: "L'usine des eaux",
        chart: [19, 48],
        hours: 2,
        danger: 2,
        teaser: "Les bassins sont pleins. Algol n'aime pas les miroirs, elle insiste pour y aller.",
        fight: "dam",
        intro: [
          ["algol", "J'ai vu ta nuit, tu sais. En entier. C'est mon métier, de voir."],
          ["algol", "L'eau garde bien les images. Occupe-toi de ceux qui flottent, et je te montre quelque chose."],
        ],
        after: [
          [null, "L'eau se calme. Dans le bassin, on voit le quai, il y a deux ans. Toi, en gilet orange, tout au bord."],
          [null, "Dans ta main, il y a une autre main. Toute petite."],
          ["ilan doubt", "C'est qui ?"],
          ["algol", "Tu veux que je continue ?"],
        ],
        ask: "L'image tremble. Elle attend ta réponse.",
        gives: { shard: true },
        answers: [
          {
            name: "Continue",
            text: "Même si elle choisit ce qu'elle montre.",
            do: { flags: ["hand"], grip: 10 },
            after: [
              [null, "La petite main lâche la tienne. Quelqu'un monte la passerelle sans se retourner."],
              [null, "Parce que tu lui as dit de ne pas se retourner."],
              ["ilan shock", "Qui ? Algol, qui est-ce qui monte ?"],
              ["algol", "Là, tu as fermé les yeux. Alors moi aussi, je n'ai plus rien."],
            ],
          },
          {
            name: "Arrête",
            text: "L'emprise d'Algol recule.",
            do: { grip: -10 },
            after: [
              ["algol", "C'est exactement ce que tu m'as dit la première fois."],
              ["ilan fear", "Quelle première fois ?"],
              [null, "Elle ne répond pas."],
            ],
          },
        ],
      },
      dormitory: {
        name: "Le dortoir",
        chart: [81, 48],
        teaser: "Les pilotes écrivent sur les murs avant de dormir. Au réveil, ils relisent.",
        after: [
          [
            null,
            "Un pacte mange aussi la mémoire. Alors les pilotes écrivent sur les murs, avant de dormir, ce qu'ils ne veulent pas perdre.",
          ],
          [null, "'J'ai un frère.' 'Je n'aime pas le lait.' 'La femme de la photo s'appelle' et la suite est blanche."],
          [null, "Près de l'interrupteur, une écriture que tu connais. La tienne."],
          [null, "'Demande à Algol ce que tu lui as vraiment donné.'"],
        ],
        ask: "Tu ne te souviens pas d'avoir écrit ça.",
        answers: [
          {
            name: "Demander à Algol",
            text: "Puisque c'est écrit.",
            do: { flags: ["asked"], grip: 8 },
            after: [
              ["ilan doubt", "Qu'est-ce que je t'ai donné, le soir où j'ai signé ?"],
              ["algol", "Un oeil. Tu étais là."],
              ["ilan sad", "Seulement l'oeil ?"],
              ["algol", "Tu voles bien, ce soir. Ne gâche pas tout."],
            ],
          },
          {
            name: "Recopier les murs",
            text: "Deux voix dans la marge, d'une main qui tremblait.",
            do: { voices: ["benali", "ruiz"], grip: 5 },
            after: [[null, "Tu ajoutes la date. Tu ajoutes aussi ton nom, au cas où."]],
          },
          {
            name: "Effacer ta phrase",
            text: "L'emprise d'Algol recule.",
            do: { flags: ["wiped"], grip: -14 },
            after: [
              ["algol", "Merci."],
              [null, "C'est la première fois qu'elle dit ce mot."],
            ],
          },
        ],
      },
      broker: {
        name: "Le revendeur",
        chart: [50, 88],
        teaser: "Un ancien Veilleur. Il achète des noms, il en vend. Il n'a gardé que son prix.",
        after: [
          [null, "Il pèse des bouts de papier sur une balance de cuisine. Sur chacun, un nom. Les courts ne sont pas les moins lourds."],
          [null, "'Il y a toujours une étoile qui a faim, et toujours quelqu'un pour payer. Moi, je fais l'intermédiaire.'"],
          ["ilan angry", "Vous vendez des gens."],
          [null, "'Je vends des morts. Ce sont les vivants qui n'aiment pas ça.' Il pousse la balance vers toi."],
        ],
        ask: "Achètes-tu, vends-tu, ou pars-tu ?",
        answers: [
          {
            name: "Acheter deux noms",
            text: "Soixante cendres. Ils viennent du quai, il en est sûr.",
            need: "ashes>=60",
            do: { ashes: -60, voices: ["odru", "ferrer"] },
            after: [[null, "Il les écrit sur ton carnet lui-même, très vite, comme on arrache un pansement."]],
          },
          {
            name: "Vendre un nom",
            text: "Quatre-vingt-dix cendres. Le dernier de ton carnet.",
            need: "voices>=1",
            do: { lose: 1, ashes: 90, flags: ["sold"], grip: 6 },
            after: [
              [null, "'Celui-là, je le connais', dit-il. Puis : 'Non. Je confonds.'"],
              ["algol", "Quatre-vingt-dix. Tu t'es fait avoir."],
            ],
          },
          {
            name: "Demander ce qu'il a de plus cher",
            text: "Par curiosité.",
            do: { flags: ["priced"] },
            after: [
              [null, "'Un prénom en trois lettres. Je ne sais plus lequel. Une étoile l'avait déjà mangé quand on me l'a proposé.'"],
              [null, "'Le vendeur pleurait. Il avait un gilet orange.'"],
            ],
          },
          {
            name: "Partir",
            text: "Sans rien toucher.",
            do: { grip: -6 },
            after: [["suri wry", "J'ai eu envie de lui demander le prix du mien."]],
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
    hours: 7,
    opening: [
      ["dorn doubt", "Un vaisseau tourne autour du bac échoué depuis deux nuits. Il ne répond pas. Il est immatriculé au nom de Vesper."],
      ["ilan shock", "Nova."],
      ["dorn doubt", "Ou ce qu'il en reste. Mira se lève dans quelques heures. C'est l'étoile de ceux qu'on oublie."],
      [
        "suri tired",
        "Quelqu'un a dormi chez moi. Le lit était refait au carré, comme à l'hôpital. Je crois que c'est moi. Je ne m'en souviens pas.",
      ],
      ["algol", "Elle a un trou de la taille d'une personne, ton amie. Tu devrais regarder dedans."],
    ],
    places: {
      school: {
        name: "L'école",
        chart: [19, 75],
        teaser: "La cloche sonne à huit heures. Il n'y a plus de courant depuis deux ans.",
        fight: "school",
        intro: [
          ["suri sad", "La cloche sonne à huit heures. Il n'y a plus de courant depuis deux ans."],
          ["algol", "Quand elle sonne, les autres se pressent. Comme avant. C'est émouvant, si on ne fait pas attention."],
        ],
        after: [
          [null, "Au tableau, la date de la nuit du bac. En dessous, à la craie : 'Demain, sortie à la mer.'"],
          ["ilan sad", "Ils y sont allés un jour trop tôt."],
          [null, "Sur le bureau, le cahier d'appel de Rose Delmas, institutrice. Vingt-trois noms, de sa plus belle écriture."],
        ],
        ask: "Le cahier est déjà en train de pâlir.",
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
              ["ilan sad", "Il n'y aura pas de sortie."],
              ["algol", "Tu vois. Oublier, ça soulage. Dorn n'a pas tout inventé."],
            ],
          },
        ],
      },
      archives: {
        name: "Les archives",
        chart: [81, 75],
        teaser: "Un nom effacé laisse une fiche blanche. Quelqu'un les a rangées par ordre alphabétique.",
        after: [
          [null, "Quand un nom est donné à une étoile, sa fiche devient blanche. Quelqu'un les a rangées, par ordre alphabétique."],
          [null, "À la lettre K, l'une d'elles n'est pas tout à fait vide. 'Awa Kan... 57 ans, couturière. Une fille, infirm...'"],
          ["ilan", "Kanté. Une fille infirmière. C'est la mère de Suri."],
          ["ilan sad", "Elle portait un manteau bleu. Elle m'a demandé si j'étais sûr, pour le second bac. J'ai dit oui."],
          ["algol", "Suri met une assiette de trop tous les soirs. Et c'est toi qui sais pour qui."],
        ],
        ask: "Suri est à la radio. Elle demande si tu as trouvé quelque chose.",
        answers: [
          {
            name: "Lui dire qui était sa mère",
            text: "Et où elle attendait.",
            do: { flags: ["awa", "confessed"], trust: { suri: 2 }, voice: "awa", grip: -14 },
            after: [
              ["ilan tender", "Suri. L'assiette, c'est pour ta mère. Elle s'appelait Awa."],
              ["suri shock", "Awa."],
              ["suri grief", "Awa. Oui. Elle a les mains froides et elle chante faux. Elle était où ? Elle était sur le quai ?"],
              ["ilan grief", "Elle t'attendait. Elle m'a demandé si le second bac venait. Je lui ai dit oui, et je savais que non."],
              ["suri sad", "Tu me l'avais dit, le premier soir. Je n'avais pas compris que c'était à moi que tu le disais.", "early"],
              ["suri grief", "Raccroche. Raccroche, s'il te plaît."],
            ],
          },
          {
            name: "Rien d'intéressant",
            text: "Garder la fiche.",
            do: { flags: ["awaKept", "lied"], grip: 12 },
            after: [
              ["suri grief", "D'accord. Rentre vite, j'ai fait trop à manger."],
              ["algol", "Tu me nourris bien."],
            ],
          },
          {
            name: "Rendre la fiche à Dorn",
            text: "Elle paie bien : soixante cendres.",
            do: { flags: ["awaGone"], trust: { dorn: 2, suri: -1 }, ashes: 60 },
            after: [["dorn sad", "Vous auriez pu vous en servir. Je m'en souviendrai. Moi, au moins."]],
          },
        ],
      },
      josue: {
        name: "La fenêtre de Josué",
        chart: [50, 62],
        when: "josue",
        teaser: "Le seul du quai qui soit encore vivant. Il veut te parler seul à seul.",
        after: [
          ["josue", "Entrez, monsieur Vesper. Je vous ai reconnu dès que la halle s'est allumée."],
          ["josue", "J'étais juste derrière une vieille dame. Vous lui avez dit : 'Le suivant arrive, madame, gardez bien votre place.'"],
          ["ilan ask", "Et vous l'avez cru."],
          ["josue tired", "Jusqu'à quatre heures. Après, j'ai nagé. Je leur ai proposé de venir. Ils ne voulaient pas perdre leur place."],
          ["josue away", "Je suis le seul à me souvenir d'eux. Je crois que c'est parce que j'étais dans l'eau."],
        ],
        ask: "Il n'a pas l'air en colère. Il attend de voir ce que tu vas demander.",
        answers: [
          {
            name: "Dites-le à tout le monde",
            text: "Vous en avez le droit.",
            do: { flags: ["josueFree"], voice: "castan", grip: -8, trust: { nova: 1 } },
            after: [
              ["josue ask", "Non. C'est à vous de le dire. Moi, je veux seulement être là quand vous le ferez."],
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
        chart: [22, 24],
        hours: 2,
        danger: 3,
        teaser: "Il est couché devant le quai. Nova tourne autour depuis deux nuits.",
        fight: "ferry",
        intro: [
          [null, "Le bac est couché sur le flanc, devant le quai. Un vaisseau rouge tourne autour. Il a les yeux de ta soeur."],
          ["ilan shock", "Nova ! C'est moi. Rentre avec moi."],
          ["nova angry", "Tu voles avec Algol. Tu sais qu'elle a mangé sa propre soeur ? Elle te l'a dit, ça ?"],
          ["algol", "Il n'a jamais demandé."],
          ["nova angry", "Alors on va voir ce qu'elle a fait de toi. Défends-toi."],
        ],
        after: [
          ["nova doubt", "Ça va. C'est encore toi. Un peu."],
          ["ilan sad", "Deux ans, Nova. Pourquoi tu n'es jamais rentrée ?"],
          ["nova ask", "Parce que je sais ce qui s'est passé ici, et que toi, tu ne le sais pas. Regarde ce bac."],
          ["nova away", "C'est le tien. Il est revenu. Le pilote, Sofiane, t'avait entendu promettre un second bac. Il t'a cru."],
          ["nova wry", "Il a déposé ses soixante passagers en face, et il a fait demi-tour. Pour que ce soit vrai."],
          ["ilan ask", "Et les autres ? Il les a trouvés ?"],
          ["nova doubt", "Le quai était vide, Ilan. Je ne sais pas encore pourquoi."],
        ],
        ask: "Elle a coupé ses moteurs. Elle attend la phrase que tu ne lui as jamais dite.",
        gives: { voice: "bel", ashes: 30 },
        answers: [
          {
            name: "J'ai menti, cette nuit-là. Je savais",
            text: "Sans rien ajouter.",
            do: { flags: ["confessed", "novaTruth"], trust: { nova: 2 }, grip: -10 },
            after: [
              ["nova tired", "Deux ans pour une phrase."],
              ["ilan doubt", "C'est pour ça que tu n'es pas montée ?"],
              [
                "nova sad",
                "Oui. J'étais à côté de toi. Je voulais rester avec ceux à qui tu mentais. Et entendre si tu finirais par le dire.",
              ],
            ],
          },
          {
            name: "Il fallait qu'ils restent calmes",
            text: "Il y avait des enfants.",
            do: { flags: ["excuse"], ashes: 20 },
            after: [["nova sad", "Ils étaient calmes. C'est ce qu'il y avait de pire."]],
          },
        ],
      },
      hush: {
        name: "Le stade",
        chart: [78, 24],
        teaser: "Il a servi d'hôpital. On y parle encore, tout bas.",
        fight: "hush",
        intro: [
          ["suri ask", "Le stade a servi d'hôpital, avant l'évacuation. Ils sont beaucoup, cette fois."],
          ["suri tired", "Tu ne les auras pas tous. Prends ceux que tu peux, et ne regarde pas les autres tomber. C'est ce que je fais."],
        ],
        after: [
          ["suri tender", "Il y en a un qui m'a dit merci, madame. Comme si je faisais mon service."],
          ["ilan tender", "Tu le faisais."],
          [
            "suri sad",
            "Le soir du bac, j'étais là-haut, à la clinique. J'ai pris une double garde. J'aurais pu être sur le quai, avec... avec quelqu'un.",
          ],
        ],
        gives: { voice: "castan", shard: true, trust: { suri: 1 } },
      },
      playground: {
        name: "L'aire de jeux",
        chart: [19, 48],
        teaser: "Une balançoire bouge. Il n'y a pas de vent.",
        after: [
          [null, "Une balançoire bouge toute seule. Sous le toboggan, un dessin protégé par du plastique."],
          [null, "Trois personnes se tiennent la main : un grand, une petite, et une femme aux cheveux d'un seul côté."],
          ["suri doubt", "La femme, c'est ta soeur. Le grand, c'est toi, on a même dessiné ton gilet. Mais la petite, c'est qui ?"],
          [null, "En bas, il y avait une signature. Trois lettres. Il ne reste qu'une tache blanche."],
          ["suri sad", "Une tache blanche. Comme pour ma photo. Ilan, quelqu'un a donné le nom de cette enfant."],
        ],
        ask: "La petite, sur le dessin, n'a pas de visage. Le papier est usé à cet endroit.",
        answers: [
          {
            name: "Le garder contre toi",
            text: "Tu ne sais pas pourquoi. Tu le fais quand même.",
            do: { flags: ["drawing"], trust: { nova: 1 } },
            after: [
              ["algol", "Tu fais comme la dernière fois. Tu avais mis dix minutes à le reposer."],
              ["ilan fear", "Quelle dernière fois ? Je ne suis jamais venu ici."],
              [null, "Algol ne dit plus rien de la soirée."],
            ],
          },
          {
            name: "Le reposer où il était",
            text: "Quelqu'un reviendra peut-être le chercher.",
            do: { grip: -10 },
            after: [["algol", "Dix minutes. Comme l'autre fois."]],
          },
        ],
      },
      chapel: {
        name: "La chapelle des marins",
        chart: [81, 48],
        teaser: "Quelqu'un y allume des bougies. Une par personne restée sur le quai.",
        fight: "chapel",
        intro: [["suri ask", "Ne fais pas trop de vent. Il a mis longtemps à les allumer."]],
        after: [
          [null, "Quarante et une bougies, une par personne restée sur le quai. Quelqu'un de patient les rallume chaque soir."],
          [null, "Devant l'autel, une bougie neuve, posée à part. Un mot dessous : 'Il me semble qu'il en manque une.'"],
          ["ilan sad", "Cent deux talons à la billetterie, et cent un dans mon souvenir.", "stub"],
          ["suri doubt", "Quarante et un sont restés. Soixante sont montés. Ça fait cent un. Il ne manque personne. Si ?"],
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
              [null, "C'est la première fois que tu entends de la peur dans sa voix."],
            ],
          },
          {
            name: "Emporter la cire",
            text: "Quarante-cinq cendres.",
            do: { ashes: 45, trust: { suri: -1 } },
            after: [["suri away", "Je vais les rallumer. Pars devant."]],
          },
        ],
      },
      islet: {
        name: "L'îlot",
        chart: [50, 88],
        hours: 2,
        danger: 3,
        teaser: "Une bouée y sonne depuis deux ans. Quelque chose la serre.",
        fight: "islet",
        intro: [["dorn ask", "La Main, encore. Celle-ci ne garde pas un ticket. Elle garde un journal de bord."]],
        after: [
          [null, "La Main serrait un journal de bord. Celui du bac, tenu par Sofiane Bel."],
          [null, "'Quatre heures dix. Je reviens à vide, comme promis. Je vois le quai. Je vois les gens, ils me font signe !'"],
          [null, "'Quatre heures douze. Le quai est vide. Il n'y a jamais eu personne. Pourquoi est-ce que je suis là ?'"],
          ["ilan sad", "Il les a vus. Ils étaient encore là. Et deux minutes plus tard, plus rien."],
          ["ilan hard", "Qu'est-ce qui s'est passé à quatre heures onze ?"],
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
    hours: 7,
    opening: [
      [null, "Tu sais maintenant que le bac est revenu, et qu'il a trouvé le quai vide."],
      [null, "Tu sais aussi que Dorn a effacé quarante et un noms cette nuit-là. Il te manque une seule chose : l'heure."],
      ["dorn sad", "Cette nuit, c'est mon étoile qui tombe. Capella. Elle me demande un nom, et je n'en ai plus à lui donner."],
      ["algol", "C'est le problème, avec les additions. Un jour, on n'a plus de monnaie."],
    ],
    /** What the past brings back by itself. The first event whose condition holds happens. */
    events: [
      {
        when: "josue !confessed",
        lines: [
          ["suri tired", "Josué m'a raconté le quai."],
          ["suri angry", "Tout. Même ta voix. Il l'imite bien."],
          ["ilan shock", "Suri."],
          ["suri sad", "Tu as mangé à ma table. À côté de son assiette.", "mother"],
          ["suri tired", "Je vole encore avec toi parce qu'il y a des gens en bas. Pour rien d'autre."],
        ],
        do: { flags: ["exposed", "confessed"], trust: { suri: -3 } },
      },
      {
        when: "awa",
        lines: [
          ["suri sad", "J'ai remis deux assiettes, hier. Cette fois je savais pour qui."],
          ["suri wry", "Ça ne veut pas dire que je te pardonne. Ça veut dire que j'ai mangé."],
        ],
        do: {},
      },
    ],
    places: {
      office: {
        name: "Le bureau de Dorn",
        chart: [19, 75],
        teaser: "Elle t'attend. Elle a sorti deux verres.",
        after: [
          ["dorn wry", "Entrez. J'ai sorti deux verres, je ne sais plus quand."],
          ["dorn tired", "Mon étoile tombe ce soir. Si vous l'abattez, je n'aurai plus de pacte. Il faudra quelqu'un pour tenir le livre."],
          ["ilan doubt", "Pour choisir qui on oublie."],
          ["dorn hard", "Oui. Vous savez mentir à des gens pour leur bien. C'est tout le métier."],
        ],
        ask: "La clé de la tour est posée entre les deux verres.",
        answers: [
          {
            name: "Prendre la clé",
            text: "Quatre-vingts cendres, un éclat, et le livre.",
            do: { flags: ["heir"], trust: { dorn: 2, suri: -1, nova: -1 }, ashes: 80, shard: true },
            after: [["dorn tired", "Vous verrez. Le premier mois, on compte. Ensuite, on ne compte plus."]],
          },
          {
            name: "Refuser",
            text: "Elle n'insistera pas.",
            do: { trust: { nova: 1, suri: 1 } },
            after: [["dorn wry", "Alors dites-moi ce que je leur donne, demain, à votre place. Non ? C'est bien ce que je pensais."]],
          },
          {
            name: "Je veux d'abord les noms",
            text: "Tu as vu le livre.",
            need: "page|accused|dornName",
            do: { flags: ["tip"], hours: 1, trust: { dorn: 1 } },
            after: [["dorn wry", "Sous la tour. L'escalier de service. Je ne vous ai rien dit, et je l'oublierai très bien."]],
          },
        ],
      },
      guard: {
        name: "Le hangar",
        chart: [81, 75],
        teaser: "Les derniers pilotes de Dorn ont l'ordre de te barrer la route.",
        fight: "guard",
        intro: [
          ["suri ask", "Les derniers pilotes de Dorn. Ils ont l'ordre de t'empêcher d'entrer dans la tour."],
          ["algol", "Des gens, cette fois. Enfin, ce qu'il en reste. Ils volent mieux que tes monstres."],
        ],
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
        chart: [50, 62],
        danger: 2,
        teaser: "La chambre où Dorn range ce qu'elle a donné. Elle n'y descend plus.",
        fight: "names",
        intro: [
          ["ilan", "C'est ici qu'elle garde les noms qu'elle a donnés."],
          ["suri sad", "Il fait froid. On dirait une salle d'attente."],
        ],
        after: [
          [null, "Des milliers de fiches blanches. Dorn n'a pas commencé avec le quai. Elle fait ça depuis trente ans."],
          [null, "À part, dans une boîte à chaussures, quarante et une fiches. Celles-là, elle ne les a jamais mélangées aux autres."],
          ["suri doubt", "Elle les a gardées. Pourquoi garder ce qu'on a effacé ?"],
          ["ilan away", "Pour que quelqu'un les trouve."],
        ],
        ask: "Des noms lisibles encore, pour quelques nuits. La boîte ne pèse rien.",
        answers: [
          {
            name: "Emporter la boîte",
            text: "Trois voix de plus pour ton carnet.",
            do: { flags: ["box"], more: 3, trust: { dorn: -1, nova: 1 }, grip: 6 },
            after: [["ilan away", "Je les ai comptés une fois. Je peux recommencer."]],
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
        chart: [22, 24],
        teaser: "Suri est assise au milieu des valises. Elle les compte.",
        after: [
          ["suri shock", "Quarante et une. J'en ai ouvert une. Il y avait un pyjama et une boîte à couture.", "awa|mother"],
          ["suri sad", "Quarante et une. Je n'ose pas les ouvrir.", "!awa !mother"],
          ["suri tender", "Tu peux t'asseoir. Je ne te promets rien.", "confessed"],
          ["suri ask", "Tu te souviens de ma question, le premier soir ?", "!confessed"],
        ],
        ask: "La mer est très calme.",
        answers: [
          {
            name: "Tout lui dire",
            text: "Ton mensonge, et le nom de celui qui l'a dit.",
            need: "!confessed",
            do: { flags: ["confessed", "late"], trust: { suri: 1 }, grip: -15 },
            after: [
              ["ilan grief", "L'homme qui leur a promis un second bac, c'est moi. Je savais qu'il n'y en avait pas."],
              ["suri away", "Je me demandais quand tu le dirais."],
              ["ilan doubt", "Tu savais ?"],
              ["suri tender", "J'avais deviné. Tu aurais pu le dire le premier soir. Bon. Au moins, celle-là, tu ne l'as pas arrangée."],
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
            after: [["suri wry", "Il est toujours tard, avec toi."]],
          },
        ],
      },
      radio: {
        name: "Une fréquence",
        chart: [78, 24],
        when: "nova>=1",
        teaser: "Un grésillement sur une bande que personne n'utilise. Tu connais ce souffle.",
        after: [
          ["nova sad", "C'est moi. J'ai cherché ce qu'est Algol, vraiment. Tu veux savoir ?"],
          ["ilan ask", "Dis."],
          ["nova", "Ce sont deux étoiles, collées l'une à l'autre. La petite a vidé la grande, et c'est elle qui brille maintenant."],
          [
            "nova",
            "Elle ne veut pas ton corps. Elle cherche quelqu'un qui ait fait pareil qu'elle : sacrifié les siens. Pour ne plus être la seule.",
          ],
          ["algol", "Elle a toujours été la plus fine de vous deux."],
        ],
        ask: "Demain, la dernière étoile, ce sera Algol. Que dis-tu à Nova ?",
        gives: { rite: "call" },
        answers: [
          {
            name: "Reste en ligne, demain",
            text: "Tu ne veux pas y aller seul.",
            do: { flags: ["novaAlly"], trust: { nova: 1 } },
            after: [["nova wry", "J'ai jamais raccroché. C'est toi qui avais baissé le son."]],
          },
          {
            name: "Éloigne-toi d'ici",
            text: "Au moins elle.",
            do: { flags: ["novaSafe"], trust: { nova: -1 }, grip: -5 },
            after: [["nova angry", "Tu ne décides plus qui monte dans le bac."]],
          },
        ],
      },
      tapes: {
        name: "La salle des bandes",
        chart: [50, 88],
        teaser: "La tour enregistre toutes les fréquences. Même celles qu'elle préfère oublier.",
        after: [
          [null, "La tour enregistre toutes les radios. Voici la bande du port, la nuit du bac. Quatre heures dix."],
          [null, "'Ici Sofiane Bel, sur le bac. Je reviens les chercher ! Je suis à deux cents mètres, je les vois.'"],
          [null, "Un silence. On entend un stylo. Quatre heures onze."],
          [null, "'Capitainerie ? Il n'y a personne sur ce quai.' Et la voix de Dorn : 'Il n'y a jamais eu personne, Sofiane. Rentrez.'"],
          [null, "Derrière lui, sur la bande, quarante et une voix l'appellent. Il ne les entend déjà plus."],
          ["ilan angry", "Le second bac est venu. Ils allaient être sauvés. Ce que je leur ai dit était vrai."],
          ["algol", "Oui. Tu croyais mentir, et tu disais vrai. Et Dorn les a effacés une minute trop tôt."],
        ],
        ask: "La bande tourne encore. Ils appellent toujours.",
        answers: [
          {
            name: "Écouter jusqu'au silence",
            text: "Onze minutes.",
            do: { flags: ["tape"], voices: ["caron"], trust: { nova: 1 }, grip: 8 },
            after: [
              [null, "Vers la fin, une voix de garçon : 'Il fait demi-tour. Il nous a vus, non ? Il nous a forcément vus.'"],
              ["ilan angry", "Ils étaient vivants quand elle a donné leurs noms. Une minute de plus, et ils montaient à bord."],
            ],
          },
          {
            name: "Emporter la bande chez Dorn",
            text: "Elle doit l'entendre avec toi.",
            do: { flags: ["tape", "shown"], trust: { dorn: 1 } },
            after: [
              [null, "Dorn écoute debout, jusqu'au bout. Elle ne s'assied qu'après."],
              ["dorn sad", "J'ai signé à quatre heures onze. L'étoile tombait. Je ne savais pas qu'il revenait."],
              ["ilan angry", "Vous l'avez entendu, sur la bande."],
              ["dorn sad", "J'avais coupé la radio pour ne pas les entendre, eux. Je vous demande de ne pas me croire."],
            ],
          },
          {
            name: "Effacer la bande",
            text: "Personne n'a besoin d'entendre ça. L'emprise d'Algol recule.",
            do: { flags: ["tapeGone"], grip: -20 },
            after: [["algol", "Le silence te va bien."]],
          },
        ],
      },
      camp: {
        name: "Les soixante",
        chart: [19, 48],
        teaser: "Ceux du bac vivent dans un gymnase, sur l'autre rive. Ils veulent te remercier.",
        after: [
          [null, "'C'est vous, le monsieur du quai ! Vous nous avez sauvé la vie !' On te serre la main. On t'offre du café."],
          [null, "'Une chose bizarre, quand même. Vous aviez dit soixante. On s'est comptés en arrivant, trois fois : cinquante-neuf.'"],
          [null, "'Et puis il y a la petite. Tous les matins, une enfant attend devant le réfectoire. On lui demande son nom.'"],
          [null, "'Tous les matins. Le lendemain, on ne se rappelle plus l'avoir vue. C'est elle qui nous l'a expliqué.'"],
          ["ilan tired", "Une enfant que tout le monde oublie."],
        ],
        ask: "Ils sourient. Ils ne voient pas pourquoi tu t'es assis.",
        answers: [
          {
            name: "Demander à la voir",
            text: "Elle doit être dans la cour.",
            do: { flags: ["child"], grip: 6 },
            after: [
              [null, "Il n'y a plus personne dans la cour. Sur le banc, un mot, au crayon de couleur."],
              [null, "'Je sais qui tu es. Toi non. C'est pas grave, j'ai l'habitude.'"],
            ],
          },
          {
            name: "Accepter leur cadeau",
            text: "Ils ont fait une collecte : soixante cendres.",
            do: { ashes: 60, heal: true },
            after: [[null, "Ils applaudissent. Tu ne sais pas où regarder. Au fond de la salle, une chaise d'enfant est vide."]],
          },
          {
            name: "Leur parler des quarante et un",
            text: "Ils ont le droit de savoir à quoi ressemble leur chance.",
            do: { flags: ["toldSixty", "confessed"], trust: { nova: 1 }, voices: ["benali"], grip: -8 },
            after: [
              [null, "Personne ne parle. Une femme se lève et te tend une liste. 'On a gardé leurs sacs. Il y a des étiquettes dessus.'"],
            ],
          },
        ],
      },
      viaduct: {
        name: "Le viaduc",
        chart: [81, 48],
        hours: 2,
        danger: 3,
        teaser: "Un convoi de noms part cette nuit vers une autre tour. Il roule sans lumière.",
        fight: "viaduct",
        intro: [
          ["nova away", "Un convoi quitte la ville cette nuit. Des noms, pour d'autres tours, d'autres étoiles."],
          ["ilan shock", "D'autres tours ?"],
          ["nova doubt", "Tu croyais que c'était notre histoire à nous ? Il y a une Dorn dans chaque port."],
        ],
        after: [
          [null, "Quarante wagons. Sur chacun, le nom d'un port. Tu en connais trois. Les autres ont été évacués aussi, à ce qu'on dit."],
          ["nova hard", "On ne perd pas des villes. On les dépense."],
        ],
        ask: "Le convoi est arrêté au-dessus du vide.",
        gives: { ashes: 30 },
        answers: [
          {
            name: "Ouvrir les wagons",
            text: "Les noms rentreront chez eux, s'ils retrouvent le chemin.",
            do: { flags: ["convoy"], more: 1, trust: { nova: 1, dorn: -1 } },
            after: [
              [null, "Des milliers de feuilles s'envolent. Le lendemain, dans quarante ports, des gens mettront une assiette de plus."],
            ],
          },
          {
            name: "Le laisser passer",
            text: "Au bout du viaduc, il y a une ville entière qui dort. Quatre-vingts cendres.",
            do: { flags: ["passed"], ashes: 80, trust: { dorn: 1 }, grip: 8 },
            after: [["dorn hard", "Vous apprenez vite. J'aurais préféré que non."]],
          },
        ],
      },
    },
  },

  {
    star: "algol",
    name: "Algol",
    title: "Celle qui regarde",
    aim: "Arrêter la dernière étoile : Algol, celle qui te porte.",
    hours: 5,
    opening: [
      [null, "Ce soir, aucune étoile n'est tombée. Le ciel est noir d'un bord à l'autre."],
      ["algol", "Tu as remarqué ? Il ne reste que moi."],
      ["ilan shock", "C'est toi, la cinquième."],
      ["algol", "Dorn l'a toujours su. Elle attendait que tu aies fini les autres. Je tombe aussi, Ilan. Comme tout le monde."],
      ["ilan angry", "Et tu m'as laissé voler avec toi pendant quatre nuits."],
      ["algol", "Tu voles bien. Et tu as encore quelque chose à me demander, je crois. Va voir chez toi, avant de m'appeler."],
    ],
    places: {
      house: {
        name: "La maison Vesper",
        chart: [22, 76],
        teaser: "La maison où tu as grandi avec Nova. La lumière du couloir est allumée.",
        fight: "house",
        intro: [
          ["ilan sad", "Notre père laissait cette lumière toute la nuit. Pour qu'on sache qu'il y avait quelqu'un."],
          ["algol", "Il n'y a plus personne. Et pourtant, elle est allumée."],
        ],
        after: [
          [null, "Sur le mur du couloir, l'écriture de Nova. Elle est revenue ici, après le bac."],
          [null, "'Je ne suis pas restée sur le quai pour mourir. Je suis restée parce que tu mentais.'"],
          [
            null,
            "Et plus bas, plus petit : 'Je leur ai dit la vérité. Ils l'ont mieux prise que toi. Ils ont dit que tu avais l'air épuisé.'",
          ],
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
          { name: "Éteindre", text: "L'emprise d'Algol recule.", do: { grip: -25 }, after: [["ilan sad", "Il n'y a plus personne ici."]] },
        ],
      },
      water: {
        name: "L'eau",
        chart: [78, 76],
        danger: 3,
        teaser: "À cet endroit, la mer est plate. Ils sont en dessous.",
        fight: "water",
        intro: [
          ["suri fear", "C'est ici qu'ils sont. En dessous. Ceux que tu cherches depuis la première nuit."],
          ["suri sad", "Descends tout doucement. On n'entre pas chez les gens en courant."],
        ],
        after: [
          [null, "Quarante et une silhouettes, debout au fond, bien rangées. Elles attendent encore. Elles t'ont reconnu."],
          [null, "'On vous a entendu, monsieur. On vous a cru. C'était gentil.'"],
          ["ilan tender", "Ce n'était pas gentil. Je croyais vous mentir."],
          [null, "'On sait. On l'avait compris. Vous aviez l'air tellement fatigué.'"],
        ],
        gives: { more: 2, ashes: 40, shard: true },
      },
      microphone: {
        name: "Le micro du port",
        chart: [50, 27],
        teaser: "Il fonctionne encore. Toute la côte peut l'entendre.",
        after: [
          [null, "Un voyant rouge. Neuf mille personnes dorment à portée de voix, de l'autre côté de l'eau."],
          [null, "Aucune ne sait que quarante et une autres ont existé. Tu es le seul à pouvoir le leur dire."],
          ["algol", "Tu ne vas quand même pas faire ça maintenant."],
        ],
        ask: "Le micro est ouvert.",
        answers: [
          {
            name: "Dire ce que tu as fait",
            text: "Ton nom, le quai, le mensonge, les quarante et un.",
            do: { flags: ["public", "confessed"], trust: { suri: 1, nova: 1 }, grip: -30 },
            after: [
              [
                "ilan",
                "Ici Ilan Vesper. Je chargeais le bac de Port-Sel. Quarante et une personnes sont restées, et on vous les a fait oublier.",
              ],
              ["ilan grief", "Je leur ai dit qu'un second bac venait. Je pensais que c'était faux. Je l'ai dit pour qu'ils se taisent."],
              ["ilan sad", "Il est venu, ce bac. Trop tard d'une minute. Vous avez le droit de le savoir.", "tape"],
              [null, "Personne ne répond. Puis, sur la côte, une fenêtre s'allume. Puis dix."],
            ],
          },
          {
            name: "Appeler les Veilleurs en renfort",
            text: "Quatre-vingts cendres, et des vies.",
            do: { ashes: 80, heal: true, trust: { dorn: 1 } },
            after: [["dorn ask", "Ils arrivent. Pour de vrai, cette fois."]],
          },
          {
            name: "Reposer le micro",
            text: "Les laisser dormir.",
            do: { grip: 15, flags: ["silent"] },
            after: [["algol", "Voilà. Ne réveille personne. C'est ce que tu fais de mieux."]],
          },
        ],
      },
      bedroom: {
        name: "La porte du fond",
        chart: [22, 50],
        when: "stub|seat|hand|asked|priced|drawing|candle|child|signal",
        teaser: "Dans le couloir de ta maison, le papier peint fait une bosse. De la taille d'une porte.",
        after: [
          [null, "Derrière le papier peint, une porte. Derrière la porte, une chambre d'enfant. Le lit est fait."],
          [null, "Sur le chambranle, des traits au crayon, un par anniversaire. Le dernier dit : sept ans."],
          ["ilan away", "On n'a jamais eu d'enfant dans cette maison."],
          ["algol", "Le soir où tu as signé, je t'ai demandé un oeil. Tu as répondu : prends plutôt ce qui pèse le plus."],
          ["algol", "Et tu m'as tendu un prénom. Trois lettres. Le meilleur que j'aie jamais goûté."],
          ["ilan tired", "Le siège dans la voiture. Le talon en trop. La petite main."],
          ["algol", "Tu ne pouvais pas voler en y pensant. Je t'ai rendu service, et tu as oublié. C'est comme ça que ça marche."],
        ],
        ask: "Sur l'oreiller, il y a encore un creux.",
        answers: [
          {
            name: "Rends-le-moi",
            text: "Elle prendra autre chose à la place.",
            do: { flags: ["lou"], grip: 25, trust: { nova: 1 } },
            after: [
              ["algol", "Lou."],
              [null, "Ça revient d'un seul coup, comme on tombe. Son rire. Ses dents. Sa main qui lâche la tienne."],
              ["ilan shock", "Lou. Ma fille s'appelle Lou."],
              ["ilan tender", "Elle est montée. Avec le soixantième billet. Elle est vivante, de l'autre côté."],
              ["algol", "Oui. On l'oublie d'un jour à l'autre, et j'ai mangé aussi les deux années d'avant. C'est ce que tu as signé."],
            ],
          },
          {
            name: "Qu'est-ce que je lui avais dit ?",
            text: "Avant de lui lâcher la main.",
            do: { flags: ["promise"], grip: 10 },
            after: [
              ["ilan grief", "Il y avait quelqu'un. Un enfant. Qu'est-ce que je lui ai dit, avant de lui lâcher la main ?"],
              ["algol", "'Monte. Ne te retourne pas. Je prends le suivant.'"],
              [null, "Le même mensonge que pour les autres. Tu restes longtemps debout, une main à hauteur du dernier trait."],
            ],
          },
          {
            name: "Recoller le papier peint",
            text: "L'emprise d'Algol recule beaucoup.",
            do: { flags: ["sealed"], grip: -35 },
            after: [["algol", "Voilà. On était bien, tous les deux."]],
          },
        ],
      },
      roof: {
        name: "Le toit de la clinique",
        chart: [78, 50],
        teaser: "Suri t'attend là-haut. Elle n'a pas mis sa combinaison de vol.",
        fight: "roof",
        intro: [["suri tired", "Il en vient encore. Après, il faudra que je te dise quelque chose."]],
        after: [
          ["suri tired", "Moi aussi, j'ai un pacte. Avec Véga. Ce soir, elle me demande un deuxième nom."],
          ["ilan doubt", "Et le premier, c'était qui ?"],
          ["suri sad", "Ma mère. J'ai payé avec ma mère sans le savoir : elle avait déjà disparu, Véga n'a pris que le trou.", "awa"],
          ["suri sad", "Je ne sais plus. C'est le principe.", "!awa"],
          ["suri away", "Je peux lui rendre ses ailes. Je ne volerai plus. Je n'aurai plus qu'une vie, comme tout le monde."],
        ],
        ask: "Elle ne demande pas ton avis. Elle attend quand même que tu le donnes.",
        gives: { ashes: 25 },
        answers: [
          {
            name: "Rends-les",
            text: "Tu voleras seul demain.",
            do: { flags: ["freed"], trust: { suri: 2 } },
            after: [
              ["suri grief", "Merci. J'avais peur que tu dises autre chose."],
              [null, "Au-dessus de vous, une étoile bleue s'éteint sans faire d'histoires."],
            ],
          },
          {
            name: "J'ai besoin de toi demain",
            text: "C'est vrai aussi. Toutes tes vies reviennent.",
            do: { flags: ["leaned"], trust: { suri: -1 }, heal: true, ashes: 40 },
            after: [["suri wry", "Je sais. C'est toujours vrai, ce que tu dis. C'est ça qui est fatigant."]],
          },
        ],
      },
      abyss: {
        name: "La fosse",
        chart: [50, 90],
        hours: 2,
        danger: 3,
        teaser: "Sous le quai, le fond descend d'un coup. La dernière Main s'y cache.",
        fight: "abyss",
        intro: [["nova ask", "J'ai laissé quelqu'un là-dessous. Enfin, je crois. J'ai laissé quelque chose."]],
        after: [
          [null, "Dans la Main, un billet de bac plié en huit. Numéro soixante, au nom de Nova Vesper."],
          ["nova sad", "Mon billet. Je l'avais donné. J'ai donné ma place à quelqu'un, et je ne sais plus à qui."],
          ["ilan sad", "Tu étais restée pour les autres. Tu me l'as dit."],
          [
            "nova tired",
            "Aussi, oui. Mais quelqu'un est monté à ma place. C'est ça qui me réveille : ne pas savoir pour qui je suis restée.",
          ],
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
    hours: 5,
    opening: [
      [null, "Il fait jour."],
      [null, "Des volets qu'on ouvre, des mouettes, une odeur de pain. Port-Sel est plein de monde."],
      ["suri smile", "Tu as dormi tard ! Viens, ma mère a fait à manger."],
      ["nova smile", "Tu parlais, cette nuit. Tu comptais des gens."],
      ["ilan", "J'ai fait un cauchemar. Il n'y avait qu'un seul bac."],
      ["nova smile", "Un seul ? Regarde par la fenêtre, idiot. Il y en a deux."],
    ],
    places: {
      table: {
        name: "À table",
        chart: [50, 86],
        first: true,
        teaser: "Awa Kanté a mis la nappe. Tout le monde est là.",
        after: [
          ["awa smile", "Asseyez-vous, monsieur Vesper. Je le disais à tout le monde, sur le quai : ce monsieur ne ment pas."],
          ["suri smile", "Elle te trouve très bien élevé."],
          ["awa smile", "Le suivant est arrivé dix minutes après. On était tous à la maison avant l'aube."],
          [null, "Tout ce que tu voulais. Une nappe, de la soupe, des gens qui rient. Sept assiettes."],
          [null, "Vous êtes six. Personne ne regarde la septième."],
        ],
        ask: "La soupe est chaude. Elle ne refroidit pas.",
        answers: [
          {
            name: "Demander pour qui est la septième",
            text: "Doucement. Ils ont l'air si heureux.",
            do: { flags: ["plate"] },
            after: [
              ["awa smile", "Pour personne. C'est une habitude."],
              [null, "Tout le monde sourit en même temps, et s'arrête en même temps."],
            ],
          },
          {
            name: "Manger",
            text: "Toutes tes vies reviennent.",
            do: { flags: ["ate"], heal: true, grip: -15 },
            after: [[null, "C'est la meilleure soupe que tu aies mangée. Tu ne lui trouves aucun goût."]],
          },
        ],
      },
      noon: {
        name: "Le quai, à midi",
        chart: [20, 70],
        teaser: "Sofiane Bel vend des billets pour l'autre rive. Il y a de la place pour tous.",
        after: [
          [null, "Ils sont tous là. Paul Arnoux, Rose Delmas, les jumeaux Marchal. Ils te serrent la main l'un après l'autre."],
          ["ilan ask", "Vous allez bien ? Tous ?"],
          [null, "'Grâce à vous, monsieur.' Ils le disent ensemble, sur le même ton."],
          [null, "Georges Pinel, du phare, tient le registre. 'Cent un, monsieur Vesper. Le compte est bon. Le compte est bon.'"],
        ],
        ask: "Le compte est bon. Il l'a dit deux fois.",
        answers: [
          {
            name: "Recompter",
            text: "Tu l'as déjà fait. Tu avais trouvé autre chose.",
            do: { flags: ["count"] },
            after: [
              ["ilan shock", "Il devrait y en avoir cent deux."],
              [null, "Ils se tournent tous vers toi. Aucun ne cligne des yeux."],
            ],
          },
          {
            name: "Prendre un billet",
            text: "Aller simple. Soixante cendres au fond de ta poche.",
            do: { ashes: 60, grip: 5 },
            after: [[null, "Le bac fait le tour de la rade et revient au même quai. 'Terminus', dit Sofiane. 'Tout le monde monte.'"]],
          },
        ],
      },
      beach: {
        name: "La plage",
        chart: [80, 70],
        teaser: "Midi. Personne n'a d'ombre. Sauf toi.",
        fight: "beach",
        intro: [
          [null, "Il est midi. Sur le sable, les gens n'ont pas d'ombre. Toi, si."],
          [null, "Tu fais un pas. Elle reste où elle est."],
        ],
        after: [
          ["ilan doubt", "Elle volait comme moi. Geste pour geste."],
          [null, "À la place de l'ombre, une phrase tracée au doigt dans le sable : 'Rien de tout ça n'existe. Tu es dans son oeil.'"],
          ["ilan fear", "L'oeil d'Algol. Elle ne m'a pas laissé gagner. Elle m'a endormi."],
        ],
        gives: { shard: true, ashes: 40 },
      },
      checkup: {
        name: "La clinique, ouverte",
        chart: [20, 43],
        teaser: "Suri a repris son service. Elle tient à examiner ton oeil.",
        after: [
          ["suri smile", "Ton oeil va très bien. Les deux, d'ailleurs. Tu vois ? Il n'y a jamais rien eu."],
          ["ilan doubt", "Et Algol ?"],
          ["suri", "Qui ça ?"],
          [null, "Tu tends l'oreille. Personne ne répond dans ta tête. C'est la première fois depuis que tu as signé."],
          [null, "Tu avais oublié ce que ça fait."],
        ],
        ask: "Le silence est très confortable.",
        answers: [
          {
            name: "L'appeler quand même",
            text: "Tu n'en reviens pas de le faire.",
            do: { flags: ["called"], grip: 12 },
            after: [
              ["ilan", "Algol. Je sais que c'est toi. Où on est ?"],
              [
                "algol",
                "Pas si fort. Je tiens la paupière fermée, et c'est lourd. Tu es dans mon oeil. C'est ce que je sais faire de mieux.",
              ],
              ["ilan doubt", "Pourquoi ?"],
              ["algol", "Tu étais tellement fatigué. J'ai pensé que ça te ferait plaisir."],
            ],
          },
          {
            name: "Profiter du silence",
            text: "L'emprise tombe presque à rien.",
            do: { flags: ["quiet"], grip: -60 },
            after: [
              ["suri", "Repose-toi. Tu l'as bien mérité."],
              [null, "Dans la salle d'attente, le même homme tourne la même page."],
            ],
          },
        ],
      },
      outing: {
        name: "La sortie à la mer",
        chart: [80, 43],
        teaser: "Rose Delmas emmène sa classe à la plage. Ils sont vingt-trois. Une vingt-quatrième suit, un peu en retrait.",
        fight: "outing",
        intro: [
          [null, "Rose Delmas emmène sa classe à la mer. Ils sont vingt-trois. Une vingt-quatrième suit, un peu en retrait."],
          ["child smile", "Attention. Quand la maîtresse se retourne, tout s'arrête. Toi aussi, sinon elle te voit."],
        ],
        after: [
          ["child ask", "Tu me vois, toi ?"],
          ["ilan tender", "Bien sûr que je te vois."],
          ["child", "Les autres me voient seulement le matin. Le soir, ils ont oublié."],
          [null, "Elle a un gilet orange beaucoup trop grand. C'est le tien."],
          ["ilan doubt", "Qu'est-ce que tu fais ici ? C'est un rêve, ici."],
          ["child tired", "Mon nom est dans le ventre de l'étoile. Alors, la nuit, moi aussi."],
        ],
        ask: "Elle est la seule, dans cette ville, à avoir une ombre.",
        answers: [
          {
            name: "Comment tu t'appelles ?",
            text: "Tu as envie de le savoir plus que tout.",
            do: { flags: ["met"] },
            after: [
              ["child away", "Tu le sais. Enfin, tu le savais."],
              ["ilan shock", "Lou.", "lou"],
              ["child away", "Ah. Ça fait drôle. Personne ne l'avait dit depuis le bac.", "lou"],
              ["child sad", "C'est pas grave. Cherche. J'écris tout en attendant.", "!lou"],
            ],
          },
          {
            name: "Tu attends quelqu'un ?",
            text: "Elle a l'air d'attendre.",
            do: { flags: ["met", "waiting"] },
            after: [
              ["child away", "Le suivant. On m'a dit qu'il arrivait."],
              [null, "Elle le dit sans reproche. C'est ce qu'il y a de plus dur à entendre."],
            ],
          },
        ],
      },
      edge: {
        name: "La sortie de la ville",
        chart: [50, 58],
        hours: 2,
        danger: 3,
        teaser: "La route monte, tourne, et revient au port. Si on insiste, elle s'arrête.",
        fight: "edge",
        intro: [
          [null, "La route sort de la ville, monte, tourne, et revient au port. Tu insistes."],
          [null, "Après le dernier virage, les immeubles n'ont plus de fenêtres. Puis plus de murs. Seulement des traits."],
        ],
        after: [
          [null, "Au bout de la route, le dessin s'arrête. Dessous, on voit le papier."],
          [null, "Quelqu'un a écrit dans la marge, tout petit, au crayon de couleur : 'Ici, il a compris.'"],
          ["ilan shock", "Qui écrit ça ? Qui raconte tout ça ?"],
          [null, "Bonne question."],
        ],
        gives: { flags: ["margin"], ashes: 70, shard: true },
      },
      chair: {
        name: "La septième chaise",
        chart: [50, 30],
        when: "plate|ate|met|count",
        teaser: "La table est toujours mise. La soupe est toujours chaude. Personne ne t'oblige à repartir.",
        after: [
          ["awa smile", "Vous n'allez pas repartir déjà ? Il reste de tout."],
          ["nova tender", "Reste. Pour une fois, reste."],
          [null, "Ils savent, eux aussi. Ils savent que ce n'est pas vrai, et ils s'en moquent."],
          ["algol", "Tu peux. Je tiendrai la paupière aussi longtemps que tu voudras. Dehors, il fera nuit, et tu ne le sauras pas."],
        ],
        ask: "Si tu t'assieds, l'histoire s'arrête ici.",
        answers: [
          {
            name: "Rester debout",
            text: "Quelqu'un attend, de l'autre côté. Toutes tes vies reviennent.",
            do: { flags: ["stood"], heal: true, grip: -10 },
            after: [
              ["awa tender", "Alors emportez au moins du pain, monsieur."],
              [null, "Elle l'enveloppe dans un torchon. Dehors, il ne restera rien du pain. Tu gardes le geste."],
            ],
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
      [null, "Vingt-trois heures quarante. Il pleut un peu. C'est le quai, il y a deux ans."],
      ["ilan doubt", "On est où ?"],
      ["algol", "Dans ce que j'ai vu cette nuit-là. On sort par là où on est entré : c'est la seule porte que j'aie."],
      [null, "Cent deux personnes attendent. Un bac, soixante places. Au bord de l'eau, un homme en gilet orange compte des gens."],
      ["ilan away", "C'est moi."],
      ["algol", "Oui. Regarde comme il est seul. Personne n'était là pour le lui dire. Maintenant, si."],
    ],
    places: {
      queue: {
        name: "La file d'attente",
        chart: [50, 84],
        first: true,
        teaser: "Ils sont encore vivants. Ils attendent leur tour, bien rangés.",
        fight: "queue",
        intro: [
          [null, "Ils sont vivants. Ils attendent leur tour, bien rangés, avec leurs valises."],
          ["suri shock", "Ma mère est là. Je la vois. Ilan, je la vois."],
          ["algol", "Les rancunes arrivent aussi. Elles étaient déjà sur le quai, cette nuit-là. Personne ne les avait vues."],
        ],
        after: [
          [null, "Une dame te touche la manche. Un manteau bleu, une boîte à couture sous le bras."],
          ["awa", "Pardon, monsieur. Vous êtes sûr qu'il y en a un autre, après celui-là ?"],
          [null, "La même dame. La même question. Tu connais la suite."],
        ],
        ask: "Cette fois, que réponds-tu ?",
        answers: [
          {
            name: "Oui, madame. Il arrive",
            text: "C'est vrai, cette fois. Tu le sais, maintenant.",
            do: { flags: ["again"] },
            after: [["awa smile", "Alors j'attends. Ma fille va être contente, elle s'inquiète pour un rien."]],
          },
          {
            name: "Je ne sais pas",
            text: "C'est ce que tu aurais dû répondre.",
            do: { flags: ["confessed", "honest"], trust: { suri: 1 }, grip: -20 },
            after: [
              ["awa tired", "Ah."],
              ["awa smile", "Merci. On va attendre quand même, mais on va s'asseoir."],
            ],
          },
          {
            name: "Votre fille s'appelle Suri. Elle est là",
            text: "Lui montrer la vitre du cockpit.",
            need: "awa",
            do: { flags: ["reunited"], trust: { suri: 2 }, grip: -10 },
            after: [
              ["awa grief", "Mon Dieu, comme elle a l'air fatiguée. Elle mange, au moins ?"],
              ["suri grief", "Oui, maman. Je mange."],
            ],
          },
        ],
      },
      gangway: {
        name: "La passerelle",
        chart: [21, 58],
        teaser: "Cinquante-neuf personnes à bord. Il reste une place, et elle est à Nova.",
        after: [
          [null, "Cinquante-neuf personnes à bord. Il reste une place, et le billet est à Nova."],
          [null, "Nova sort son billet, le regarde, et le met dans la main d'une enfant de sept ans."],
          ["nova tender", "Tiens, puce. Moi, j'ai le mal de mer."],
          [null, "L'homme en gilet orange s'accroupit. Il lui met son gilet, et remonte la fermeture éclair jusqu'au menton."],
          [null, "'Monte. Ne te retourne pas. Je prends le suivant.'"],
        ],
        ask: "C'est ta fille. Tu es à trois mètres. Tu pourrais la toucher.",
        answers: [
          {
            name: "Dire son prénom",
            text: "Tu l'as payé assez cher.",
            need: "lou",
            do: { flags: ["named"], trust: { nova: 1 }, grip: -15 },
            after: [
              ["ilan shock", "Lou."],
              [null, "Elle se retourne. Dans ton souvenir, elle ne s'était pas retournée."],
              ["lou ask", "Tu vas mettre longtemps ?"],
              ["ilan grief", "Oui. Mais j'arrive."],
            ],
          },
          {
            name: "Marcher à côté d'elle",
            text: "Jusqu'à la dernière planche.",
            do: { flags: ["lou"], grip: 15 },
            after: [
              [null, "Elle compte ses pas à voix basse. Au soixantième, elle dit : 'Lou Vesper, présente', et elle saute à bord."],
              ["ilan shock", "Lou."],
              ["algol", "Bon. Tu l'as retrouvé tout seul. Je suis presque vexée."],
            ],
          },
          {
            name: "Détourner les yeux",
            text: "Comme la première fois.",
            do: { flags: ["averted"], grip: 5 },
            after: [["algol", "Je n'ai jamais compris pourquoi tu me demandais de regarder à ta place."]],
          },
        ],
      },
      second: {
        name: "Quatre heures dix",
        chart: [79, 58],
        teaser: "Un moteur, au large. Tu connais ce bruit. Tu l'as attendu toute ta vie.",
        fight: "second",
        intro: [
          [null, "Quatre heures. Un moteur, au large. Tu connais ce bruit : tu l'attends depuis deux ans."],
          [null, "Samuel Petit, douze ans, baisse ses jumelles. 'Il arrive ! Monsieur, il arrive ! Vous aviez raison !'"],
        ],
        after: [
          [null, "Le bac est à deux cents mètres. Quarante et une personnes font de grands gestes. Certaines pleurent de joie."],
          [null, "Quatre heures onze. Dans la tour, quelqu'un pose un stylo. Le pilote cligne des yeux. Pour lui, le quai est vide."],
          ["ilan grief", "Il s'en va. Ils crient, et il ne les entend pas."],
        ],
        ask: "Il commence à tourner. Dans deux minutes, il sera trop loin.",
        answers: [
          {
            name: "Allumer tes phares",
            text: "Trois coups brefs, une pause.",
            need: "signal|light|candle",
            do: { flags: ["seen"], trust: { nova: 1 }, voices: ["bel"] },
            after: [
              [null, "Le pilote ne voit personne. Mais il voit une lumière qui compte."],
              [null, "Il coupe le moteur. Il attend. C'est tout ce qu'il peut faire, et c'est énorme."],
            ],
          },
          {
            name: "Monter à bord du bac",
            text: "Pour voir ce qu'il a vu.",
            do: { flags: ["aboard"], voices: ["bel"], grip: 5 },
            after: [
              [null, "De là, le quai est vraiment vide. Quarante et une valises. Pas une âme."],
              [null, "Sofiane Bel pleure sans savoir pourquoi. Il pleurera tous les matins pendant deux ans."],
            ],
          },
          {
            name: "Le laisser partir",
            text: "Il ne t'entendra pas. Quarante cendres d'écume.",
            do: { ashes: 40, grip: 8 },
            after: [[null, "'Il nous a vus, non ?' demande Samuel. 'Il nous a forcément vus.'"]],
          },
        ],
      },
      ledger: {
        name: "La tour, quatre heures onze",
        chart: [50, 32],
        teaser: "Une femme seule, un livre, un stylo. Une étoile au-dessus de neuf mille personnes.",
        fight: "ledger",
        intro: [
          [null, "La tour, quatre heures dix. Une femme seule, un livre, un stylo. Au-dessus de la mer, une étoile qui tombe."],
          ["dorn doubt", "Je ne sais pas qui vous êtes. Ne me jugez pas pendant que j'écris. Après, tant que vous voudrez."],
        ],
        after: [
          ["ilan shock", "Ils sont vivants. Un bac arrive. Il est à deux cents mètres."],
          [
            "dorn hard",
            "Et l'étoile tombe dans une minute sur neuf mille personnes. Il me faut quarante et un noms. Ou un seul, qui pèse autant.",
          ],
          [null, "Sa main tremble. Elle a déjà écrit la première lettre."],
        ],
        ask: "Tu sais comment ça finit. Elle, pas encore.",
        answers: [
          {
            name: "Lui proposer le tien",
            text: "Vesper. Ça devrait suffire.",
            do: { flags: ["offered"], trust: { dorn: 2 }, grip: 10 },
            after: [
              ["dorn wry", "Vous ne pouvez pas le donner ici. C'est déjà fait. Mais gardez l'idée."],
              ["algol", "Non. Ne garde pas l'idée."],
            ],
          },
          {
            name: "Lui prendre le stylo",
            text: "Pour voir ce que fait une nuit sans prix.",
            do: { flags: ["pen"], trust: { nova: 1, dorn: -1 } },
            after: [
              [null, "Le stylo est très léger. L'étoile, elle, continue de descendre."],
              ["dorn grief", "Et maintenant ? Allez-y. Je vous écoute. J'aurais tellement voulu que quelqu'un sache."],
            ],
          },
          {
            name: "Rester à côté d'elle",
            text: "Elle était seule, elle aussi.",
            do: { flags: ["witness"], trust: { dorn: 1 }, heal: true },
            after: [
              ["dorn tender", "Lisez-les avec moi, alors. Qu'on soit deux à les avoir lus."],
              [null, "Quarante et un noms. Vous mettez toute la minute."],
            ],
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
