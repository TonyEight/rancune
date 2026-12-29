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
    hours: 7,
    opening: [
      [
        "dorn hard",
        "Vous voilà Veilleur. Si une seule étoile touche la rade, la vague emporte aussi l'autre rive. Neuf mille personnes y dorment.",
      ],
      ["dorn", "Suri Kanté volera à votre gauche. Une infirmière de la ville. Écoutez-la, elle est meilleure que vous."],
      ["dorn", "Ce qui bouge dans les rues, ce sont des rancunes. Voilà ce qui reste des gens que tout le monde a oubliés. Abattez-les."],
      ["algol", "Cinq étoiles, une par nuit. Bételgeuse ce soir. Puis Antarès, Mira et Capella."],
      ["ilan doubt", "Ça fait quatre."],
      ["algol", "Tu comptes bien. D'ici là, chaque endroit te prendra une heure. Commence par le quai."],
    ],
    recap:
      "Cinq étoiles, une par nuit : si l'une d'elles touche la rade, la vague emporte aussi les neuf mille personnes d'en face. D'ici là, chaque endroit visité prend une heure, et ce qui bouge encore est une rancune, qu'il faut abattre avec Suri Kanté, une pilote de la ville.",
    places: {
      quay: {
        name: "L'embarcadère",
        chart: [50, 88],
        first: true,
        main: true,
        teaser: "Le quai où tu chargeais le bac. Personne n'y est revenu depuis.",
        fight: "quay",
        intro: [
          [null, "Un vaisseau bleu se range à ta gauche. Derrière la vitre, une femme te salue de deux doigts."],
          ["suri", "Suri. C'est toi, le nouveau ? Reste près de moi, ça sort de l'eau."],
          ["ilan", "Ilan. On dégage le quai, ensuite on cherche."],
          ["suri ask", "On cherche quoi ? Il n'y a plus rien, ici. Tout le monde est parti à temps."],
        ],
        after: [
          [null, "Derrière un hangar, il y a des valises. Fermées, bien alignées, face à la mer."],
          ["suri doubt", "Quarante et une. Avec des étiquettes, mais rien d'écrit dessus."],
          ["suri", "On nous a dit que la ville s'était vidée sans perdre personne. Alors c'est à qui ?"],
          ["ilan away", "À des gens qui attendaient."],
          ["suri ask", "Qui attendaient quoi ? Tu étais secouriste, ici. Tu dois bien le savoir."],
          [null, "Elle ne sait pas que c'était toi, l'homme au gilet orange."],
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
              ["suri", "Alors ils existent, et quelqu'un sait. On va les chercher, tes gens."],
            ],
          },
          {
            name: "Je ne sais pas",
            text: "Elle ne te demandera rien de plus. Pour l'instant.",
            do: { flags: ["lied"], grip: 12, rite: "witness" },
            after: [
              ["suri doubt", "Tu as mis du temps à répondre."],
              ["algol", "Elle l'a remarqué. Moi, je vois mieux quand tu te tais. Tiens, je te montre."],
            ],
          },
          {
            name: "C'est moi qui le leur ai dit",
            text: "Et tu savais qu'il n'y avait pas d'autre bac.",
            do: { flags: ["confessed"], trust: { suri: -1 }, grip: -10 },
            after: [
              ["suri shock", "C'est toi qui leur as dit d'attendre ?"],
              ["ilan sad", "Il ne restait pas une place. J'ai dit que le suivant arrivait, et ils se sont assis."],
              ["suri hard", "Et tu savais que c'était faux."],
              ["ilan", "Oui."],
              ["suri tired", "On va chercher ce qu'ils sont devenus. Mais ne me parle de rien d'autre, ce soir."],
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
          ["suri", "Je faisais mes courses ici. Méfie-toi des lanternes : tant que l'une brille, elle protège les autres."],
          ["algol", "Attends qu'elle s'éteigne. Frappe à ce moment-là."],
        ],
        after: [
          ["suri doubt", "Le carnet du boulanger. 'Awa K., deux pains, paiera demain.' C'est drôle, ça me serre la gorge."],
          ["ilan ask", "Tu la connais ?"],
          ["suri", "Non. Des noms en K, il y en a plein l'annuaire."],
          [null, "Au fond, un groupe électrogène tourne encore."],
          ["suri", "On rallume la halle, ou on remplit ton réservoir. Pas les deux."],
        ],
        ask: "Il n'y a de courant que pour l'un des deux.",
        gives: { rite: "swarm" },
        answers: [
          {
            name: "Rallumer la halle",
            text: "La lumière se verra de toute la ville. Si quelqu'un y vit encore, il saura.",
            do: { flags: ["josue"], trust: { suri: 1 } },
            after: [
              [null, "Dix minutes plus tard, en face de la halle, des volets s'ouvrent."],
              ["suri shock", "Il y a un homme, là-haut ! Il s'appelle Josué. Il dit qu'il était sur le quai et qu'il a nagé."],
              ["ilan fear", "Un survivant."],
              ["suri doubt", "Il te fixe depuis tout à l'heure. Vous vous connaissez ?"],
              ["ilan away", "Il faisait nuit."],
            ],
          },
          {
            name: "Prendre le courant",
            text: "Quarante cendres pour tes rites.",
            do: { ashes: 40 },
            after: [
              [null, "La halle s'éteint. En face, un rideau retombe."],
              ["suri doubt", "Tu as vu ça ? Non. Rien. Je suis fatiguée."],
            ],
          },
        ],
      },
      clinic: {
        name: "La clinique",
        chart: [81, 75],
        teaser: "Suri y travaillait. Elle n'en parle pas.",
        fight: "clinic",
        intro: [
          ["suri", "Je travaillais là. Regarde en haut : des gens tombent du toit, tout doucement, depuis deux ans."],
          ["suri", "Ne tire pas sur ceux-là. On les rattrape au vol."],
          ["algol", "Ils sont morts depuis longtemps, tu sais."],
        ],
        after: [
          [null, "Dans son ancien vestiaire, une photo : Suri et une femme plus âgée, qui rit. Elles ont les mêmes mains."],
          ["ilan doubt", "Au dos, il y avait un prénom. L'encre a blanchi. Suri, tu as de la famille en ville ?"],
          ["suri", "Personne. J'ai toujours vécu seule. Pourquoi ?"],
        ],
        ask: "Suri range ses affaires à côté. Elle n'a pas vu la photo.",
        gives: { rite: "suture", voice: "serac" },
        answers: [
          {
            name: "Lui donner la photo",
            text: "Elle ne reconnaîtra peut-être pas la femme.",
            do: { flags: ["photo"], trust: { suri: 1 } },
            after: [
              ["suri doubt", "C'est moi, là. Et elle me tient par l'épaule."],
              ["ilan", "Elle te ressemble."],
              ["suri fear", "Je ne connais pas cette femme. Alors pourquoi je pleure ?"],
            ],
          },
          {
            name: "Garder la photo",
            text: "Tu veux comprendre avant de lui en parler.",
            do: { flags: ["photoKept"], grip: 6 },
            after: [
              ["algol", "Tu ne lui dis rien ?"],
              ["ilan away", "Pas avant de comprendre."],
              ["algol", "C'est ce que tu te disais aussi, sur le quai ?"],
            ],
          },
        ],
      },
      lighthouse: {
        name: "Le phare",
        chart: [22, 24],
        teaser: "Le gardien notait tout. Son registre est peut-être encore là.",
        after: [
          [null, "Le registre du gardien est resté ouvert à la nuit du bac."],
          ["ilan", "'23 h 40, radio de la commandante Dorn : pas de second bac. Vesper confirme.' Vesper, c'est moi."],
          ["algol", "Il y a une autre ligne."],
          ["ilan sad", "'23 h 55. Vesper annonce que le suivant arrive. Je laisse la lampe allumée, au cas où ce serait vrai.'"],
          ["algol", "C'est la seule preuve écrite. Sans elle, il ne reste que toi, Dorn et moi."],
          ["ilan doubt", "Et toi, tu le dirais ?"],
          ["algol", "Si on me le demandait. Mais personne d'autre que toi ne m'entend."],
        ],
        ask: "Que fais-tu de cette page ?",
        gives: { voice: "pinel" },
        answers: [
          {
            name: "La lire sur la fréquence de Nova",
            text: "Elle écoute peut-être.",
            do: { flags: ["novaHeard"], trust: { nova: 1 }, rite: "call" },
            after: [
              ["ilan sad", "Nova, si tu m'entends. J'ai trouvé le registre du phare. Je te le lis."],
              [null, "Tu lis tout, ton nom compris. Puis la fréquence grésille."],
              ["nova hard", "Tu as lu jusqu'au bout. C'est déjà ça."],
              ["ilan shock", "Nova ! Où es-tu ?"],
              ["algol", "Elle a coupé. Mais c'était bien elle."],
            ],
          },
          {
            name: "La glisser dans ta veste",
            text: "Elle servira. Ou pas.",
            do: { flags: ["logbook"] },
            after: [
              ["algol", "Contre ton coeur. Tu comptes la montrer à quelqu'un ?"],
              ["ilan tired", "Je n'en sais rien."],
            ],
          },
          {
            name: "La brûler",
            text: "Vingt-cinq cendres, et plus de preuve.",
            do: { flags: ["burned"], ashes: 25, grip: 8 },
            after: [
              ["algol", "Voilà. Tu te sens mieux ?"],
              ["ilan sad", "Non."],
              ["algol", "C'est ce que je voulais savoir."],
            ],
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
            "dorn",
            "Il y a une Main sur la jetée. Les plus grosses rancunes ont cette forme : elles serrent un objet et ne le lâchent plus.",
          ],
          ["dorn tired", "Votre soeur lui a tenu tête, la nuit du bac. Seule, jusqu'au matin."],
          ["ilan ask", "Et après ?"],
          ["dorn away", "Elle n'est pas rentrée. Je n'ai jamais écrit qu'elle était morte."],
        ],
        after: [
          [null, "La Main s'ouvre. Dans la paume, un ticket de bac : le numéro soixante et un."],
          ["ilan sad", "Il y avait soixante places. C'est le premier de ceux qui sont restés."],
          ["algol", "Il y a un nom, au dos. Dépêche-toi, il pâlit."],
          ["ilan hard", "Paul Arnoux. Paul Arnoux. Ça y est, c'est noté."],
        ],
        gives: { rite: "grasp", voice: "arnoux", ashes: 25 },
      },
      tickets: {
        name: "La billetterie",
        chart: [50, 62],
        teaser: "Un guichet, un tampon, un carnet à souches. Le port tenait ses comptes.",
        after: [
          [null, "Le guichetier gardait un talon par personne, avec ou sans place. Tu comptes ceux de cette nuit-là."],
          ["ilan doubt", "Cent deux. On était cent un. J'ai compté les gens moi-même, trois fois."],
          ["algol", "Tu étais fatigué."],
          ["ilan hard", "Je compte bien quand je suis fatigué. Il y avait quelqu'un de plus."],
          [null, "Au dos du talon soixante, quelqu'un a dessiné un bateau au crayon de couleur."],
          ["algol", "Laisse ça, Ilan. La nuit est courte."],
        ],
        ask: "Qui était la cent deuxième personne ?",
        gives: { voice: "mercier" },
        answers: [
          {
            name: "Garder le talon soixante",
            text: "Le bateau a une seule passagère. Elle fait signe.",
            do: { flags: ["stub"] },
            after: [
              ["algol", "Tu gardes un bout de papier ?"],
              ["ilan doubt", "Il te gêne, ce bout de papier."],
              ["algol", "Oui."],
            ],
          },
          {
            name: "Brûler le carnet",
            text: "Quarante cendres. Les comptes sont faux, de toute façon.",
            do: { ashes: 40, grip: 5 },
            after: [
              ["ilan tired", "Cent un. C'est ce que j'ai toujours dit."],
              ["algol", "Alors garde ton chiffre."],
            ],
          },
        ],
      },
      car: {
        name: "Ta voiture",
        chart: [19, 48],
        teaser: "Elle est restée sur le parking du port, portière ouverte. La clé est dessus.",
        after: [
          ["suri smile", "C'est ta voiture ? Il y a un siège d'enfant, derrière. Avec des miettes de biscuit."],
          ["ilan doubt", "Ça ne doit pas être à moi."],
          ["suri ask", "Le siège, ou la voiture ?"],
          ["ilan hard", "Je n'ai pas d'enfant, Suri."],
          ["suri tender", "Je ne t'accuse de rien. Je demande à qui il est."],
        ],
        ask: "La question est simple. Tu mets longtemps à répondre.",
        answers: [
          {
            name: "Je ne sais pas",
            text: "C'est la vérité. Elle te fait peur.",
            do: { flags: ["seat"], trust: { suri: 1 }, grip: 4 },
            after: [
              ["suri doubt", "Comment ça, tu ne sais pas ?"],
              ["ilan fear", "Je le regarde, et c'est blanc. Comme toi devant la photo.", "photo"],
              ["ilan fear", "Je le regarde, et c'est tout blanc dans ma tête.", "!photo"],
              ["algol", "Dis-lui qu'elle était d'occasion, et partons."],
            ],
          },
          {
            name: "Elle était d'occasion",
            text: "Ça doit être ça.",
            do: { flags: ["lied"], grip: 8 },
            after: [
              ["suri", "Si tu le dis."],
              [null, "Dans la boîte à gants, la facture dit : neuve."],
            ],
          },
          {
            name: "Siphonner le réservoir",
            text: "Quarante cendres, et on ne parle plus de la voiture.",
            do: { ashes: 40 },
            after: [["suri", "D'accord. On ne parle plus de la voiture."]],
          },
        ],
      },
      tank: {
        name: "Le château d'eau",
        chart: [81, 48],
        teaser: "De là-haut, on voit l'autre rive. Neuf mille personnes, et leurs lumières.",
        fight: "tank",
        intro: [
          ["suri", "D'ici, on voit l'autre rive. Neuf mille personnes, et pas une qui regarde de ce côté."],
          ["ilan", "Elles ont le droit de dormir."],
          ["algol", "Toi aussi, tu l'avais. Attention, ils montent."],
        ],
        after: [
          ["suri doubt", "En face, une fenêtre clignote. Trois coups, une pause. Trois coups. Un faux contact ?"],
          ["ilan doubt", "Non. C'est un signal d'enfant, sur les bateaux. Trois coups : je suis là."],
          ["suri ask", "Qui t'a appris ça ?"],
          ["ilan fear", "C'est moi qui l'ai appris à quelqu'un. Je ne sais plus à qui."],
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
              ["ilan tender", "On dirait que je lui ai fait peur."],
              ["suri smile", "Ou plaisir."],
            ],
          },
          {
            name: "Couper tes feux",
            text: "Une lumière attire les étoiles. Trente cendres sur les épaves du toit.",
            do: { ashes: 30 },
            after: [
              ["algol", "Tu n'as pas répondu."],
              ["ilan tired", "Une lumière attire les étoiles."],
              ["algol", "Ça continue de clignoter, tu sais."],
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
    aim: "Découvrir qui a effacé les quarante et un du quai, et pourquoi.",
    hours: 7,
    opening: [
      ["suri hard", "Je vole avec toi, mais je n'ai pas digéré ce que tu m'as dit.", "early"],
      ["algol", "Tu me sens monter, quand tu te bats. Dorn appelle ça l'emprise. Tu la crains, et tu as raison."],
      ["ilan ask", "Et si je m'en sers ?"],
      [
        "algol",
        "Alors je redescends. Hier, tu me laissais murmurer. Ce soir, je peux me retourner : ce qui vient sur toi, c'est moi qui le mords.",
      ],
      ["suri", "J'ai passé la journée en face, à demander. Quarante et un morts : pas un avis, pas une tombe, pas un souvenir."],
      ["ilan hard", "Commandante, vous tenez les registres. Qui a effacé ces gens ?"],
      ["dorn", "Antarès se lève dans quelques heures. Treize pilotes refusent de décoller."],
      ["suri angry", "Ce n'est pas une réponse."],
      ["dorn tired", "Non. Ma porte est ouverte, Vesper. Venez seul."],
    ],
    places: {
      tunnel: {
        name: "Le tunnel",
        chart: [19, 75],
        teaser: "La seule route pour sortir de la ville. Elle n'a jamais été dégagée.",
        fight: "tunnel",
        intro: [
          ["suri", "La seule route pour sortir de la ville. J'y suis passée avec mes malades, une heure avant qu'elle se bouche."],
          ["algol", "Ceux-là ont des cornes. Ils foncent tout droit, sans freiner. Écarte-toi au dernier moment."],
        ],
        after: [
          [null, "Des voitures vides. Sur un pare-brise, au doigt : 'POUSSEZ PAS, IL Y A UN ENFANT.'"],
          ["suri sad", "Ils ont fini à pied, vers le port. Tes gens du quai venaient d'ici."],
          ["ilan", "Les papiers sont dans les boîtes à gants. Il y a encore des noms qui se lisent."],
          ["suri doubt", "Pour tous les relever, il faudrait une heure de plus."],
        ],
        ask: "Des noms qu'on peut encore sauver, ou de l'essence.",
        answers: [
          {
            name: "Relever les noms, voiture par voiture",
            text: "Une heure de plus. Deux voix pour ton carnet.",
            do: { hours: -1, voices: ["ferrer", "marchal"] },
            after: [
              ["suri", "Nadia Ferrer. Hugo et Théo Marchal, des jumeaux. Écris plus gros, je n'arrive pas à te relire."],
              ["ilan", "C'est pour moi que j'écris."],
              ["suri hard", "Non. C'est pour eux."],
            ],
          },
          {
            name: "Siphonner les réservoirs",
            text: "Quarante cendres.",
            do: { ashes: 40 },
            after: [
              ["algol", "Ils n'iront plus nulle part. Sers-toi."],
              ["ilan tired", "Ne me donne pas raison."],
            ],
          },
        ],
      },
      cranes: {
        name: "Les grues",
        chart: [81, 75],
        teaser: "Des fils tendus entre les flèches. On dirait que quelqu'un recoud le port.",
        fight: "cranes",
        intro: [
          ["suri", "Ces fils coupent. Passe entre deux, ou abats celle qui les tend."],
          ["ilan ask", "Qu'est-ce qu'elles fabriquent ?"],
          ["suri doubt", "Elles recousent. Ne me demande pas pourquoi je trouve ça normal."],
        ],
        after: [
          [null, "Les fils retombent. Des voiles, des bâches, des filets : tout était recousu, à points minuscules."],
          ["suri tender", "Ma mère cousait comme ça."],
          ["ilan", "Tu ne m'as jamais parlé de ta mère."],
          ["suri fear", "Je n'ai pas de mère. Enfin si, forcément. Mais je cherche, et je ne trouve personne."],
        ],
        ask: "Elle regarde ses mains.",
        gives: { rite: "web" },
        answers: [
          {
            name: "Lui demander le prénom de sa mère",
            text: "Doucement.",
            do: { flags: ["mother"], trust: { suri: 1 } },
            after: [
              ["ilan tender", "Comment elle s'appelait ?"],
              ["suri doubt", "Attends. Je l'ai sur le bout de la langue."],
              ["suri sad", "Non. Il y a un trou, exactement de la taille d'un prénom."],
            ],
          },
          {
            name: "Parler d'autre chose",
            text: "Elle a l'air fatiguée.",
            do: { ashes: 15 },
            after: [
              ["ilan away", "Viens. Tu tiens à peine debout."],
              ["algol", "Elle allait s'en souvenir, et tu as changé de sujet. Tu l'as fait exprès ?"],
            ],
          },
        ],
      },
      register: {
        name: "La salle des signatures",
        chart: [50, 62],
        teaser: "Le livre où signent les Veilleurs. Dorn ne le laisse jamais ouvert.",
        fight: "register",
        intro: [
          ["suri", "On cambriole notre propre commandante. Qu'est-ce qu'on cherche ?"],
          ["ilan", "Quarante et un noms. Quelqu'un les a forcément écrits quelque part."],
        ],
        after: [
          ["ilan shock", "Les voilà. Quarante et une lignes, la nuit du bac, de la main de Dorn. En face de chacune : 'Réglé.'"],
          ["suri angry", "Ce n'est pas une liste, ça. C'est une facture."],
          ["ilan", "Les noms ont blanchi. Il en reste un seul de lisible."],
          ["suri doubt", "Regarde la page des pilotes, à la même date. C'est ta signature, non ?"],
          ["ilan fear", "J'ai signé hier soir. Pas il y a deux ans."],
          ["algol", "Elle monte l'escalier. Décide-toi."],
        ],
        ask: "C'est l'écriture de Dorn. Que fais-tu de la page ?",
        answers: [
          {
            name: "Arracher la page",
            text: "Dorn le verra.",
            do: { flags: ["page"], trust: { dorn: -1 }, voice: "talbot" },
            after: [
              ["ilan", "Irène Talbot."],
              ["suri ask", "C'est qui ?"],
              ["ilan tender", "Une dame qui comptait à voix haute, pour calmer les petits. Ça me revient en le lisant."],
            ],
          },
          {
            name: "Remettre le livre en place",
            text: "Et reprendre ce qui est rangé derrière : trente cendres.",
            do: { ashes: 30, trust: { dorn: 1 } },
            after: [
              ["dorn", "Vous avez regardé, et vous avez tout remis droit. J'aurais fait pareil."],
              ["ilan hard", "C'est bien ce qui m'inquiète."],
            ],
          },
        ],
      },
      tower: {
        name: "La tour",
        chart: [24, 24],
        main: true,
        teaser: "Dorn y vit, toutes lampes allumées. Elle t'a laissé la porte ouverte.",
        after: [
          ["dorn tired", "Asseyez-vous, Vesper. Vous venez pour les quarante et un."],
          ["ilan hard", "J'ai vu votre livre. 'Réglé', quarante et une fois.", "2.register"],
          ["ilan hard", "Vous savez ce qu'ils sont devenus.", "!2.register"],
          ["dorn", "Un pilote peut arrêter une étoile. Quand il n'y a plus de pilote, il reste une autre façon."],
          ["dorn hard", "On lui donne un nom. Le nom entier de quelqu'un de vivant. Elle le mange, et elle s'arrête."],
          ["ilan doubt", "Et la personne ?"],
          ["dorn tired", "En une minute, tout le monde l'oublie. Ses amis, ses enfants, les registres. Puis elle disparaît."],
          ["ilan grief", "Vous avez donné les quarante et un."],
          ["dorn hard", "L'étoile allait toucher la rade. Neuf mille personnes, en face. Mon dernier pilote venait de tomber."],
          ["ilan ask", "Alors pourquoi est-ce que moi, je me souviens d'eux ?"],
          ["dorn doubt", "Vous n'avez plus leurs noms. Seulement leur nombre. C'est une bonne question, Vesper. Gardez-la."],
        ],
        ask: "Elle ne baisse pas les yeux.",
        answers: [
          {
            name: "Vous les avez tués",
            text: "Le dire à voix haute.",
            do: { flags: ["accused"], trust: { dorn: -1, nova: 1 }, grip: -5 },
            after: [
              ["dorn hard", "Oui. Et vous, sur la passerelle ? Soixante places. Vous avez choisi, vous aussi."],
              ["ilan angry", "Je ne leur ai pas pris leur nom."],
              ["dorn tired", "Non. Vous leur avez dit d'attendre. Je les ai trouvés bien rangés."],
            ],
          },
          {
            name: "Je comprends",
            text: "C'est peut-être vrai.",
            do: { flags: ["understood"], trust: { dorn: 2 }, ashes: 30, grip: 5 },
            after: [
              ["dorn sad", "Ça fait deux ans que j'attends que quelqu'un me dise ça."],
              ["ilan ask", "Et ?"],
              ["dorn away", "Je croyais que ça me ferait du bien."],
            ],
          },
          {
            name: "Et votre nom à vous ?",
            text: "Personne n'a l'air de l'avoir demandé.",
            do: { flags: ["dornName"], trust: { dorn: 1 } },
            after: [
              ["dorn", "Dorn, c'est le quai où l'on m'a trouvée. Capella, c'est mon étoile."],
              ["dorn away", "Le vrai, je l'ai donné la première fois, il y a trente ans. Le prénom seulement, pour voir si ça marchait."],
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
        teaser: "Elle a dit : viens, j'ai encore fait trop à manger.",
        after: [
          ["suri", "Assieds-toi. C'est du riz, ne t'emballe pas."],
          [null, "Elle pose deux assiettes. Puis elle en sort une troisième, et elle la regarde."],
          ["ilan ask", "On attend quelqu'un ?"],
          ["suri sad", "Je ne sais pas. J'en mets toujours une de trop. Tous les soirs, depuis deux ans."],
          ["ilan", "Et après manger ?"],
          ["suri tired", "Je la range, vide. J'ai l'impression d'avoir fait attendre quelqu'un."],
          ["algol", "Dorn vient de t'expliquer ce que ça veut dire, une assiette de trop. Tu ne lui dis rien ?", "2.tower"],
        ],
        ask: "Le riz refroidit.",
        gives: { heal: true },
        answers: [
          {
            name: "Poser la photo sur l'assiette vide",
            text: "Celle du tiroir de la clinique.",
            need: "photoKept",
            do: { flags: ["photo", "mother"], trust: { suri: 2 }, grip: -6 },
            after: [
              ["suri doubt", "C'est moi, sur cette photo. Et elle, elle a mes mains."],
              ["suri hard", "Tu l'avais depuis quand ? Non. Ne réponds pas. Mange."],
            ],
          },
          {
            name: "Raconte-moi ce que tu sais d'elle",
            text: "Même si ce n'est rien.",
            do: { flags: ["mother"], trust: { suri: 1 } },
            after: [
              ["suri tender", "Des mains froides. Une voix qui chante faux en épluchant. C'est tout ce que j'ai."],
              ["ilan tender", "Alors c'est quelqu'un."],
              ["suri", "Oui. C'est forcément quelqu'un."],
            ],
          },
          {
            name: "C'est une habitude, rien de plus",
            text: "Elle dormira mieux.",
            do: { flags: ["lied"], grip: 8, ashes: 10 },
            after: [
              ["suri away", "Oui. Sûrement."],
              ["algol", "Tu mens doucement, toi. Ça donne envie de te croire."],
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
          ["algol", "J'ai vu la nuit du bac, tu sais. En entier. Voir, c'est mon métier."],
          ["ilan hard", "Alors montre-moi."],
          ["algol", "L'eau garde les images. Écarte d'abord ceux qui flottent."],
        ],
        after: [
          [null, "L'eau se calme. Tu te vois au bord du quai, en gilet orange. Dans ta main, il y en a une autre, toute petite."],
          ["ilan doubt", "C'est la main de qui ?"],
          ["algol", "Tu veux que je continue ?"],
          ["ilan fear", "Pourquoi ? Il ne faut pas ?"],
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
              [null, "La petite main lâche la tienne. Quelqu'un monte la passerelle sans se retourner."],
              ["ilan fear", "Qui ? Algol, qui est-ce qui monte ?"],
              ["algol", "Là, tu as fermé les yeux. Alors moi aussi."],
            ],
          },
          {
            name: "Arrête",
            text: "L'emprise d'Algol recule.",
            do: { grip: -10 },
            after: [
              ["algol", "C'est exactement ce que tu avais dit, la première fois."],
              ["ilan ask", "Quelle première fois ?"],
              ["algol", "Tu viens de me demander d'arrêter."],
            ],
          },
        ],
      },
      dormitory: {
        name: "Le dortoir",
        chart: [81, 48],
        teaser: "Les pilotes écrivent sur les murs avant de dormir. Au réveil, ils relisent.",
        after: [
          ["suri", "Un pacte mange aussi la mémoire. Alors avant de dormir, on écrit au mur ce qu'on ne veut pas perdre."],
          ["ilan", "'J'ai un frère.' 'Je n'aime pas le lait.' Et là, près de l'interrupteur ?"],
          ["suri doubt", "'Demande à Algol ce que tu lui as vraiment donné.' Algol, c'est ton étoile, non ?"],
          ["ilan fear", "Oui. Et c'est mon écriture."],
          ["suri doubt", "Tu es arrivé hier. Tu n'as jamais dormi ici."],
          ["ilan doubt", "Non. Je ne crois pas."],
        ],
        ask: "Tu ne te souviens pas d'avoir écrit ça.",
        answers: [
          {
            name: "Demander à Algol",
            text: "Puisque c'est écrit.",
            do: { flags: ["asked"], grip: 8 },
            after: [
              ["ilan hard", "Algol. Qu'est-ce que je t'ai donné ?"],
              ["algol", "Un oeil. Hier soir, sur le toit. Tu étais là."],
              ["ilan", "Et avant hier soir ?"],
              ["algol", "Tu voles bien, cette nuit. Ne gâche pas tout."],
            ],
          },
          {
            name: "Recopier les murs",
            text: "Deux voix dans la marge, d'une main qui tremblait.",
            do: { voices: ["benali", "ruiz"], grip: 5 },
            after: [
              ["suri ask", "Tu recopies tout le mur ?"],
              ["ilan", "Si ça blanchit, il en restera une trace."],
            ],
          },
          {
            name: "Effacer ta phrase",
            text: "L'emprise d'Algol recule.",
            do: { flags: ["wiped"], grip: -14 },
            after: [
              ["algol", "Merci."],
              ["ilan doubt", "C'est la première fois que tu me dis ce mot."],
              ["algol", "Non."],
            ],
          },
        ],
      },
      broker: {
        name: "Le revendeur",
        chart: [50, 88],
        teaser: "Un ancien Veilleur. Il achète des noms, il en vend. Il n'a gardé que son prix.",
        after: [
          [null, "Le revendeur pèse des bouts de papier sur une balance de cuisine. Sur chacun, il y a un nom."],
          ["ilan hard", "Vous vendez des gens."],
          [null, "'Des noms. Les étoiles en mangent, alors ça vaut quelque chose.' Il lève les yeux. 'Tiens. Vous êtes revenu.'"],
          ["ilan doubt", "Je ne suis jamais venu ici."],
          ["algol", "Il a une bonne mémoire, pour un marchand."],
        ],
        ask: "Achètes-tu, vends-tu, ou pars-tu ?",
        answers: [
          {
            name: "Acheter deux noms",
            text: "Soixante cendres. Ils viennent du quai, il en est sûr.",
            need: "ashes>=60",
            do: { ashes: -60, voices: ["odru", "ferrer"] },
            after: [
              ["ilan ask", "Claire Odru. Nadia Ferrer. Elles étaient sur le quai ?"],
              [null, "'Toutes les deux.' Il a déjà rangé ton argent."],
            ],
          },
          {
            name: "Vendre un nom",
            text: "Quatre-vingt-dix cendres. Le dernier de ton carnet.",
            need: "voices>=1",
            do: { lose: 1, ashes: 90, flags: ["sold"], grip: 6 },
            after: [
              [null, "'Celui-là, je le connais', dit-il. Puis : 'Non. Je confonds.'"],
              ["algol", "Quatre-vingt-dix cendres pour quelqu'un. Tu t'es fait avoir."],
            ],
          },
          {
            name: "Demander ce qu'il a de plus cher",
            text: "Par curiosité.",
            do: { flags: ["priced"] },
            after: [
              [null, "'La nuit du bac, un secouriste m'a proposé un prénom contre un bateau. Trois lettres. Il pleurait.'"],
              ["ilan fear", "Et qu'est-ce que vous avez répondu ?"],
              [null, "'Que je n'avais pas de bateau. Je l'ai envoyé à la tour.'"],
            ],
          },
          {
            name: "Partir",
            text: "Sans rien toucher.",
            do: { grip: -6 },
            after: [
              ["suri wry", "J'ai failli lui demander le prix du mien."],
              ["ilan hard", "N'y retourne pas."],
            ],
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
      ["ilan tired", "Hier, Antarès a refermé un désert sur moi. En plein ciel, au-dessus de la ville."],
      ["algol", "Une étoile garde toujours une nuit. Quand elle a mal, elle t'enferme dedans, et c'est sa loi qui compte."],
      ["ilan ask", "Et toi, tu gardes laquelle ?"],
      ["algol", "La tienne. Elle est prête. Tu n'as qu'à l'ouvrir."],
      ["dorn", "Un vaisseau rouge tourne autour du bac échoué, depuis deux nuits. Il est immatriculé au nom de Vesper."],
      ["ilan shock", "Nova. Elle est vivante.", "!novaHeard"],
      ["ilan hard", "C'est bien elle. Je l'ai entendue, au phare.", "novaHeard"],
      ["dorn tired", "Je n'en sais rien. Elle ne répond qu'aux tirs. Et Mira se lève dans quelques heures."],
      ["suri tired", "Hier soir, j'ai encore sorti deux assiettes. Je vis seule. Maintenant, je sais ce que ça veut dire."],
      ["ilan tender", "On t'a pris quelqu'un."],
      ["suri hard", "Oui. J'ai pris la clé des archives de Dorn, comme promis. Trouve-moi qui, Ilan."],
    ],
    places: {
      school: {
        name: "L'école",
        chart: [19, 75],
        teaser: "La cloche sonne à huit heures. Il n'y a plus de courant depuis deux ans.",
        fight: "school",
        intro: [
          ["suri", "La cloche sonne à huit heures. Il n'y a plus de courant depuis deux ans."],
          ["suri", "À chaque coup, ils se dépêchent. Finis avant la récréation."],
        ],
        after: [
          ["ilan sad", "Au tableau, il y a la date de la nuit du bac. Et en dessous : 'Demain, sortie à la mer.'"],
          ["suri grief", "Ils y sont allés un jour trop tôt."],
          ["ilan", "Le cahier d'appel de Rose Delmas. Vingt-trois noms. Elle a mis une croix devant une élève, et une devant elle."],
          ["suri ask", "Ça veut dire quoi, la croix ?"],
          ["ilan grief", "Pas de place."],
        ],
        ask: "Le cahier est déjà en train de pâlir.",
        gives: { rite: "toll" },
        answers: [
          {
            name: "Recopier le cahier d'appel",
            text: "Deux voix pour ton carnet. Tu vas les entendre longtemps.",
            do: { voices: ["delmas", "roch"], grip: 8 },
            after: [
              ["suri", "Lis-les-moi pendant que tu écris."],
              ["ilan sad", "Rose Delmas. Lina Roch, neuf ans."],
              ["suri hard", "Et les autres aussi. Ceux qui sont montés ont le droit qu'on sache avec qui ils étaient."],
            ],
          },
          {
            name: "Effacer le tableau",
            text: "L'emprise d'Algol recule.",
            do: { grip: -18 },
            after: [
              ["ilan tired", "Il n'y aura pas de sortie."],
              ["algol", "Ça soulage, d'effacer. Dorn a commencé comme ça."],
            ],
          },
        ],
      },
      archives: {
        name: "Les archives",
        chart: [81, 75],
        main: true,
        teaser: "Un nom effacé laisse une fiche blanche. Quelqu'un les a rangées par ordre alphabétique.",
        after: [
          [null, "Des milliers de fiches, par ordre alphabétique. Celles qu'on a données aux étoiles sont blanches."],
          ["suri ask", "Tu y es ? Cherche à K, comme Kanté. On ne sait jamais."],
          ["ilan", "Je cherche."],
          ["ilan shock", "Il y en a une à moitié blanche. 'Awa Kan... 57 ans, couturière. Une fille, infirm...'"],
          ["algol", "Un manteau bleu, une boîte à couture sous le bras. Tu te souviens d'elle ?"],
          ["ilan grief", "Elle m'a demandé si j'étais sûr, pour le second bac. Je lui ai dit oui."],
          ["algol", "Sa fille est au bout de la radio. Et c'est toi qui le sais."],
          ["suri fear", "Ilan ? Tu ne dis plus rien. Tu as trouvé quelque chose ?"],
        ],
        ask: "Suri est à la radio. Elle demande si tu as trouvé quelque chose.",
        answers: [
          {
            name: "Lui dire qui était sa mère",
            text: "Et où elle attendait.",
            do: { flags: ["awa", "confessed"], trust: { suri: 2 }, voice: "awa", grip: -14 },
            after: [
              ["ilan tender", "Elle s'appelait Awa. Awa Kanté. C'était ta mère."],
              ["suri grief", "Awa. Oui. Elle a les mains froides, elle chante faux. Où est-ce qu'elle était ?"],
              ["ilan grief", "Sur le quai. Elle t'attendait. Elle m'a demandé si le suivant venait, et je lui ai dit oui."],
              ["suri shock", "L'homme qui leur a dit d'attendre, c'était toi.", "!early"],
              ["ilan sad", "Oui. Et je savais qu'il n'y en avait pas.", "!early"],
              ["suri grief", "Tu me l'avais avoué, le premier soir. Je ne savais pas que tu parlais de ma mère.", "early"],
              ["suri hard", "Coupe la radio. S'il te plaît. Coupe."],
            ],
          },
          {
            name: "Rien d'intéressant",
            text: "Garder la fiche.",
            do: { flags: ["awaKept", "lied"], grip: 12 },
            after: [
              ["ilan away", "Non. Rien à K."],
              ["suri sad", "Ah. D'accord. Rentre, alors. J'ai fait trop à manger."],
              ["algol", "Elle te croit toujours. C'est étonnant."],
            ],
          },
          {
            name: "Rendre la fiche à Dorn",
            text: "Elle paie bien : soixante cendres.",
            do: { flags: ["awaGone"], trust: { dorn: 2, suri: -1 }, ashes: 60 },
            after: [
              ["dorn", "Kanté. Vous auriez pu la donner à sa fille."],
              ["ilan tired", "Elle volerait moins bien."],
              ["dorn away", "C'est mot pour mot ce que je me suis dit."],
            ],
          },
        ],
      },
      josue: {
        name: "La fenêtre de Josué",
        chart: [50, 62],
        when: "josue",
        teaser: "Le seul du quai qui soit encore vivant. Il veut te parler seul à seul.",
        after: [
          ["josue", "Entrez, monsieur Vesper. Je vous ai reconnu à votre façon de compter les gens."],
          ["ilan fear", "Vous étiez sur le quai."],
          ["josue", "Derrière une dame en manteau bleu. Vous lui avez dit : 'Le suivant arrive, gardez bien votre place.'"],
          ["ilan sad", "Dorn vous a tous effacés. Comment se fait-il que vous soyez là ?"],
          ["josue wry", "J'avais donné un faux nom au guichet. J'avais des dettes. C'est le faux qu'elle a effacé. Moi, il me reste tout."],
          ["josue sad", "À quatre heures, j'ai nagé. Je leur ai dit de venir. Ils avaient peur de perdre leur place."],
        ],
        ask: "Il n'a pas l'air en colère. Il attend de voir ce que tu vas demander.",
        answers: [
          {
            name: "Dites-le à tout le monde",
            text: "Vous en avez le droit.",
            do: { flags: ["josueFree"], voice: "castan", grip: -8, trust: { nova: 1 } },
            after: [
              ["josue", "Non. C'est à vous de le dire. Moi, je veux seulement être là quand vous le ferez."],
              ["josue tender", "Le vieux monsieur à côté de moi s'appelait Émile Castan. Vous le notez ?"],
              ["ilan", "Je le note."],
            ],
          },
          {
            name: "N'en parlez pas à Suri",
            text: "Pas encore.",
            do: { flags: ["josueHush"], grip: 10 },
            after: [
              ["josue sad", "Vous me demandez encore d'attendre."],
              ["ilan away", "Quelques jours."],
              ["josue hard", "La dernière fois, vous aviez dit dix minutes."],
            ],
          },
        ],
      },
      ferry: {
        name: "Le bac",
        chart: [22, 24],
        main: true,
        hours: 2,
        danger: 3,
        teaser: "Il est couché devant le quai. Nova tourne autour depuis deux nuits.",
        fight: "ferry",
        intro: [
          [null, "Le bac est couché devant le quai, là où son pilote l'a abandonné. Un vaisseau rouge tourne autour, sans lumières."],
          ["ilan shock", "Nova ! C'est moi. Rentre à la maison."],
          ["nova hard", "Tu voles avec Algol. Alors je ne sais pas si c'est encore toi."],
          ["nova angry", "Défends-toi. Elle n'a jamais su tirer comme mon frère."],
        ],
        after: [
          ["nova tired", "C'est bon. Tu tires toujours trop à gauche."],
          ["ilan grief", "Deux ans, Nova. Je t'ai crue morte.", "!novaHeard"],
          ["ilan grief", "Tu aurais pu me répondre, l'autre soir, quand je lisais le registre.", "novaHeard"],
          ["nova", "Je cherche quarante et une personnes. Et toi, pendant ce temps-là, tu faisais quoi ?"],
          ["ilan away", "Je dormais mal."],
          ["nova sad", "Regarde ce bac. C'est le tien. Il est revenu, cette nuit-là."],
          ["ilan shock", "C'est impossible. Dorn m'avait dit qu'il n'y en aurait pas d'autre.", "!3.islet"],
          ["ilan sad", "Je sais. J'ai lu le journal de bord.", "3.islet"],
          ["nova", "Sofiane, le pilote, t'avait entendu promettre le suivant. Il t'a cru. Il a fait demi-tour pour que ce soit vrai."],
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
              ["ilan grief", "J'ai menti, cette nuit-là. Je savais qu'il n'y avait pas d'autre bac."],
              ["nova tired", "Deux ans pour une phrase."],
              ["ilan ask", "C'est pour ça que tu n'es pas montée ?"],
              ["nova tender", "J'étais à côté de toi. Il fallait bien que l'un de nous deux reste avec eux."],
            ],
          },
          {
            name: "Il fallait qu'ils restent calmes",
            text: "Il y avait des enfants.",
            do: { flags: ["excuse"], ashes: 20 },
            after: [
              ["nova hard", "Ils étaient calmes, Ilan. Je suis restée avec eux, après ton départ."],
              ["nova sad", "C'est ce qu'il y avait de pire."],
            ],
          },
        ],
      },
      hush: {
        name: "Le stade",
        chart: [78, 24],
        teaser: "Il a servi d'hôpital. On y parle encore, tout bas.",
        fight: "hush",
        intro: [
          ["suri", "Le stade a servi d'hôpital. Ils sont beaucoup, cette fois. Tu ne les auras pas tous.", "!awa"],
          ["suri hard", "Le stade a servi d'hôpital. On rattrape ceux qui tombent, et on ne parle pas de ma mère.", "awa"],
          ["ilan ask", "Comment tu fais, toi ?"],
          ["suri", "Je compte ceux que j'ai. Je ne regarde pas les autres tomber."],
        ],
        after: [
          ["suri tender", "Il y en a un qui m'a dit 'merci, madame'. Comme si j'étais de garde."],
          ["ilan tender", "Tu l'étais."],
          ["suri away", "La nuit du bac, je suis partie par la route, avec mes malades. Je n'ai prévenu personne."],
          ["suri sad", "Elle m'a attendue au quai. Elle ne savait pas que j'étais déjà partie.", "awa"],
          ["suri fear", "Et si quelqu'un m'avait attendue au mauvais endroit ?", "!awa"],
        ],
        gives: { voice: "castan", shard: true, trust: { suri: 1 } },
      },
      playground: {
        name: "L'aire de jeux",
        chart: [19, 48],
        teaser: "Une balançoire bouge. Il n'y a pas de vent.",
        after: [
          [null, "Une balançoire bouge toute seule. Sous le toboggan, un dessin, protégé par du plastique."],
          ["suri doubt", "Un grand en gilet orange, une petite, et une femme aux cheveux d'un seul côté. On dirait toi."],
          ["ilan doubt", "Et la femme, c'est Nova. Mais la petite..."],
          ["suri fear", "En bas, il y avait trois lettres. C'est blanc. Ilan, quelqu'un a donné le nom de cette enfant."],
          ["algol", "La dernière fois, tu avais mis dix minutes à le reposer."],
          ["ilan shock", "Quelle dernière fois ?"],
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
            after: [
              ["algol", "Dix minutes. Comme l'autre fois."],
              ["ilan fear", "Je ne suis jamais venu ici."],
              ["algol", "Si."],
            ],
          },
        ],
      },
      chapel: {
        name: "La chapelle des marins",
        chart: [81, 48],
        teaser: "Quelqu'un y allume des bougies. Une par personne restée sur le quai.",
        fight: "chapel",
        intro: [
          ["suri", "Ne fais pas trop de vent. Quelqu'un les rallume tous les soirs."],
          ["ilan ask", "Tu sais qui ?"],
          ["suri", "Non. Quelqu'un de patient."],
        ],
        after: [
          ["ilan sad", "Quarante et une bougies. Une par personne du quai."],
          ["suri doubt", "Et une neuve, à part. Avec un mot : 'Il me semble qu'il en manque une.'"],
          ["ilan shock", "C'est l'écriture de Nova."],
          ["ilan doubt", "À la billetterie, il y avait cent deux talons. J'en étais resté à cent un.", "stub"],
          ["suri ask", "Soixante partis, quarante et un restés. Ça fait cent un. Il ne manque personne. Si ?"],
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
              ["ilan doubt", "Tu as peur. C'est la première fois que je t'entends avoir peur."],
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
        hours: 2,
        danger: 3,
        teaser: "Une bouée y sonne depuis deux ans. Quelque chose la serre.",
        fight: "islet",
        intro: [
          ["dorn", "Encore une Main, Vesper. Celle-ci serre une bouée qui sonne depuis deux ans.", "1.pier"],
          [
            "dorn",
            "C'est une Main, Vesper. Les plus grosses rancunes ont cette forme-là : elles serrent un objet et ne le lâchent plus.",
            "!1.pier",
          ],
          ["ilan ask", "Et dedans, il y a quoi ?"],
          ["dorn away", "Je préférerais que vous la laissiez tranquille."],
        ],
        after: [
          [null, "La Main serrait un journal de bord. Celui du bac, tenu par Sofiane Bel, le pilote."],
          ["ilan shock", "'Quatre heures dix. Je reviens à vide, comme promis. Je vois le quai. Ils me font signe !'"],
          ["ilan grief", "'Quatre heures douze. Le quai est vide. Pourquoi est-ce que je suis là ?'"],
          ["ilan shock", "Il est revenu. Il y a eu un second bac.", "!3.ferry"],
          ["ilan shock", "Nova avait raison. Et ils étaient encore là.", "3.ferry"],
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
    hours: 7,
    opening: [
      [
        "nova",
        "J'ai le journal du bac sous les yeux. À 4 h 10, Sofiane, le pilote, voit les gens du quai. À 4 h 12, il n'y a plus personne.",
      ],
      ["ilan hard", "Entre les deux, Dorn a ouvert son livre."],
      ["nova angry", "À 4 h 11, pendant que le bac arrivait. Je veux savoir si elle le savait."],
      ["ilan ask", "Commandante, qu'est-ce qui s'est passé à 4 h 11 ?"],
      ["dorn tired", "Capella tombe ce soir. C'est mon étoile, celle de mon pacte. Je vous répondrai devant elle."],
      ["algol", "Elle a peur. Pas de l'étoile."],
    ],
    /** What the past brings back by itself. The first event whose condition holds happens. */
    events: [
      {
        when: "josue !confessed",
        lines: [
          ["suri tired", "Josué m'a raconté le quai.", "!josueFree"],
          ["suri tired", "Josué n'a rien voulu me dire. Alors j'ai dit ton nom, et j'ai regardé sa tête.", "josueFree"],
          ["suri angry", "L'homme qui leur a dit d'attendre, c'était toi."],
          ["ilan shock", "Je voulais te le dire."],
          ["suri hard", "Tu as eu trois nuits."],
          ["suri sad", "Tu as mangé à ma table, Ilan.", "2.dinner"],
          ["suri tired", "Je vole encore avec toi parce qu'il y a des gens en face. Pour rien d'autre."],
        ],
        do: { flags: ["exposed", "confessed"], trust: { suri: -3 } },
      },
      {
        when: "awa",
        lines: [
          ["suri sad", "J'ai remis deux assiettes, hier. Cette fois, je savais pour qui."],
          ["ilan tender", "Suri..."],
          ["suri tired", "Ça ne veut pas dire que je te pardonne. Ça veut dire que j'ai mangé."],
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
          ["dorn tired", "Entrez. J'ai sorti deux verres, je ne sais plus quand."],
          ["dorn", "Si vous abattez mon étoile, je perds mon pacte. Il faudra quelqu'un pour tenir le livre."],
          ["ilan hard", "Pour choisir qui on efface."],
          ["dorn", "Vous savez mentir à des gens pour leur bien. C'est l'essentiel du métier."],
          ["ilan sad", "Je l'ai fait une fois, et je n'en dors plus."],
          ["dorn wry", "Ça passe."],
        ],
        ask: "La clé de la tour est posée entre les deux verres.",
        answers: [
          {
            name: "Prendre la clé",
            text: "Quatre-vingts cendres, un éclat, et le livre.",
            do: { flags: ["heir"], trust: { dorn: 2, suri: -1, nova: -1 }, ashes: 80, shard: true },
            after: [
              ["dorn", "Vous verrez. Le premier mois, on compte. Ensuite, on ne compte plus."],
              ["ilan hard", "Moi, je compterai."],
              ["dorn tired", "J'ai dit ça aussi."],
            ],
          },
          {
            name: "Refuser",
            text: "Elle n'insistera pas.",
            do: { trust: { nova: 1, suri: 1 } },
            after: [
              ["dorn hard", "Alors qu'est-ce que je donne à la prochaine étoile, si plus personne ne vole ?"],
              ["ilan sad", "Je ne sais pas."],
              ["dorn tired", "Moi non plus, je ne savais pas. Le premier soir."],
            ],
          },
          {
            name: "Je veux d'abord les noms",
            text: "Tu as vu le livre.",
            need: "page|accused|dornName",
            do: { flags: ["tip"], hours: 1, trust: { dorn: 1 } },
            after: [
              ["dorn", "Sous la tour, l'escalier de service. Je ne vous ai rien dit."],
              ["ilan doubt", "Pourquoi vous m'aidez ?"],
              ["dorn away", "J'en ai assez d'être la seule à savoir les lire."],
            ],
          },
        ],
      },
      guard: {
        name: "Le hangar",
        chart: [81, 75],
        teaser: "Les derniers pilotes de Dorn ont l'ordre de te barrer la route.",
        fight: "guard",
        intro: [
          ["suri", "Les derniers pilotes de Dorn. Ils ont l'ordre de ne laisser personne approcher de la tour."],
          ["ilan doubt", "Ce sont des gens."],
          ["suri hard", "Oui. Alors vise les ailes."],
        ],
        after: [
          ["suri sad", "Le plus jeune a dix-neuf ans. Il a signé pour payer les études de son frère."],
          ["ilan ask", "Comment il s'appelle, son frère ?"],
          ["suri", "Il ne sait plus. C'est ça que son étoile a pris."],
          [null, "Dans la coque ouverte, une petite étoile bat encore."],
        ],
        ask: "Son étoile bat encore dans la coque.",
        answers: [
          {
            name: "Le laisser repartir",
            text: "Avec son étoile.",
            do: { flags: ["spared"], trust: { suri: 1, nova: 1 }, heal: true },
            after: [
              ["ilan tender", "Rentre chez toi. Quelqu'un t'attend, même si tu ne sais plus qui."],
              ["suri doubt", "C'est à lui que tu parlais, ou à moi ?"],
            ],
          },
          {
            name: "Prendre son étoile",
            text: "Soixante-dix cendres. Il ne volera plus.",
            do: { ashes: 70, grip: 10 },
            after: [
              ["algol", "Une toute petite. Elle avait un nom."],
              ["ilan ask", "Lequel ?"],
              ["algol", "Trop tard."],
            ],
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
          ["suri fear", "Il fait froid. On dirait une salle d'attente."],
        ],
        after: [
          ["suri shock", "Il y en a des milliers. Elle fait ça depuis trente ans."],
          ["ilan sad", "Et là, à part, une boîte à chaussures. Quarante et une fiches."],
          ["suri ask", "Pourquoi garder ce qu'on a voulu effacer ?"],
          ["ilan doubt", "Pour que quelqu'un les trouve, peut-être."],
          ["suri grief", "Il y en a une à K. Ne me la montre pas. Pas encore.", "awa"],
        ],
        ask: "Des noms lisibles encore, pour quelques nuits. La boîte ne pèse rien.",
        answers: [
          {
            name: "Emporter la boîte",
            text: "Trois voix de plus pour ton carnet.",
            do: { flags: ["box"], more: 3, trust: { dorn: -1, nova: 1 }, grip: 6 },
            after: [
              ["algol", "C'est lourd ?"],
              ["ilan", "Moins que je ne croyais."],
            ],
          },
          {
            name: "La brûler ici",
            text: "Personne ne devrait avoir à porter ça. Cinquante cendres.",
            do: { flags: ["boxBurnt"], ashes: 50, grip: -15 },
            after: [
              ["algol", "Elle espérait que quelqu'un le ferait à sa place. Depuis deux ans."],
              ["ilan tired", "Je sais. Moi aussi, j'aurais aimé."],
            ],
          },
        ],
      },
      valises: {
        name: "Le quai, encore",
        chart: [22, 24],
        teaser: "Suri est assise au milieu des valises. Elle les compte.",
        after: [
          ["suri tired", "J'ai numéroté les valises. Quarante et une."],
          ["ilan ask", "Pourquoi tu les comptes ?"],
          ["suri", "Parce que quelqu'un a mal compté, une fois. Assieds-toi, tu me fais de l'ombre."],
          ["ilan sad", "Tu les as ouvertes ?"],
          ["suri grief", "Celle-ci est à ma mère. Un pyjama, une boîte à couture. Elle pensait revenir.", "awa"],
          ["suri sad", "Une seule. Un pyjama, une boîte à couture. J'ai refermé.", "!awa"],
          ["suri tired", "Tu peux rester. Je ne te promets rien de plus.", "knows"],
          ["suri hard", "Quelqu'un leur a dit d'attendre. Le premier soir, je t'ai demandé qui. Tu n'as jamais répondu.", "!knows"],
        ],
        ask: "La mer est très calme.",
        answers: [
          {
            name: "Tout lui dire",
            text: "Ton mensonge, et le nom de celui qui l'a dit.",
            need: "!knows",
            do: { flags: ["confessed", "late"], trust: { suri: 1 }, grip: -15 },
            after: [
              ["ilan grief", "C'est moi. L'homme qui leur a promis le suivant. Je savais qu'il n'y en avait pas."],
              ["suri tired", "Je me demandais quand tu le dirais."],
              ["ilan shock", "Tu le savais ?"],
              ["suri", "Tu regardes ces valises comme si elles allaient te parler. Personne ne regarde des valises comme ça."],
              ["suri hard", "Quatre nuits, Ilan."],
            ],
          },
          {
            name: "S'asseoir et compter avec elle",
            text: "Sans parler.",
            do: { trust: { suri: 1 }, heal: true, more: 1 },
            after: [
              [null, "Tu prends la rangée de gauche, elle prend celle de droite. Vous arrivez au même nombre."],
              ["suri", "Quarante et une. Au moins, là-dessus, on est d'accord."],
            ],
          },
          {
            name: "Lui prendre la lampe et rentrer",
            text: "Vingt cendres. Il est tard.",
            do: { ashes: 20, trust: { suri: -1 }, grip: 5 },
            after: [
              ["ilan away", "Viens. Il est tard."],
              ["suri tired", "Il est toujours tard, avec toi."],
            ],
          },
        ],
      },
      radio: {
        name: "Une fréquence",
        chart: [78, 24],
        when: "nova>=1",
        teaser: "Un grésillement sur une bande que personne n'utilise. Tu connais ce souffle.",
        after: [
          ["nova", "C'est moi. J'ai cherché ce qu'est Algol, vraiment. Tu veux savoir ?"],
          ["ilan", "Dis."],
          [
            "nova",
            "Deux étoiles, collées l'une à l'autre. La petite a vidé la grande, un peu chaque jour. C'est elle qui brille, maintenant.",
          ],
          ["nova fear", "Et il y a cinq étoiles annoncées, Ilan. On n'en connaît que quatre."],
          ["algol", "Elle a toujours été la plus fine de vous deux."],
          ["ilan fear", "Tu crois que la cinquième, c'est elle ?"],
          ["nova", "Je crois qu'elle t'attend au bout."],
        ],
        ask: "Que dis-tu à Nova ?",
        gives: { rite: "call" },
        answers: [
          {
            name: "Reste en ligne, demain",
            text: "Tu ne veux pas y aller seul.",
            do: { flags: ["novaAlly"], trust: { nova: 1 } },
            after: [
              ["ilan tender", "Reste en ligne, demain."],
              ["nova wry", "Je n'ai jamais raccroché. C'est toi qui avais baissé le son."],
            ],
          },
          {
            name: "Éloigne-toi d'ici",
            text: "Au moins elle.",
            do: { flags: ["novaSafe"], trust: { nova: -1 }, grip: -5 },
            after: [
              ["ilan", "Alors éloigne-toi d'ici."],
              ["nova hard", "Tu ne décides plus qui monte dans le bac."],
            ],
          },
        ],
      },
      tapes: {
        name: "La salle des bandes",
        chart: [50, 88],
        main: true,
        teaser: "La tour enregistre toutes les fréquences. Même celles qu'elle préfère oublier.",
        after: [
          ["nova", "La tour enregistre toutes les radios. J'ai trouvé la bande du port. Quatre heures dix. Mets le casque."],
          [null, "'Ici Sofiane Bel, sur le bac. Je reviens les chercher ! Je suis à deux cents mètres, je les vois !'"],
          ["ilan shock", "Ils étaient vivants. Tous."],
          ["nova", "Écoute derrière. Ce petit bruit."],
          ["ilan fear", "Un stylo. Quelqu'un écrit."],
          [null, "Quatre heures onze. 'Il n'y a personne, sur ce quai.' Un déclic, puis Dorn : 'Il n'y a jamais eu personne. Rentrez.'"],
          ["nova grief", "Ils l'appellent, Ilan. Écoute-les, derrière. Et lui ne les entend déjà plus."],
          ["ilan grief", "Une minute. Une minute de plus, et ils montaient à bord."],
          ["nova", "Tu leur avais dit que le suivant arrivait. C'était vrai."],
          ["ilan sad", "J'ai menti quand même. Je ne le savais pas."],
        ],
        ask: "La bande tourne encore. Ils appellent toujours.",
        answers: [
          {
            name: "Écouter jusqu'au silence",
            text: "Onze minutes.",
            do: { flags: ["tape"], voices: ["caron"], trust: { nova: 1 }, grip: 8 },
            after: [
              [null, "À la fin, une voix de garçon : 'Il fait demi-tour. Il nous a vus, non ? Il nous a forcément vus.'"],
              ["nova grief", "Éteins."],
              ["ilan hard", "Non. Jusqu'au bout."],
            ],
          },
          {
            name: "Emporter la bande chez Dorn",
            text: "Elle doit l'entendre avec toi.",
            do: { flags: ["tape", "shown"], trust: { dorn: 1 } },
            after: [
              ["dorn grief", "J'avais coupé la radio du port, pour ne pas les entendre. Je l'ai rallumée après."],
              ["ilan hard", "Alors vous ne l'avez pas entendu arriver."],
              ["dorn sad", "Non. Il me restait une minute, et je ne le savais pas."],
            ],
          },
          {
            name: "Effacer la bande",
            text: "Personne n'a besoin d'entendre ça. L'emprise d'Algol recule.",
            do: { flags: ["tapeGone"], grip: -20 },
            after: [
              ["nova shock", "Il n'y a pas de copie, Ilan."],
              ["ilan tired", "Personne n'a besoin d'entendre ça."],
              ["nova hard", "Si. Toi."],
            ],
          },
        ],
      },
      camp: {
        name: "Les soixante",
        chart: [19, 48],
        teaser: "Ceux du bac vivent dans un gymnase, sur l'autre rive. Ils veulent te remercier.",
        after: [
          [null, "'C'est vous, le monsieur du quai ! Vous nous avez sauvé la vie !' On te serre la main, on t'offre du café."],
          ["ilan tired", "Vous étiez combien, à bord ?"],
          [null, "'Soixante, d'après vous. On s'est comptés trois fois en arrivant : cinquante-neuf.'"],
          ["nova ask", "Et la petite, dans la cour ? Elle attend toute seule."],
          [null, "'Quelle petite ? Ah, oui. Elle vient tous les matins. Le soir, on l'a oubliée. C'est elle qui nous l'a expliqué.'"],
          ["ilan fear", "Une enfant que tout le monde oublie, tous les soirs."],
        ],
        ask: "Ils sourient. Ils ne voient pas pourquoi tu t'es assis.",
        answers: [
          {
            name: "Demander à la voir",
            text: "Elle doit être dans la cour.",
            do: { flags: ["child"], grip: 6 },
            after: [
              ["nova", "Elle est partie en courant. Elle a laissé un mot, au crayon de couleur."],
              ["ilan fear", "'Je sais qui tu es. Toi non. C'est pas grave, j'ai l'habitude.'"],
            ],
          },
          {
            name: "Accepter leur cadeau",
            text: "Ils ont fait une collecte : soixante cendres.",
            do: { ashes: 60, heal: true },
            after: [
              [null, "Ils applaudissent. Au fond de la salle, une chaise d'enfant est vide."],
              ["nova hard", "Tu les as remerciés. Tu te rends compte ?"],
            ],
          },
          {
            name: "Leur parler des quarante et un",
            text: "Ils ont le droit de savoir à quoi ressemble leur chance.",
            do: { flags: ["toldSixty", "confessed"], trust: { nova: 1 }, voices: ["benali"], grip: -8 },
            after: [
              ["ilan grief", "Il restait quarante et une personnes sur ce quai. Je leur ai menti, et vous les avez oubliées."],
              [null, "Une femme se lève et te tend une liste. 'On a gardé leurs sacs. Il y a des étiquettes dessus.'"],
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
          ["nova", "Un convoi quitte la ville cette nuit. Des noms, qu'on envoie loin d'ici."],
          ["ilan ask", "Les noms de Dorn ?"],
          ["nova hard", "Pas seulement. Tu croyais qu'elle était la seule ? Il y a une tour comme la sienne dans chaque port."],
        ],
        after: [
          ["ilan shock", "Quarante wagons. Un nom de port sur chacun."],
          ["nova", "Tout ce que les tours ont donné aux étoiles. On l'enterre loin des familles."],
          ["ilan ask", "Pourquoi le cacher ?"],
          ["nova angry", "Parce qu'un nom qu'on retrouve, on s'en souvient. Et après, on demande des comptes."],
        ],
        ask: "Le convoi est arrêté au-dessus du vide.",
        gives: { ashes: 30 },
        answers: [
          {
            name: "Ouvrir les wagons",
            text: "Les noms rentreront chez eux, s'ils retrouvent le chemin.",
            do: { flags: ["convoy"], more: 1, trust: { nova: 1, dorn: -1 } },
            after: [
              ["nova smile", "Regarde-moi ça s'envoler. Demain, dans quarante ports, des gens mettront une assiette de plus."],
              ["ilan tender", "Et ils sauront pour qui."],
            ],
          },
          {
            name: "Le laisser passer",
            text: "Au bout du viaduc, il y a une ville entière qui dort. Quatre-vingts cendres.",
            do: { flags: ["passed"], ashes: 80, trust: { dorn: 1 }, grip: 8 },
            after: [
              ["dorn", "Vous l'avez laissé passer."],
              ["ilan tired", "Une ville entière dort, au bout. Je n'ai pas voulu la réveiller."],
              ["dorn sad", "Vous apprenez vite. J'aurais préféré que non."],
            ],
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
    hours: 5,
    opening: [
      ["ilan", "Cinq étoiles annoncées, quatre tombées. Et ce soir, le ciel est vide."],
      ["algol", "Compte mieux. Il en reste une. Tu es assis dedans."],
      ["ilan shock", "La cinquième, c'est toi.", "!4.radio"],
      ["ilan hard", "Nova avait raison. La cinquième, c'est toi.", "4.radio"],
      ["algol", "Je meurs, Ilan, comme les autres. Cette nuit, je tombe."],
      ["algol", "D'ici là, je te laisse tout. Même le ciel sans bord. Personne n'en revient entier."],
      ["ilan angry", "Je ne le suis déjà plus. Et la nuit du bac, qu'est-ce que je t'ai donné ?"],
      ["algol", "C'est resté dans ta maison. Va voir. Ensuite, appelle-moi."],
    ],
    /** What the past brings back by itself. The first event whose condition holds happens. */
    events: [
      {
        when: "!knows",
        lines: [
          ["suri hard", "J'ai demandé à Nova ce qu'elle voulait dire, hier. L'homme qui leur a promis le suivant, c'était toi."],
          ["ilan shock", "J'allais te le dire."],
          ["suri angry", "Tu as eu quatre nuits. Je te l'avais demandé dès la première."],
          ["suri tired", "Je vole ce soir, parce qu'il y a des gens en face. Pour le reste, on verra."],
        ],
        do: { flags: ["exposed"] },
      },
    ],
    places: {
      house: {
        name: "La maison Vesper",
        chart: [22, 76],
        teaser: "La maison où tu as grandi avec Nova. La lumière du couloir est allumée.",
        fight: "house",
        intro: [
          ["ilan tender", "La lumière du couloir. Notre père la laissait toute la nuit, pour qu'on sache qu'il y avait quelqu'un."],
          ["algol", "Il n'y a plus personne. Et elle est allumée."],
        ],
        after: [
          [
            "ilan doubt",
            "Nova est revenue ici. Elle a écrit sur le mur : 'Je ne suis pas restée pour mourir. Je suis restée parce que tu mentais.'",
          ],
          ["algol", "Il y a une suite, plus bas."],
          ["ilan sad", "'Je leur ai dit la vérité, après ton départ. Ils ont dit que tu avais l'air épuisé.'"],
          ["algol", "Tu pleures ?"],
          ["ilan hard", "Je lis."],
        ],
        ask: "L'interrupteur est à ta gauche.",
        gives: { voice: "oriol" },
        answers: [
          {
            name: "Laisser la lumière",
            text: "Il y a peut-être quelqu'un.",
            do: { flags: ["light"], trust: { nova: 1 }, heal: true },
            after: [
              ["algol", "On la voit de très loin, cette lampe. Même moi, je la voyais."],
              ["ilan tender", "Alors quelqu'un d'autre peut la voir aussi."],
            ],
          },
          {
            name: "Éteindre",
            text: "L'emprise d'Algol recule.",
            do: { grip: -25 },
            after: [
              ["ilan sad", "Il n'y a plus personne ici."],
              ["algol", "Si tu le dis."],
            ],
          },
        ],
      },
      water: {
        name: "L'eau",
        chart: [78, 76],
        danger: 3,
        teaser: "À cet endroit, la mer est plate. Ils sont en dessous.",
        fight: "water",
        intro: [
          ["suri", "Leurs voix étaient dans les étoiles. Eux, ils sont restés là, au fond. Les gens des valises."],
          ["suri tender", "Descends tout doucement. On n'entre pas chez les gens en courant."],
        ],
        after: [
          ["suri doubt", "J'en compte quarante, debout au fond, bien rangés. Il y a une place vide au milieu."],
          ["ilan", "C'est celle de Josué. Il a nagé.", "josue"],
          ["ilan hard", "Quelqu'un a quitté la file. J'espère qu'il savait nager.", "!josue"],
          [null, "'Vous nous avez dit d'attendre, monsieur. C'était gentil.'"],
          ["ilan grief", "Ce n'était pas gentil. Je croyais vous mentir."],
          [null, "'On l'avait compris. Vous aviez l'air tellement fatigué.'"],
        ],
        gives: { more: 2, ashes: 40, shard: true },
      },
      microphone: {
        name: "Le micro du port",
        chart: [50, 27],
        teaser: "Il fonctionne encore. Toute la côte peut l'entendre.",
        after: [
          [null, "Le micro est resté branché. Sur l'autre rive, neuf mille personnes peuvent t'entendre."],
          ["ilan", "Elles dorment."],
          ["algol", "Elles dorment bien, même. Grâce à quarante et une personnes dont elles ne savent rien."],
          ["ilan sad", "Je pourrais le leur dire."],
          ["algol", "Tu ne vas quand même pas faire ça maintenant ?"],
        ],
        ask: "Le micro est ouvert.",
        answers: [
          {
            name: "Dire ce que tu as fait",
            text: "Ton nom, le quai, le mensonge, les quarante et un.",
            do: { flags: ["public", "confessed"], trust: { suri: 1, nova: 1 }, grip: -30 },
            after: [
              ["ilan", "Ici Ilan Vesper. La nuit du bac, quarante et une personnes sont restées sur le quai. On vous les a fait oublier."],
              ["ilan grief", "C'est moi qui leur ai dit d'attendre. Je croyais mentir. Le bac est venu, une minute trop tard."],
              ["ilan tender", "Et j'ai une fille. Elle s'appelle Lou. Si vous la croisez ce soir, écrivez-le quelque part.", "lou"],
              [null, "Personne ne répond. Puis, en face, une fenêtre s'allume. Puis dix."],
            ],
          },
          {
            name: "Appeler les Veilleurs en renfort",
            text: "Quatre-vingts cendres, et des vies.",
            do: { ashes: 80, heal: true, trust: { dorn: 1 } },
            after: [
              ["ilan hard", "Ici Vesper. J'ai besoin de monde au-dessus du port."],
              ["dorn", "Ils arrivent. Pour de vrai, cette fois.", "!capella"],
              ["suri", "Dorn ne sait plus qui elle est. C'est moi qui te les envoie.", "capella"],
            ],
          },
          {
            name: "Reposer le micro",
            text: "Les laisser dormir.",
            do: { grip: 15, flags: ["silent"] },
            after: [
              ["algol", "Voilà. Ne réveille personne."],
              ["ilan tired", "Pas ce soir."],
            ],
          },
        ],
      },
      bedroom: {
        name: "La porte du fond",
        chart: [22, 50],
        main: true,
        when: "stub|seat|hand|asked|priced|drawing|candle|child|signal",
        teaser: "Dans le couloir de ta maison, le papier peint fait une bosse. De la taille d'une porte.",
        after: [
          [null, "Sous le papier peint du couloir, il y a une porte. Derrière, une chambre d'enfant. Le lit est fait."],
          ["ilan fear", "Il n'y a jamais eu d'enfant dans cette maison."],
          ["algol", "Regarde le montant de la porte."],
          ["ilan doubt", "Des traits au crayon. Un par anniversaire. Le dernier, c'est sept ans."],
          ["algol", "Elle en a neuf, maintenant."],
          ["ilan shock", "J'ai une fille."],
          ["algol", "Sa mère est partie tôt. Vous étiez trois : Nova, elle et toi."],
          ["ilan angry", "Et tu me l'as prise."],
          ["algol", "Tu voulais voler, pour sauver les quarante et un. Je t'ai demandé un oeil. Tu as dit : prends ce qui pèse le plus."],
          ["algol", "Alors j'ai pris son prénom."],
          ["ilan grief", "Elle est morte ?"],
          ["algol", "Non. Un nom entier efface quelqu'un. Un prénom seul le fait oublier, tous les soirs, par tout le monde."],
        ],
        ask: "Sur l'oreiller, il y a encore un creux.",
        answers: [
          {
            name: "Rends-le-moi",
            text: "Elle prendra autre chose à la place.",
            do: { flags: ["lou"], grip: 25, trust: { nova: 1 } },
            after: [
              ["algol", "Lou."],
              [null, "Ça revient d'un seul coup : son rire, ses dents, sa main qui lâche la tienne."],
              ["ilan grief", "Lou. Ma fille s'appelle Lou. C'est elle que j'oubliais de compter."],
              ["algol", "Elle t'a retrouvé, tu sais, de l'autre côté. Plusieurs fois. Et tous les soirs, tu l'oubliais."],
            ],
          },
          {
            name: "Qu'est-ce que je lui avais dit ?",
            text: "Avant de lui lâcher la main.",
            do: { flags: ["promise"], grip: 10 },
            after: [
              ["ilan sad", "Qu'est-ce que je lui ai dit, avant de lui lâcher la main ?"],
              ["algol", "'Monte. Ne te retourne pas. Je prends le suivant.'"],
              ["ilan grief", "Le même mensonge. À elle aussi."],
            ],
          },
          {
            name: "Recoller le papier peint",
            text: "L'emprise d'Algol recule beaucoup.",
            do: { flags: ["sealed"], grip: -35 },
            after: [
              ["algol", "On était bien, tous les deux."],
              ["ilan angry", "Tais-toi."],
            ],
          },
        ],
      },
      roof: {
        name: "Le toit de la clinique",
        chart: [78, 50],
        teaser: "Suri t'attend là-haut. Elle n'a pas mis sa combinaison de vol.",
        fight: "roof",
        intro: [
          ["suri", "Il en vient encore. Après, il faut que je te dise quelque chose."],
          ["ilan ask", "Dis-le maintenant.", "!lou"],
          ["suri hard", "Après.", "!lou"],
          ["ilan tender", "Moi aussi. J'ai une fille, Suri. Elle s'appelle Lou.", "lou"],
          ["suri smile", "Alors finis cette nuit, et va la chercher.", "lou"],
        ],
        after: [
          ["suri", "J'ai un pacte avec Véga. Ce soir, elle me demande un deuxième prix."],
          ["ilan ask", "C'était quoi, le premier ?"],
          ["suri grief", "Ma mère. Elle était déjà effacée. Véga a pris la place vide, et j'ai cru que je n'avais rien payé.", "awa"],
          ["suri sad", "Quelqu'un que Dorn avait déjà effacé. Véga a pris la place vide, et je ne sais toujours pas qui c'est.", "!awa"],
          ["suri", "Je peux lui rendre ses ailes. Je ne volerai plus. J'aurai une seule vie, comme tout le monde."],
        ],
        ask: "Elle ne demande pas ton avis. Elle attend quand même que tu le donnes.",
        gives: { ashes: 25 },
        answers: [
          {
            name: "Rends-les",
            text: "Tu voleras sans elle.",
            do: { flags: ["freed"], trust: { suri: 2 } },
            after: [
              ["ilan tender", "Rends-les."],
              ["suri smile", "Merci. J'avais peur que tu dises autre chose."],
            ],
          },
          {
            name: "J'ai besoin de toi ce soir",
            text: "C'est vrai aussi. Toutes tes vies reviennent.",
            do: { flags: ["leaned"], trust: { suri: -1 }, heal: true, ashes: 40 },
            after: [["suri tired", "Je sais. C'est toujours vrai, ce que tu demandes. C'est ça qui est fatigant."]],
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
        intro: [
          ["nova", "Il y a une Main là-dessous, une rancune qui ne lâche plus ce qu'elle tient. Je n'ai jamais pu l'ouvrir."],
          ["ilan ask", "Qu'est-ce qu'elle tient ?"],
          ["nova doubt", "Quelque chose à moi."],
        ],
        after: [
          ["ilan shock", "Un billet de bac. Le numéro soixante, à ton nom."],
          ["nova shock", "J'avais une place. Je l'ai donnée."],
          ["ilan ask", "À qui ?"],
          ["nova grief", "Je ne sais plus. C'est ça qui me réveille, la nuit."],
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
    hours: 5,
    opening: [
      [null, "Il fait jour. Des volets qu'on ouvre, des mouettes, une odeur de pain. Port-Sel est plein de monde."],
      ["suri smile", "Tu as dormi tard ! Viens, ma mère a fait à manger."],
      ["ilan doubt", "Ta mère."],
      ["nova smile", "Tu parlais, cette nuit. Tu comptais des gens."],
      ["ilan tired", "J'ai rêvé qu'il n'y avait qu'un seul bac."],
      ["nova wry", "Un seul ? Regarde par la fenêtre. Il y en a deux."],
    ],
    places: {
      table: {
        name: "À table",
        chart: [50, 86],
        first: true,
        main: true,
        teaser: "Awa Kanté a mis la nappe. Tout le monde est là.",
        after: [
          ["awa smile", "Asseyez-vous, monsieur Vesper. Je le disais à tout le monde, sur le quai : ce monsieur ne ment pas."],
          ["ilan shock", "Madame. Vous aviez un manteau bleu."],
          ["awa", "Je l'ai toujours ! Le suivant est arrivé dix minutes après. On était tous rentrés avant l'aube."],
          ["suri smile", "Laisse-le respirer, maman. Mange, Ilan, tu es tout pâle."],
          [null, "Au bout de la table, Josué raconte une histoire à Dorn. Elle rit.", "josue"],
          [null, "Au bout de la table, un vieux monsieur raconte une histoire à Dorn. Elle rit.", "!josue"],
          ["nova wry", "Regardez-le. Il compte encore les gens."],
          ["ilan doubt", "On est six, et il y a sept assiettes."],
          ["awa", "Ah bon ? Reprenez du pain."],
        ],
        ask: "La soupe est chaude. Elle ne refroidit pas.",
        answers: [
          {
            name: "Demander pour qui est la septième",
            text: "Doucement. Ils ont l'air si heureux.",
            do: { flags: ["plate"] },
            after: [
              ["awa", "Pour personne. C'est une habitude."],
              [null, "Tout le monde sourit en même temps, et s'arrête en même temps."],
            ],
          },
          {
            name: "Manger",
            text: "Toutes tes vies reviennent.",
            do: { flags: ["ate"], heal: true, grip: -15 },
            after: [
              ["awa smile", "Vous voyez. Il suffisait d'attendre un peu."],
              ["ilan doubt", "Elle est très bonne. Elle n'a aucun goût."],
            ],
          },
        ],
      },
      noon: {
        name: "Le quai, à midi",
        chart: [20, 70],
        teaser: "Sofiane Bel vend des billets pour l'autre rive. Il y a de la place pour tous.",
        after: [
          [null, "Ils sont tous sur le quai, avec leurs valises. Ils te serrent la main, l'un après l'autre."],
          ["ilan ask", "Vous allez bien ? Tous ?"],
          [null, "'Grâce à vous, monsieur.' Ils le disent ensemble, sur le même ton."],
          ["ilan doubt", "Vous êtes combien ?"],
          [null, "'Cent un', répond le gardien du phare. 'Le compte est bon. Le compte est bon.'"],
        ],
        ask: "Le compte est bon. Il l'a dit deux fois.",
        answers: [
          {
            name: "Recompter",
            text: "Tu l'as déjà fait. Tu avais trouvé autre chose.",
            do: { flags: ["count"] },
            after: [
              ["ilan hard", "Cent un, et ma fille. Il devrait y en avoir cent deux."],
              [null, "Ils se tournent tous vers toi. Aucun ne cligne des yeux."],
            ],
          },
          {
            name: "Prendre un billet",
            text: "Aller simple. Soixante cendres au fond de ta poche.",
            do: { ashes: 60, grip: 5 },
            after: [
              [null, "Le bac fait le tour de la rade et revient au même quai. 'Terminus', dit le pilote. 'Tout le monde monte.'"],
              ["ilan doubt", "On n'est allés nulle part."],
            ],
          },
        ],
      },
      beach: {
        name: "La plage",
        chart: [80, 70],
        teaser: "Midi. Personne n'a d'ombre. Sauf toi.",
        fight: "beach",
        intro: [
          ["ilan doubt", "Il est midi. Les gens n'ont pas d'ombre. Moi, si."],
          [null, "Tu fais un pas. Elle reste où elle est."],
        ],
        after: [
          ["ilan tired", "Elle volait comme moi. Geste pour geste."],
          [null, "Dans le sable, une phrase tracée au doigt : 'Rien de tout ça n'existe. Tu es dans son oeil.'"],
          ["ilan shock", "L'oeil d'Algol. Je ne l'ai pas arrêtée. Elle m'a endormi.", "!called"],
          ["ilan tired", "Son oeil. Elle me l'a dit, et je suis encore là.", "called"],
        ],
        gives: { shard: true, ashes: 40 },
      },
      checkup: {
        name: "La clinique, ouverte",
        chart: [20, 43],
        teaser: "Suri a repris son service. Elle tient à examiner ton oeil.",
        after: [
          ["suri smile", "Ton oeil va très bien. Les deux, même. Tu vois ? Il n'y a jamais rien eu."],
          ["ilan ask", "Et Algol ?"],
          ["suri doubt", "Qui ça ?"],
          ["ilan doubt", "Ta mère, elle s'appelle comment ?"],
          ["suri smile", "Maman."],
          [null, "Dans ta tête, plus personne ne répond. Tu avais oublié ce que ça fait."],
        ],
        ask: "Le silence est très confortable.",
        answers: [
          {
            name: "L'appeler quand même",
            text: "Tu n'en reviens pas de le faire.",
            do: { flags: ["called"], grip: 12 },
            after: [
              ["ilan hard", "Algol. Je sais que c'est toi. Où est-ce qu'on est ?", "!6.beach"],
              ["algol", "Pas si fort. Dans mon oeil. Je tiens la paupière fermée, et c'est lourd.", "!6.beach"],
              ["ilan hard", "Algol. Je sais que je suis dans ton oeil. Réponds.", "6.beach"],
              ["algol", "Pas si fort. Je tiens la paupière fermée, et c'est lourd.", "6.beach"],
              ["ilan ask", "Pourquoi ?"],
              ["algol", "Tu étais tellement fatigué. J'ai pensé que ça te ferait plaisir."],
            ],
          },
          {
            name: "Profiter du silence",
            text: "L'emprise tombe presque à rien.",
            do: { flags: ["quiet"], grip: -60 },
            after: [
              ["suri tender", "Repose-toi. Tu l'as bien mérité."],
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
          [null, "Une maîtresse emmène sa classe à la mer. Ils sont vingt-trois. Une vingt-quatrième suit, un peu en retrait."],
          ["child", "Quand la maîtresse se retourne, tout s'arrête. Toi aussi, sinon elle te voit."],
        ],
        after: [
          ["child ask", "Tu me vois, toi ?"],
          ["ilan tender", "Bien sûr que je te vois."],
          ["child", "Les autres, c'est seulement le matin. Le soir, ils ont oublié."],
          ["ilan doubt", "Ce gilet orange est beaucoup trop grand pour toi."],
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
              ["child smile", "Ah. Ça fait drôle. Personne ne me l'avait dit en face, depuis le bac.", "lou"],
              ["ilan grief", "Je ne le retrouve pas.", "!lou"],
              ["child", "C'est pas grave. Cherche. Moi, j'écris tout en attendant.", "!lou"],
            ],
          },
          {
            name: "Tu attends quelqu'un ?",
            text: "Elle a l'air d'attendre.",
            do: { flags: ["met", "waiting"] },
            after: [
              ["child", "Le suivant. On m'a dit qu'il arrivait."],
              ["ilan grief", "C'est moi qui te l'ai dit."],
              ["child doubt", "Oui. Alors, tu l'as pris ?"],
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
          ["ilan doubt", "Cette route sort de la ville, elle monte, elle tourne, et elle revient au port."],
          ["ilan hard", "On recommence. Tout droit."],
          [null, "Après le dernier virage, les immeubles n'ont plus de murs. Seulement des traits."],
        ],
        after: [
          ["ilan shock", "Le dessin s'arrête ici. Dessous, c'est du papier."],
          ["ilan doubt", "Il y a une note dans la marge, au crayon de couleur : 'Ici, il a compris.'"],
          ["ilan ask", "Qui écrit ça ? Qui raconte tout ça ?"],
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
          ["awa sad", "Vous n'allez pas repartir déjà ? Il reste de tout."],
          ["ilan doubt", "Vous savez que ce n'est pas vrai."],
          ["nova tired", "Oui. Et alors ? Reste. Pour une fois, reste."],
          ["algol", "La journée peut durer aussi longtemps que tu voudras, Ilan. Je la tiens."],
          ["ilan ask", "Et dehors ?"],
          ["algol", "Il fera nuit, et tu ne le sauras pas."],
        ],
        ask: "Si tu t'assieds, l'histoire s'arrête ici.",
        answers: [
          {
            name: "Rester debout",
            text: "Quelqu'un attend, de l'autre côté. Toutes tes vies reviennent.",
            do: { flags: ["stood"], heal: true, grip: -10 },
            after: [
              ["awa tender", "Alors emportez au moins du pain, monsieur."],
              [null, "Dehors, il ne restera rien du pain. Tu gardes le geste."],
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
      ["algol", "Voilà ce que j'ai vu. Tu peux leur parler, et aller d'une heure à l'autre. Mais ça finira pareil."],
      ["ilan sad", "Cent deux personnes, avec ma fille. Et un homme en gilet orange, qui les compte."],
      ["algol", "Regarde comme il est seul."],
      ["ilan hard", "Je le déteste."],
      ["algol", "Je sais. C'est ça qui tient cette nuit fermée."],
    ],
    places: {
      queue: {
        name: "La file d'attente",
        chart: [50, 84],
        first: true,
        main: true,
        teaser: "Ils sont encore vivants. Ils attendent leur tour, bien rangés.",
        fight: "queue",
        intro: [
          ["ilan shock", "Suri ? Comment tu es entrée ici ?"],
          ["suri", "Par le même oeil que toi. Tu ne répondais plus.", "!freed"],
          ["suri", "Par le même oeil que toi. Véga m'a accordé un dernier vol.", "freed"],
          ["suri grief", "Ma mère est là. Ilan, je la vois.", "awa"],
          ["suri fear", "Cette dame, au manteau bleu. Je la connais. Ilan, je la connais.", "!awa"],
          ["algol", "Les rancunes arrivent. Elles étaient déjà là, ce soir-là. Personne ne les avait vues."],
        ],
        after: [
          [null, "La dame te touche la manche. Un manteau bleu, une boîte à couture sous le bras."],
          ["awa ask", "Pardon, monsieur. J'attends ma fille, elle est de garde à la clinique. Le bac part déjà ?"],
          ["suri shock", "La clinique. Ilan, c'est moi qu'elle attend. C'est ma mère.", "!awa"],
          ["ilan grief", "Il est plein, madame."],
          ["awa doubt", "Il y en a un autre, après ? Vous êtes sûr ?"],
        ],
        ask: "Cette fois, que réponds-tu ?",
        answers: [
          {
            name: "Oui, madame. Il arrive",
            text: "C'est vrai, cette fois. Tu le sais, maintenant.",
            do: { flags: ["again"] },
            after: [
              ["awa smile", "Alors j'attends. Merci, monsieur. On est plus tranquille quand on sait."],
              ["suri grief", "Regarde sa main, sur le banc. Elle me garde une place."],
            ],
          },
          {
            name: "Je ne sais pas",
            text: "C'est ce que tu aurais dû répondre.",
            do: { flags: ["confessed", "honest"], trust: { suri: 1 }, grip: -20 },
            after: [
              ["awa doubt", "Ah."],
              ["awa tender", "Merci. On va attendre quand même. Mais on va s'asseoir."],
              ["suri grief", "Regarde sa main, sur le banc. Elle me garde une place."],
            ],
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
        teaser: "Cinquante-neuf personnes à bord. Il reste une place, et elle est à Nova.",
        after: [
          [null, "Cinquante-neuf personnes à bord. Nova, celle de cette nuit-là, met son billet dans la main d'une enfant de sept ans."],
          ["nova tender", "Tiens, puce. Moi, j'ai le mal de mer."],
          ["child ask", "Et papa, il monte ?"],
          ["nova", "Après. C'est lui qui compte les gens."],
          [null, "L'homme en gilet orange s'accroupit. Il lui met son gilet et le ferme jusqu'au menton."],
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
              ["ilan grief", "Oui. Mais j'arrive."],
            ],
          },
          {
            name: "Marcher à côté d'elle",
            text: "Jusqu'à la dernière planche.",
            do: { flags: ["lou"], grip: 15 },
            after: [
              [null, "Elle compte ses pas. Au soixantième, elle dit : 'Lou Vesper, présente', et elle saute à bord."],
              ["ilan grief", "Lou."],
              ["algol", "Elle compte tout le temps, elle aussi."],
            ],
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
        teaser: "Un moteur, au large. Tu connais ce bruit. Tu l'as attendu toute ta vie.",
        fight: "second",
        intro: [
          [null, "À quatre heures cinq, un petit vaisseau d'os tombe dans la rade. C'est le tien."],
          ["ilan grief", "J'étais là-haut. J'essayais."],
          ["algol", "Tu as tenu deux heures, tout seul. Personne n'avait jamais tenu deux heures."],
          ["ilan shock", "Écoute. Un moteur."],
        ],
        after: [
          [null, "Le bac est à deux cents mètres. Un garçon baisse ses jumelles : 'Il arrive ! Monsieur, il arrive !'"],
          ["ilan grief", "Quatre heures dix."],
          [null, "Quatre heures onze. Le pilote cligne des yeux. Pour lui, d'un coup, le quai est vide."],
          ["ilan fear", "Il s'en va. Ils crient, et il ne les entend pas."],
        ],
        ask: "Il commence à tourner. Dans deux minutes, il sera trop loin.",
        answers: [
          {
            name: "Allumer tes phares",
            text: "Trois coups brefs, une pause.",
            need: "signal|light|candle",
            do: { flags: ["seen"], trust: { nova: 1 }, voices: ["bel"] },
            after: [
              ["ilan hard", "Trois coups, une pause. Trois coups. Regarde-moi."],
              [null, "Le pilote ne voit personne. Mais il voit une lumière. Il coupe le moteur, et il attend."],
            ],
          },
          {
            name: "Monter à bord du bac",
            text: "Pour voir ce qu'il a vu.",
            do: { flags: ["aboard"], voices: ["bel"], grip: 5 },
            after: [
              [null, "De là, le quai est vraiment vide. Quarante et une valises, et la pluie dessus."],
              ["ilan sad", "Il pleure, et il ne sait pas pourquoi."],
            ],
          },
          {
            name: "Le laisser partir",
            text: "Il ne t'entendra pas. Quarante cendres d'écume.",
            do: { ashes: 40, grip: 8 },
            after: [[null, "'Il nous a vus, non ?' demande le garçon. 'Il nous a forcément vus.'"]],
          },
        ],
      },
      ledger: {
        name: "La tour, quatre heures onze",
        chart: [50, 32],
        teaser: "Une femme seule, un livre, un stylo. Une étoile au-dessus de neuf mille personnes.",
        fight: "ledger",
        intro: [
          [null, "La tour, quatre heures dix. Une femme seule, un livre, un stylo. À la fenêtre, une étoile."],
          ["dorn shock", "Vesper ? Je viens de vous voir tomber."],
          ["ilan hard", "Attendez une minute, commandante."],
          ["dorn tired", "C'est tout ce qu'il me reste."],
        ],
        after: [
          ["ilan", "Un bac arrive. Il est à deux cents mètres."],
          ["dorn grief", "Et l'étoile touche l'eau dans une minute. Neuf mille personnes. Il me faut quarante et un noms."],
          ["dorn doubt", "Ou un seul, qui pèse autant."],
          [null, "Sa main tremble. Elle a déjà écrit la première lettre."],
        ],
        ask: "Tu sais comment ça finit. Elle, pas encore.",
        answers: [
          {
            name: "Lui proposer le tien",
            text: "Vesper. Ça devrait suffire.",
            do: { flags: ["offered"], trust: { dorn: 2 }, grip: 10 },
            after: [
              ["ilan", "Prenez le mien. Vesper. Ilan."],
              ["dorn tender", "Vous ne pouvez pas le donner ici. Cette nuit est déjà finie. Mais gardez l'idée."],
              ["algol", "Non. Ne garde pas l'idée."],
            ],
          },
          {
            name: "Lui prendre le stylo",
            text: "Pour voir ce que fait une nuit sans prix.",
            do: { flags: ["pen"], trust: { nova: 1, dorn: -1 } },
            after: [
              ["dorn angry", "Et maintenant ? Regardez-la descendre, et dites-moi ce que vous faites."],
              ["ilan grief", "Je ne sais pas."],
              ["dorn sad", "Moi non plus, je ne savais pas. J'aurais voulu que quelqu'un le voie."],
            ],
          },
          {
            name: "Rester à côté d'elle",
            text: "Elle était seule, elle aussi.",
            do: { flags: ["witness"], trust: { dorn: 1 }, heal: true },
            after: [
              ["dorn", "Lisez-les avec moi, alors. Qu'on soit deux à les avoir lus."],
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
