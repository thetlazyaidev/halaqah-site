// A second example: a "game week" with no teaching slides, to show the game rounds
// (Top Answers, the Question Board, Clue by clue and a Buzzer round). Change the questions to suit your group.
const choice = (id, points, question, options, correct) => ({ id, type: 'choice', notes: '', question, options, correct, discuss: 10, seconds: 30, points });
const trueFalse = (id, points, question, correct) => ({ id, type: 'truefalse', notes: '', question, correct, discuss: 10, seconds: 30, points });
const blank = (id, points, sentence, answers) => ({ id, type: 'blank', notes: '', sentence, answers, discuss: 10, seconds: 30, points });

export const GAME_SAMPLE = {
  images: {},
  lesson: {
    id: 'sample-game', title: 'Game Week: Pillars, Prophets and Prayer', theme: 'iznik', rising: true, updatedAt: 0,
    blocks: [
      { id: 'g-title', type: 'title', title: 'Game Week', subtitle: 'Pillars, prophets and prayer',
        notes: 'No teaching slides today: game rounds and a reflection. Explain each round as it comes up, and keep the teams the same as usual.' },
      { id: 'g-guess', type: 'guess', question: 'How many ayat are there in Surah Al-Baqarah?', answer: '286', unit: 'ayat', discuss: 15, seconds: 30, points: 100,
        notes: 'A warm-up every team can have a go at. The nearest number wins, so nobody is left out for not knowing.' },
      { id: 'g-top', type: 'top', question: 'Name one of the five pillars of Islam.', guesses: 3, discuss: 30, seconds: 60,
        notes: 'Five answers are hidden and each team only has three guesses, so they have to agree which three. Reveal from the bottom up, and ask a team to explain each pillar as it turns over.',
        answers: [
          { text: 'Shahadah', alts: 'shahada, testimony of faith, declaration of faith, kalimah, kalima', points: 20 },
          { text: 'Salah', alts: 'prayer, salat, salaah, namaz, the five prayers', points: 20 },
          { text: 'Zakah', alts: 'zakat, zakaat, charity, giving charity', points: 20 },
          { text: 'Sawm', alts: 'fasting, fast, siyam, roza, fasting in Ramadan, Ramadan', points: 20 },
          { text: 'Hajj', alts: 'haj, pilgrimage, pilgrimage to Makkah', points: 20 },
        ] },
      { id: 'g-match', type: 'match', question: 'Match each pillar to what it means.', discuss: 20, seconds: 60, points: 100,
        notes: 'This follows the Top Answers round on purpose: they have just named the pillars, now they show what each one is.',
        pairs: [{ a: 'Salah', b: 'The five daily prayers' }, { a: 'Zakah', b: 'Giving a share of your wealth' }, { a: 'Sawm', b: 'Fasting in Ramadan' }, { a: 'Hajj', b: 'The pilgrimage to Makkah' }] },
      { id: 'g-order', type: 'order', question: 'Put the five daily prayers in order, starting at dawn.', discuss: 15, seconds: 45, points: 100,
        notes: 'Teams score for each prayer in the right place, so one slip does not cost everything.',
        items: ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] },
      { id: 'g-board', type: 'board', title: 'Question Board', discuss: 10, seconds: 30,
        notes: 'Teams take turns to pick a category and points. Every team answers on their phone: the team that picked plays for full points, the others for half, or for all of them if the picking team misses.',
        cats: [
          { name: 'Prophets', tiles: [
            choice('g-p1', 100, 'Which prophet built the ark?', ['Nuh \uFD47', 'Musa \uFD47', 'Ibrahim \uFD47', 'Yunus \uFD47'], 0),
            choice('g-p2', 200, 'Which prophet was swallowed by a great fish?', ['Ayyub \uFD47', 'Yunus \uFD47', 'Yusuf \uFD47', 'Dawud \uFD47'], 1),
            blank('g-p3', 300, 'The prophet who was given the Zabur was ___.', ['Dawud', 'Dawood', 'Daud', 'David']),
          ] },
          { name: 'Qur’an', tiles: [
            trueFalse('g-q1', 100, 'The Qur’an has 114 surahs.', true),
            choice('g-q2', 200, 'Which is the longest surah in the Qur’an?', ['Al-Fatihah', 'Yasin', 'Al-Baqarah', 'Al-Kahf'], 2),
            blank('g-q3', 300, 'The first word of the Qur’an to be revealed was ___.', ['Iqra', 'Iqra’', 'Read', 'Recite']),
          ] },
          { name: 'Salah', tiles: [
            choice('g-s1', 100, 'How many prayers are obligatory every day?', ['Three', 'Four', 'Five', 'Six'], 2),
            choice('g-s2', 200, 'Which prayer is prayed just after sunset?', ['Dhuhr', 'Asr', 'Maghrib', 'Isha'], 2),
            trueFalse('g-s3', 300, 'The obligatory (fard) part of Fajr is two rak’ahs.', true),
          ] },
        ] },
      { id: 'g-clues', type: 'clues', question: 'What am I?', discuss: 0, seconds: 0, points: 300,
        notes: 'Show one clue at a time. Each team can guess once with every clue, and an early answer gets more points. Change it to a person or a place from your own lessons.',
        clues: ['I fit in a pocket, but I can guide a whole ship.', 'Sailors and travellers trusted me long before there were phones.', 'I have a face but no eyes, and a needle but no thread.', 'I always point to the north.'], answers: ['A compass', 'compass', 'the compass'] },
      { id: 'g-buzz', type: 'buzzer', title: 'Quick-fire', showQ: true, showA: true, points: 100,
        notes: 'Read each question aloud, then open the buzzers. The first team to press answers out loud; a wrong answer passes the question to the others.',
        questions: [
          { q: 'In which month do Muslims fast?', a: 'Ramadan', points: 100 },
          { q: 'Which prophet was given the Tawrah?', a: 'Musa \uFD47', points: 100 },
          { q: 'Which pillar of Islam is the pilgrimage to Makkah?', a: 'Hajj', points: 100 },
        ] },
      { id: 'g-short', type: 'short', question: 'Which of today’s answers did you not know before? What will you remember from it?', discuss: 20, seconds: 90, points: 50,
        notes: 'Put two or three on the big screen. Star the answers that show real thought, not the fastest ones.' },
      { id: 'g-end', type: 'slide', heading: 'Well played', body: 'The final scores are next.\nNext week: back to our lesson.', image: '', caption: '', listen: '',
        notes: 'Press Finish for the final standings, then close with du’a.' },
    ],
  },
};
