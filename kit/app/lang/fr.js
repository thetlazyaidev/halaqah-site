// French (Français): the site's screens. Written and read through a second time by the AI translator, NOT by a
// native speaker. French as it is read in France, Belgium, Canada and North Africa alike: no slang, no regional words.
// How it works: app/js/i18n.js. Each line is 'the English, exactly as in the code': 'the French'. {name}, {n}, {code} and {place}
// stay as they are: the site puts a name or a number there. tools/lang-check.js says what is missing or no longer used.
// Never put Qur'an, hadith or du'a wording here, nor 'Jazakum Allahu khayran' or the teacher's own words: they are never translated.
// Typography: the apostrophe is always the typographic ’ (no escaping needed); a no-break space (U+00A0) stands before ? ! : ;
// so that the mark never starts a line.
// Words used throughout (keep them the same everywhere):
//   team = équipe · teacher = enseignant · student = élève · lesson = leçon · code = code · big screen = grand écran
//   join = rejoindre · halaqah = halaqa · garden = jardin · phone = téléphone · points = points · buzz = vibration (vibreur)
//   "you": vous, always (a phone usually belongs to a whole team; it also reads well for one person). Buttons: the infinitive.
//   question = question · answer = réponse · clue = indice · guess = proposition · lock in = Valider · board = tableau
//   group = groupe · tile = pièce · mosaic = mosaïque · slide = diapositive · the Buzzer round's button = Buzzer (not
//   "vibration": that is the phone's buzz)
//   A team's name is put in as "Équipe qui joue : {name}", "Prochain choix : {name}" or "par {name}", so that no elision
//   (de/d’) and no agreement depends on a name the team typed. Places are "à la 1re place", agreeing with "place".
// Least sure:
//   'Buzzed': 'Buzzé' (an everyday game-show word, not a dictionary one).
//   'Top Answers': 'Réponses les plus citées' (no settled French name for this game).
//   'Join code': 'Code d’accès'; 'Fill in the blank': 'Texte à trous' (the school name for it).
//   'Listen for': 'À bien écouter' (a label above what to listen for).
//   'Gold' as a group name: 'Or' ("le groupe Or").
export const dir = 'ltr';
// French: one form for 0 and 1 ("0 équipe", "1 équipe"), another from 2 ("2 équipes").
export const plural = n => (n < 2 ? 0 : 1);
// Headings for the checking page: [heading, the first sentence under it].
export const screens = [
  ['Choosing a language', 'Language'],
  ['The start page', 'Enter the code on the big screen'],
  ['A team phone: choosing a name', 'Set up your team'],
  ['A team phone: waiting for the start', 'You are in'],
  ['A team phone: asking the teacher', 'Ask a question'],
  ['A team phone: the end', 'Leaderboard'],
  ['On every page: the connection', 'No connection. Stay on this page: it carries on by itself.'],
  ['A team phone: a question', 'Multiple choice'],
  ['A team phone: slides and Memorise', 'Listen along.'],
  ['A team phone: the answer', 'Correct'],
  ['A team phone: Top Answers', 'You found {n} of {all}'],
  ['A team phone: the Question Board', 'Question Board'],
  ['A team phone: the Buzzer round', 'Get ready to buzz'],
  ['A team phone: the teacher\'s tools', 'Picking a team'],
  ['A team phone: play together', 'Our mosaic: {n} of {all} tiles'],
];
export const words = {
  // choosing a language
  'Language': 'Langue',
  'Close': 'Fermer',

  // the start page
  'Enter the code on the big screen': 'Entrez le code affiché sur le grand écran',
  'Join code': 'Code d’accès',
  'CODE': 'CODE',
  'Join': 'Rejoindre',
  'Type the five-letter code from the big screen.': 'Tapez le code de cinq lettres affiché sur le grand écran.',
  'Could not check that code. Check the internet connection and try again.': 'Impossible de vérifier ce code. Vérifiez la connexion Internet et réessayez.',
  'No halaqah is using that code right now.': 'Aucune halaqa n’utilise ce code en ce moment.',
  'Sign in': 'Se connecter',
  'Students and teachers': 'Élèves et enseignants',
  'Teacher dashboard': 'Espace enseignant',
  'My garden': 'Mon jardin',
  'Open as the big screen': 'Ouvrir comme grand écran',
  'Sign out ({name})': 'Se déconnecter ({name})',
  'Sign out': 'Se déconnecter',

  // a team phone: choosing a name
  'Set up your team': 'Créez votre équipe',
  'Join in': 'Participer',
  'Team name': 'Nom de l’équipe',
  'Your name': 'Votre nom',
  'Agree on a name together': 'Choisissez un nom ensemble',
  'Emblem': 'Emblème',
  'Colour': 'Couleur',
  'Colour {n}': 'Couleur {n}',
  'Type a team name.': 'Tapez un nom d’équipe.',
  'Type your name.': 'Tapez votre nom.',
  'No halaqah is using the code {code}': 'Aucune halaqa n’utilise le code {code}',
  'Try another code': 'Essayer un autre code',
  'Sign in to your student page on this phone, and coming to the halaqah brings a rose bush to your garden.': 'Connectez-vous à votre page d’élève sur ce téléphone : votre venue à la halaqa fera pousser un rosier dans votre jardin.',
  'You are checked in: a rose bush for coming to the halaqah is waiting in your garden.': 'Votre présence est enregistrée : un rosier vous attend dans votre jardin pour votre venue à la halaqa.',
  'My team already has a phone': 'Mon équipe a déjà un téléphone',
  'Your check-in could not be saved yet.': 'Votre présence n’a pas encore pu être enregistrée.',
  'Try again': 'Réessayer',
  'You are checked in': 'Présence enregistrée',
  'Put your phone away and enjoy the halaqah. A rose bush for coming is waiting in your garden.': 'Rangez votre téléphone et profitez de la halaqa. Un rosier vous attend dans votre jardin pour votre venue.',
  'Set up a team on this phone instead': 'Créer plutôt une équipe sur ce téléphone',

  // a team phone: waiting for the start
  'You are in': 'Vous êtes dans la partie',
  'Your name will show on the big screen once the teacher approves it.': 'Votre nom s’affichera sur le grand écran dès que l’enseignant l’aura approuvé.',
  'Watch the big screen. The halaqah will start soon.': 'Regardez le grand écran. La halaqa va bientôt commencer.',
  '{n} team in so far|{n} teams in so far': ['{n} équipe inscrite pour l’instant', '{n} équipes inscrites pour l’instant'],
  '{n} in so far': 'Participants pour l’instant : {n}',
  'Big screen': 'Grand écran',
  'Your phone can rest.': 'Votre téléphone peut se reposer.',
  'Buzz on': 'Vibreur activé',
  'Buzz off': 'Vibreur désactivé',
  'Stop this phone buzzing': 'Arrêter les vibrations de ce téléphone',
  'Let this phone buzz again': 'Réactiver les vibrations de ce téléphone',

  // a team phone: asking the teacher
  'Ask a question': 'Poser une question',
  'Only the teacher sees this, and your team’s name is not shown with it.': 'Seul l’enseignant la verra, et le nom de votre équipe n’y apparaîtra pas.',
  'Type your question': 'Tapez votre question',
  'Cancel': 'Annuler',
  'Send': 'Envoyer',
  'Sent to the teacher': 'Envoyée à l’enseignant',
  'That was not sent. Try again.': 'L’envoi a échoué. Réessayez.',

  // a team phone: the end (the closing words themselves are the teacher's and are never translated)
  'Leaderboard': 'Classement',
  'You are {place}': 'Vous êtes à la {place} place',
  'You finished {place} with {n} points.': 'Vous terminez à la {place} place avec {n} points.',
  '1st': '1re',
  '2nd': '2e',
  '3rd': '3e',
  '{n}th': '{n}e',

  // on every page: the connection
  'No connection. Stay on this page: it carries on by itself.': 'Pas de connexion. Restez sur cette page : elle reprendra d’elle-même.',
  'Connected again': 'Connexion rétablie',
  'This page could not load': 'Cette page n’a pas pu s’afficher',
  'Check the internet connection, then try again.': 'Vérifiez la connexion Internet, puis réessayez.',
  'Back to the start': 'Retour à l’accueil',
  'Could not connect': 'Connexion impossible',

  // a team phone: a question
  'Multiple choice': 'Choix multiple',
  'True or false': 'Vrai ou faux',
  'Fill in the blank': 'Texte à trous',
  'Matching': 'Associations',
  'Put in order': 'Remettre dans l’ordre',
  'Closest guess': 'Estimation la plus proche',
  'Short answer': 'Réponse courte',
  'Poll': 'Sondage',
  'Top Answers': 'Réponses les plus citées',
  'Word cloud': 'Nuage de mots',
  'Clue by clue': 'Indice par indice',
  'Find it on the picture': 'À trouver sur l’image',
  'Get ready.': 'Préparez-vous.',
  'Get ready. Read the question together.': 'Préparez-vous. Lisez la question ensemble.',
  'Think it over: answers open in {n}': 'Réfléchissez : les réponses s’ouvrent dans {n} s',
  'Talk it over with your team: answers open in {n}': 'Discutez-en en équipe : les réponses s’ouvrent dans {n} s',
  'True': 'Vrai',
  'False': 'Faux',
  'Choose an answer': 'Choisissez une réponse',
  'Lock in': 'Valider',
  'Opens soon': 'Bientôt ouvert',
  'Tap one on the left, then its match on the right.': 'Touchez un élément à gauche, puis celui qui lui correspond à droite.',
  'Match all {n}': 'Associez les {n} éléments',
  'Tap them in order, first to last. Tap one again to take it back.': 'Touchez-les dans l’ordre, du premier au dernier. Touchez-en un de nouveau pour le retirer.',
  '{n} of {all} placed': '{n} sur {all} placés',
  'Your number': 'Votre nombre',
  'Write your answer together': 'Écrivez votre réponse ensemble',
  'Type the missing word': 'Tapez le mot manquant',
  'Your guess for this clue': 'Votre proposition pour cet indice',
  '{n} answer is hidden on the board.|{n} answers are hidden on the board.': ['{n} réponse est cachée sur le tableau.', '{n} réponses sont cachées sur le tableau.'],
  'Your team has {n} guess.|Your team has {n} guesses.': ['Votre équipe a droit à {n} proposition.', 'Votre équipe a droit à {n} propositions.'],
  'Guess {n}': 'Proposition {n}',
  'Lock in {n} of {all}': 'Valider ({n} sur {all})',
  'Up to {n} words or short phrases. The teacher chooses which go on the big screen.': 'Jusqu’à {n} mots ou courtes expressions. L’enseignant choisit ceux qui s’affichent sur le grand écran.',
  'Word {n}': 'Mot {n}',
  'Word {n} (if you like)': 'Mot {n} (facultatif)',
  'Send the word|Send {n} words': ['Envoyer le mot', 'Envoyer les {n} mots'],
  'Type a word': 'Tapez un mot',
  'Right now a right answer is worth {n} points.': 'En ce moment, une bonne réponse vaut {n} points.',
  'You can try once with every clue: guess now, or wait for the next one.': 'Vous avez un essai par indice : faites une proposition maintenant, ou attendez le suivant.',
  'The picture of this question': 'L’image de cette question',
  'Make the picture bigger': 'Agrandir l’image',
  'Make the picture smaller': 'Réduire l’image',
  'Tap the picture': 'Touchez l’image',
  'Lock in this place': 'Valider cet endroit',
  'Locked in': 'Validé',
  'Answer coming up.': 'La réponse arrive.',
  'Time is up': 'Temps écoulé',
  'What you had was sent for you. Answer on the big screen.': 'Ce que vous aviez écrit a été envoyé automatiquement. La réponse est sur le grand écran.',
  'Sent': 'Envoyé',
  'Words soon on the big screen.': 'Les mots arrivent bientôt sur le grand écran.',
  'See the big screen.': 'Regardez le grand écran.',
  'You have it, on the very first clue!': 'Trouvé, dès le premier indice !',
  'You have it!': 'Trouvé !',
  'Keep it secret. The others are still guessing.': 'Gardez le secret. Les autres cherchent encore.',
  'Not this one': 'Ce n’est pas ça',
  'You can try again when the next clue comes.': 'Vous pourrez réessayer au prochain indice.',
  'That was the last clue. Answer on the big screen.': 'C’était le dernier indice. La réponse est sur le grand écran.',

  // a team phone: slides and memorise
  'Listen along.': 'Écoutez et suivez.',
  'Listen for': 'À bien écouter',
  'Show the slides here': 'Afficher les diapositives ici',
  'Hide the slides': 'Masquer les diapositives',
  'Show the words here': 'Afficher les mots ici',
  'Hide the words': 'Masquer les mots',
  'Let\'s recite together': 'Récitons ensemble',
  'Look at the big screen and say the words with everyone. When a word is covered, fill it in from memory.': 'Regardez le grand écran et dites les mots avec tout le monde. Quand un mot est caché, retrouvez-le de mémoire.',
  'Learn by heart': 'Apprendre par cœur',
  'Recite together': 'Réciter ensemble',
  'All words showing': 'Tous les mots visibles',
  'A quarter covered': 'Un quart caché',
  'Half covered': 'La moitié cachée',
  'Three quarters covered': 'Les trois quarts cachés',
  'Every word covered': 'Tous les mots cachés',

  // a team phone: the answer
  'Correct': 'Bonne réponse',
  'Not this time': 'Pas cette fois',
  'No answer sent': 'Aucune réponse envoyée',
  'The answer was: {answer}': 'La réponse était : {answer}',
  'The answer was {answer}.': 'La réponse était {answer}.',
  '+{n} point|+{n} points': ['+{n} point', '+{n} points'],
  'On the very first clue!': 'Dès le premier indice !',
  'The team that picked was right too, so you get half': 'L’équipe qui a choisi a trouvé aussi : vous gagnez la moitié des points',
  'The team that picked missed it, so you get them all': 'L’équipe qui a choisi s’est trompée : vous gagnez tous les points',
  'All correct': 'Tout est bon',
  '{n} of {all} right': 'Justes : {n} sur {all}',
  'Answer on the big screen.': 'La réponse est sur le grand écran.',
  'Closest!': 'Réponse la plus proche !',
  'Not the closest': 'Pas la réponse la plus proche',
  'You found it!': 'Trouvé !',
  'Very near': 'Tout près',
  'The teacher picked out your answer.': 'L’enseignant a retenu votre réponse.',
  'Answer sent': 'Réponse envoyée',
  'Answers are closed': 'Les réponses sont closes',
  'Thank you for taking part.': 'Merci d’avoir participé.',
  'Thank you for your words': 'Merci pour vos mots',
  'Words are closed': 'L’envoi des mots est terminé',
  'How the room voted': 'Le vote de la salle',
  'Your vote': 'Votre vote',

  // a team phone: Top Answers
  'You found {n} of {all}': 'Vous en avez trouvé {n} sur {all}',
  '{n} found so far': 'Trouvées pour l’instant : {n}',
  'None of your guesses were on the board': 'Aucune de vos propositions n’était sur le tableau',
  'Guessing is closed': 'Les propositions sont closes',
  'The answers are being turned over': 'On dévoile les réponses',
  'Not turned over yet': 'Pas encore dévoilée',
  '{n} on the board': 'Réponses au tableau : {n}',
  'Taking turns: this round is played out loud. Your turn will show here.': 'Chacun son tour : cette manche se joue à voix haute. Votre tour s’affichera ici.',
  'Your turn!': 'À vous !',
  'Agree on a guess together, then say it out loud to the teacher.': 'Mettez-vous d’accord sur une proposition, puis dites-la à voix haute à l’enseignant.',
  'Sitting out this board': 'Vous ne jouez plus sur ce tableau',
  '{n} misses.': '{n} erreurs.',
  'Listen in: the other teams are still guessing.': 'Écoutez : les autres équipes cherchent encore.',
  'The answers are being turned over.': 'On dévoile les réponses.',
  '{name}’s turn': 'Équipe qui joue : {name}',
  'Listen in': 'Écoutez',
  'Listen in, and get your next guess ready.': 'Écoutez, et préparez votre prochaine proposition.',
  'Your team has {n} of {all} misses.': 'Erreurs de votre équipe : {n} sur {all}.',
  'Next team': 'Équipe suivante',

  // a team phone: the Question Board
  'Question Board': 'Tableau des questions',
  'Every question has been played': 'Toutes les questions ont été jouées',
  'Your pick!': 'À vous de choisir !',
  '{name} picks next.': 'Prochain choix : {name}.',
  'Category {n}': 'Catégorie {n}',
  'Played': 'Jouée',
  '{n} point|{n} points': ['{n} point', '{n} points'],
  'Your pick: {n} points if you are right.': 'Votre choix : {n} points si vous trouvez.',
  'The other team': 'L’autre équipe',
  '{name} picked this one. A right answer gives you {half} points, or all {all} if they miss it.': 'Cette question a été choisie par {name}. Une bonne réponse vous rapporte {half} points, ou les {all} si l’autre équipe se trompe.',

  // a team phone: the Buzzer round
  'Get ready to buzz': 'Préparez-vous à buzzer',
  'Listen to the question. The button appears when the teacher opens the buzzers.': 'Écoutez la question. Le bouton apparaît quand l’enseignant ouvre les buzzers.',
  'Get ready. The button appears when the teacher opens the buzzers.': 'Préparez-vous. Le bouton apparaît quand l’enseignant ouvre les buzzers.',
  'Question {n}': 'Question {n}',
  'Question {n} of {all}': 'Question {n} sur {all}',
  'Buzz': 'Buzzer',
  'Buzzed': 'Buzzé',
  'Know it? Be the first to press.': 'Vous connaissez la réponse ? Appuyez avant les autres.',
  'Sent.': 'Envoyé.',
  'That did not go through. Press again.': 'Cela n’a pas fonctionné. Appuyez de nouveau.',
  'Sit this one out': 'Vous passez cette question',
  'You have had your go at this question. You are back in for the next one.': 'Vous avez déjà tenté votre chance sur cette question. Vous rejouez à la suivante.',
  'Your team has had its go at this question. You are back in for the next one.': 'Votre équipe a déjà tenté sa chance sur cette question. Vous rejouez à la suivante.',
  'You are in first!': 'Vous avez appuyé en premier !',
  'Say your answer out loud to the teacher.': 'Dites votre réponse à voix haute à l’enseignant.',
  'Another team': 'Une autre équipe',
  '{name} got in first': '{name} a appuyé en premier',
  'Just ahead of you.': 'Juste avant vous.',
  'Listen to their answer. If it is wrong, the buzzers open again.': 'Écoutez leur réponse. Si elle est fausse, les buzzers se rouvrent.',
  'Right!': 'Exact !',
  '{name} got it': '{name} a trouvé',
  'The answer: {answer}': 'La réponse : {answer}',
  'No one got this one': 'Personne n’a trouvé',
  'Round over': 'Manche terminée',
  'You got {n} right: +{p} points.': 'Bonnes réponses : {n}, soit +{p} points.',
  'Your team got {n} right: +{p} points.': 'Bonnes réponses de votre équipe : {n}, soit +{p} points.',
  'Results on the big screen.': 'Les résultats sont sur le grand écran.',

  // a team phone: the teacher's tools
  'Picking a team': 'Tirage d’une équipe',
  'Your team is up': 'Votre équipe est choisie',
  'Eyes on the teacher.': 'Regardez l’enseignant.',
  '{name} is up': 'Équipe choisie : {name}',
  'New team': 'Nouvelle équipe',
  'Countdown': 'Compte à rebours',
  'Paused': 'En pause',
  'Picking one': 'Tirage en cours',
  'Picking a number': 'Tirage d’un nombre',
  'Picked': 'Tiré au sort',
  'One of {n}': 'Un parmi {n}',
  'The number is': 'Le nombre est',
  'From 1 to {n}': 'De 1 à {n}',
  'Your groups': 'Vos groupes',
  'You are in the {name} group': 'Vous êtes dans le groupe {name}',
  'Ask the teacher which group to join.': 'Demandez à l’enseignant quel groupe rejoindre.',
  'No one yet': 'Personne pour l’instant',
  'Green': 'Vert',
  'Blue': 'Bleu',
  'Red': 'Rouge',
  'Gold': 'Or',
  'Purple': 'Violet',
  'Teal': 'Turquoise',

  // a team phone: play together (the mosaic)
  'Our mosaic: {n} of {all} tiles': 'Notre mosaïque : {n} sur {all} pièces',
  'Mosaic: {n} of {all} tiles': 'Mosaïque : {n} sur {all} pièces',
  'Every point any team earns lays another tile. Eyes up.': 'Chaque point gagné par une équipe pose une nouvelle pièce. Regardez le grand écran.',
  'The mosaic is complete. Points from now on inlay it with gold.': 'La mosaïque est complète. Désormais, chaque point l’incruste d’or.',
  'Together you completed the mosaic: all {n} tiles.': 'Ensemble, vous avez complété la mosaïque : les {n} pièces.',
  'Together you laid {n} of {all} tiles.': 'Ensemble, vous avez posé {n} des {all} pièces.',

  // ---------- added (the big screen in one language per halaqah, and sentences that came with three merged branches) ----------
  // The translator's own notes on these lines:
  // French (Français): the base sentences ADDED (the big screen's fixed words, the Buzzer round, the mosaic, the
  // page turner, the way back, a student's lesson as the teacher reads it, the big screen's language). The lead puts them at the
  // end of `words` in app/lang/fr.js. Most of these are shown on the BIG SCREEN, read by a whole room from far away: short and plain.
  // Written by the AI translator and read through a second time by it, every line beside its English; not by a
  // native speaker. Typography as in fr.js: the apostrophe is the typographic ’; a no-break space (U+00A0) stands before ? ! : ;
  // Plural forms as fr.js plural(n): 0 and 1 take the first, 2 and more the second.
  // Words used throughout (as fr.js, fr-class.js and fr-lead.js): team = équipe · question = question · answer = réponse
  //   clue = indice · guess = proposition (Closest guess = Estimation la plus proche) · lock in = valider · board = tableau
  //   tile = pièce · lay (a tile) = poser · inlay with gold = incruster d’or · mosaic = mosaïque · Buzzer round = Manche Buzzer
  //   the buzzers = les buzzers · round = manche · join = rejoindre · code = code · big screen = grand écran · halaqah = halaqa
  //   season = saison · start page = page d’accueil · slide = diapositive · part = partie · Back = Retour · Qur’an = Coran
  //   "you": vous. A team's {name} stands after a colon, after "par", or as in fr-lead.js ("Au tour de {name} de choisir").
  //   Lines with the same English as fr-class.js / fr-lead.js keep their translation there.
  // Least sure:
  //   'Well tried, everyone.': 'Bel effort, tout le monde.'
  //   '{n} right': 'Justes : {n}' (a team's count of right answers on the results).
  //   'Only where it is from. The teacher adds the words from a source.': 'Référence seule. L’enseignant ajoute le texte depuis une source.'
  //   'More of this page': 'Suite de cette page'; 'Larger letters': 'Texte plus grand'.
  //   'Every team is out of turns on this board': 'Plus aucune équipe ne peut jouer sur ce tableau'.
  //   'The team got it all right!': 'L’équipe a tout trouvé !' (and the other "got it all right" lines).
  // Read through a second time by the translator, every line beside its English (PLAN.md decision 14). Buzzer round = Manche
  // Buzzer, the buzzers = les buzzers (as in fr-lead.js); tile = pièce; lock in = valider.

  // the Buzzer round on the big screen (app/js/buzzer.js)
  'Buzzer round': 'Manche Buzzer',
  'Team': 'Équipe',
  'How the round went': 'Bilan de la manche',
  'No right answers this round': 'Aucune bonne réponse dans cette manche',
  '{n} right': 'Justes : {n}',
  'and {n} more team|and {n} more teams': ['et {n} autre équipe', 'et {n} autres équipes'],
  'Well tried, everyone.': 'Bel effort, tout le monde.',
  'This round was not played.': 'Cette manche n’a pas été jouée.',
  'A team': 'Une équipe',
  'The answer': 'La réponse',
  'buzzed in first': 'a appuyé en premier',
  'The buzzers are open again': 'Les buzzers sont de nouveau ouverts',
  'The buzzers are open': 'Les buzzers sont ouverts',
  'Press the button on your phone': 'Appuyez sur le bouton de votre téléphone',
  'The buzzers open once the question has been read': 'Les buzzers s’ouvrent une fois la question lue',
  'Listen to the question': 'Écoutez la question',
  'The buzzers open once it has been read': 'Les buzzers s’ouvrent une fois qu’elle est lue',

  // a lesson a student made, as the teacher reads it (app/js/classroom.js)
  'Give your lesson a name.': 'Donnez un nom à votre leçon.',
  'Add at least one slide or question.': 'Ajoutez au moins une diapositive ou une question.',
  'One part is not finished yet. It has a small sign beside it.': 'Une partie n’est pas encore terminée. Un petit signe est affiché à côté.',
  '{n} parts are not finished yet. They have a small sign beside them.': '{n} parties ne sont pas encore terminées. Un petit signe est affiché à côté de chacune.',
  'Answer: {key}': 'Réponse : {key}',
  'No reference given': 'Aucune référence indiquée',
  'Only where it is from. The teacher adds the words from a source.': 'Référence seule. L’enseignant ajoute le texte depuis une source.',
  'Not written yet': 'Pas encore rédigé',
  'right answer': 'bonne réponse',
  'What they want to say: {notes}': 'Ce que l’élève veut dire : {notes}',

  // Word cloud, Clue by clue, the pages of a long page, the way back (cloud.js, clues.js, pages.js, logo.js, main.js)
  'Send up to three words from your phone': 'Envoyez jusqu’à trois mots depuis votre téléphone',
  '{n} more clue|{n} more clues': ['Encore {n} indice', 'Encore {n} indices'],
  'That was the last clue': 'C’était le dernier indice',
  '{n} of {all}': '{n} sur {all}',
  'Back to my garden': 'Retour à mon jardin',
  'Back to the start page': 'Retour à la page d’accueil',
  '{name}: back to my garden': '{name} : retour à mon jardin',
  '{name}: back to the start page': '{name} : retour à la page d’accueil',
  'This part is not switched on for you': 'Cette partie n’est pas activée pour vous',
  'The organizer of this site chooses what each teacher can do.': 'L’organisateur de ce site choisit ce que chaque enseignant peut faire.',
  'More of this page': 'Suite de cette page',
  'Back one page': 'Page précédente',
  'Next page': 'Page suivante',
  'Page {n} of {all}': 'Page {n} sur {all}',
  'Larger letters': 'Texte plus grand',
  'Everything is bigger and the pages scroll. Only on this phone or computer.': 'Tout est plus grand et les pages défilent. Seulement sur ce téléphone ou cet ordinateur.',
  'Hides the phone’s bar with the time and notifications. Only on this phone.': 'Masque la barre du téléphone où se trouvent l’heure et les notifications. Seulement sur ce téléphone.',
  'This phone still opens the app without that bar. The bar comes back by itself within a few days, or at once if you take the app off your home screen and add it again.': 'Ce téléphone ouvre encore l’application sans cette barre. Elle revient d’elle-même en quelques jours, ou tout de suite si vous retirez l’application de l’écran d’accueil et l’ajoutez de nouveau.',

  // the mosaic on the big screen (app/js/mosaic.js)
  'All {n} tiles laid, and {gold} inlaid with gold': 'Les {n} pièces sont posées. Incrustées d’or : {gold}',
  'All {n} tiles laid': 'Les {n} pièces sont posées',
  'Every point any team earned laid a tile': 'Chaque point gagné par une équipe a posé une pièce',
  'Every point any team earns lays another tile': 'Chaque point gagné par une équipe pose une nouvelle pièce',
  'Our mosaic is complete': 'Notre mosaïque est complète',
  'Together you completed it.': 'Ensemble, vous l’avez complétée.',
  'Together you laid {n} tile.|Together you laid {n} tiles.': ['Ensemble, vous avez posé {n} pièce.', 'Ensemble, vous avez posé {n} pièces.'],

  // the big screen (app/js/stage.js, spot.js, tools.js, top-turns.js, view-tv.js)
  'Join at {place} with code {code}': 'Rejoignez-nous sur {place} avec le code {code}',
  'Join the halaqah': 'Rejoignez la halaqa',
  'One phone per team: scan with your camera': 'Un téléphone par équipe : scannez avec votre appareil photo',
  'or go to {place} and enter': 'ou allez sur {place} et entrez',
  'On one phone per team, go to': 'Sur un téléphone par équipe, allez sur',
  'and enter the code': 'et entrez le code',
  '{n} team is in|{n} teams are in': ['{n} équipe inscrite', '{n} équipes inscrites'],
  'Waiting for teams': 'En attente des équipes',
  'A question from the room': 'Une question de la salle',
  'Our class garden': 'Le jardin de notre classe',
  '{name}’s garden': 'Jardin : {name}',
  'The garden is being prepared': 'Le jardin se prépare',
  'Hadith': 'Hadith',
  'Qur’an': 'Coran',
  '{name} picks next': 'Au tour de {name} de choisir',
  '{name} picked this one': 'Question choisie par {name}',
  '{n} answer on the board|{n} answers on the board': ['{n} réponse au tableau', '{n} réponses au tableau'],
  '{n} clue. The earlier you know it, the more points you get|{n} clues. The earlier you know it, the more points you get': ['{n} indice. Plus vous trouvez tôt, plus vous gagnez de points', '{n} indices. Plus vous trouvez tôt, plus vous gagnez de points'],
  'Get ready': 'Préparez-vous',
  '{all} points for {name}, {half} for every other team that is right. If {name} misses it, the others can win all {all}.': '{all} points pour {name}, {half} pour chaque autre équipe qui trouve. Si {name} se trompe, les autres peuvent gagner les {all} points.',
  '{all} points for {name}, {half} for the other team. If {name} misses it, the other team can win all {all}.': '{all} points pour {name}, {half} pour l’autre équipe. Si {name} se trompe, l’autre équipe peut gagner les {all} points.',
  '{n} of {all} have it': 'Ont trouvé : {n} sur {all}',
  'All locked in': 'Tout le monde a validé',
  '{n} of {all} locked in': 'Ont validé : {n} sur {all}',
  'Type your answer on your phone': 'Tapez votre réponse sur votre téléphone',
  'Write your answer on your phone': 'Écrivez votre réponse sur votre téléphone',
  'Thank you for your answers': 'Merci pour vos réponses',
  'No answers came in': 'Aucune réponse reçue',
  'No team was close this time': 'Aucune équipe n’était proche cette fois',
  '{n} of {all} team found it or came closest|{n} of {all} teams found it or came closest': ['Trouvé ou au plus près : {n} sur {all}'],      // the form is chosen by {all}, not by {n} (set by the lead)
  'The team got it all right!': 'L’équipe a tout trouvé !',
  'The team got it!': 'L’équipe a trouvé !',
  'Both teams got it all right!': 'Les deux équipes ont tout trouvé !',
  'Both teams got it!': 'Les deux équipes ont trouvé !',
  'All {n} teams got it all right!': 'Les {n} équipes ont tout trouvé !',
  'All {n} teams got it!': 'Les {n} équipes ont trouvé !',
  'No team got this one': 'Aucune équipe n’a trouvé',
  '{n} of {all} team got it all right|{n} of {all} teams got it all right': ['Tout trouvé : {n} sur {all}'],      // the form is chosen by {all}, not by {n} (set by the lead)
  '{n} of {all} team got it|{n} of {all} teams got it': ['Trouvé : {n} sur {all}'],      // the form is chosen by {all}, not by {n} (set by the lead)
  'Closest guess: {n}': 'Estimation la plus proche : {n}',
  '{a} and {b}': '{a} et {b}',
  'Agree on a number and type it on your phone': 'Mettez-vous d’accord sur un nombre et tapez-le sur votre téléphone',
  'Talk it over': 'Discutez-en',
  'Answer now': 'Répondez maintenant',
  'Final standings': 'Classement final',
  'No teams yet': 'Pas encore d’équipe',
  'Points this season': 'Points de cette saison',
  '{n} halaqah so far|{n} halaqahs so far': ['{n} halaqa jusqu’ici', '{n} halaqas jusqu’ici'],
  '{n} week|{n} weeks': ['{n} semaine', '{n} semaines'],
  'No points yet this season': 'Pas encore de points cette saison',
  '{name}, you are up': 'À vous de jouer : {name}',
  'Teams take turns to say a guess out loud': 'Chaque équipe, à tour de rôle, dit une proposition à voix haute',
  '{name}, your turn: say a guess out loud': 'À vous, {name} : dites une proposition à voix haute',
  'Every answer has been found': 'Toutes les réponses ont été trouvées',
  'Every team is out of turns on this board': 'Plus aucune équipe ne peut jouer sur ce tableau',
  'Here is what was left on the board': 'Voici ce qui restait au tableau',
  'Back': 'Retour',
  'Full screen': 'Plein écran',

  // the start sheet and the remote: the big screen's language (view-lead.js, view-remote.js)
  'Big screen language': 'Langue du grand écran',
  'Each phone still chooses its own language.': 'Chaque téléphone garde le choix de sa propre langue.',

  // a lost connection, a screen that failed, a lesson of one’s own switched off (view-play.js, ui.js, view-portal.js, view-editor.js)
  'Something went wrong on this screen.': 'Un problème est survenu sur cet écran.',
  'Your answer came too late': 'Votre réponse est arrivée trop tard',
  'There was no connection. Show your answer to the teacher:': 'Il n’y avait pas de connexion. Montrez votre réponse à l’enseignant :',
  'There was no connection. Tell the teacher.': 'Il n’y avait pas de connexion. Dites-le à l’enseignant.',
  'Your teacher has switched making lessons off for the class.': 'Votre enseignant a désactivé la création de leçons pour la classe.',
  'That did not work. Try again.': 'Cela n’a pas marché. Réessayez.',
  'Open this one?': 'Ouvrir celle-ci ?',
  'Choose another': 'Une autre',
  'Open it': 'L’ouvrir',
  'There is no connection. Tell the teacher which one you picked.': 'Il n’y a pas de connexion. Dites à l’enseignant laquelle vous avez choisie.',
  'Your pick is waiting. Tell the teacher: it opens as soon as their remote is awake.': 'Votre choix attend. Dites-le à l’enseignant : la question s’ouvrira dès que sa télécommande sera réveillée.',
  'One moment: it is about to open.': 'Un instant : la question va s’ouvrir.',
  'Tap the question you want.': 'Touchez la question que vous voulez.',
  'Agree on a question together, then tap it.': 'Mettez-vous d’accord sur une question, puis touchez-la.',
  'Your pick is sent': 'Votre choix est envoyé',

  // the last look through the site (ui.js, stage.js, view-play.js)
  'What is this?': 'Qu’est-ce que c’est ?',
  'Scan with your camera': 'Scannez avec votre appareil photo',
  'On your phone, go to': 'Sur votre téléphone, allez sur',
  'Waiting for everyone to join': 'En attente de tout le monde',
  'Someone new': 'Quelqu’un de nouveau',
  'The halaqah has ended': 'La halaqa est terminée',
  // app/js/settings.js: the closing words on the big screen; the greeting before it stays as it is
  'See you next week.': 'À la semaine prochaine.',
};
