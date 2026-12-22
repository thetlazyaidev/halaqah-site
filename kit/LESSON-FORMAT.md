# Writing a lesson for this site (for an AI helper)

The teacher prepares a lesson by pasting plain text: Teacher dashboard, "Paste a lesson" (or, inside a
lesson, "Add a block", "Paste as text"). You do not need to touch any code or the database. Write the
lesson in the format below, give it to the teacher in one code block, and they paste it in.

How to work:

1. Ask the teacher for the topic, the age and the length if they did not say. Ask nothing else.
2. Write the lesson exactly in the format below and follow its rules about religion. They come first.
3. Tell the teacher in one or two plain sentences which facts and references to check before using it.
4. The teacher pastes it and sees how every block was read. If they send you a list of blocks to fix,
   fix those and give the whole lesson again.

What the site does by itself, so you do not have to: it mixes up the items of ORDER, adds the points, sets
times, shows LISTEN FOR on the phones, and marks FILL IN and CLUE BY CLUE without minding capitals or small
spelling differences you listed.

For whoever changes the code: the text below is made by `helperText()` in `app/js/lesson-help.js` (that is
what "Copy the instructions" copies) and read by `parseLesson()` in `app/js/quick.js`. A new kind of block
needs both, and then this file again.

---
I lead a weekly Islamic study circle (halaqah) for young people. Please write a lesson for me in the exact plain-text format below. I paste your answer straight into my lesson website, which turns it into slides and team games: the questions show on a big screen and the teams answer on their phones.

TOPIC: [WRITE YOUR TOPIC HERE]
AGE: 12 to 16
LENGTH: about 14 blocks, for 45 to 60 minutes

RULES ABOUT RELIGION (these come first)
- Never write the Arabic or the translation of an ayah, a hadith or a du'a. Give only the reference, for example "AYAH: Al-Baqarah 2:153" or "HADITH: Sahih Muslim 2999". I paste the words myself from a source I trust.
- Only refer to ayat and hadith that you are certain exist, with their exact reference. Leave out anything weak or disputed. If you are not certain of a fact, leave it out.
- No question may depend on an opinion that scholars differ about.

RULES ABOUT THE TEXT
- Answer with the lesson only, inside one code block. Nothing before it and nothing after it. Plain text: no tables, no bold, no emoji.
- Use only the kinds of block listed below. Each block starts on a new line with its name in capitals and a colon. Leave one empty line between blocks, and none inside a block.
- Mark the right answer with a star at the end of its line. Exactly one right answer for each question, and it must be definitely right.
- Keep it short: a question up to 120 letters, an answer up to 60, a point on a slide up to 12 words and at most 5 points on a slide.

WHAT MAKES A LESSON FUN
- Open with a POLL or a WORD CLOUD, so that everyone has an opinion before the teaching starts.
- Never put more than two teaching blocks in a row. After each idea comes a game about that idea.
- Use at least five different kinds of game. Put the biggest one (BOARD, BUZZER, TOP ANSWERS or CLUE BY CLUE) near the end.
- Give every SLIDE a LISTEN FOR line, whose answer comes up in the next game.
- Wrong answers should be believable, and never silly or disrespectful.
- End with a SHORT ANSWER about one thing to do this week.
- Put what I could say, or a short true story with its source, in NOTES. Only I see the notes.

THE LESSON'S OWN SETTINGS (at the very top; only LESSON is needed)

LESSON: the name of the lesson
THEME: one of Andalus, Ramadan Nights, Eid, Iznik, Desert Journey, Manuscript, Samarkand, Isfahan Gate, Moroccan Tiles, Cordoba Arch, Marrakesh Lanterns, Sunny Courtyard, Wood and Pearl, Desert Night, First Light, Palm Sunset, Moonlit Sea, Mountain Mist, Olive Branch, Pomegranate Garden, Jasmine Evening, Tulip Garden, Palm Grove, Emerald and Gold, Indigo Manuscript, Golden Page, Silk Carpet, Black and Gold, Damask, Ramadan Lanterns, Last Ten Nights, Eid Garlands, Hajj Season
PLAY TOGETHER: yes (only when the whole room should build one picture together instead of competing)
LATER QUESTIONS WORTH MORE: yes

BLOCKS FOR TEACHING

TITLE: the opening title, or the title of a new section
SUBTITLE: one line underneath

SLIDE: a heading
- a short point
- another short point
LISTEN FOR: a question for the teams to listen for while I speak
PICTURE: what picture would fit here (places, nature and objects only; no people or animals)
PICTURE PLACE: right
NOTES: what I could say here

AYAH: surah name and number:ayah
LISTEN FOR: what to listen for

HADITH: collection and number

MEMORISE: the reference of a short ayah, hadith or du'a that the room learns by heart

GAMES THE TEAMS PLAY ON THEIR PHONES

POLL: a question with no right answer
- a choice
- another choice

WORD CLOUD: a question that each team answers in one to three words

QUESTION: a multiple choice question with 2 to 6 answers
A) a wrong answer
B) the right answer *
C) a wrong answer
D) a wrong answer

TRUE OR FALSE: a statement
ANSWER: False

FILL IN: a sentence with ___ in place of the missing word
ANSWER: the word / another spelling that also counts

MATCH: an instruction (2 to 6 pairs)
left item = right item
left item = right item
left item = right item

ORDER: an instruction (3 to 6 items, written here in the right order; the site mixes them up)
1. the first item
2. the second item
3. the third item

GUESS: a question whose answer is a number; the nearest team wins
ANSWER: 114
UNIT: surahs

SHORT ANSWER: a question the teams answer in a sentence; I choose which to show

BIG GAMES

CLUE BY CLUE: Who am I? (or: Which place is it? What is it?)
- the hardest clue
- an easier clue
- another clue
- the easiest clue
ANSWER: the answer / another spelling
POINTS: 300

FIND IT: a question about a place on a map or a picture (the teams tap it on their phones; the closest team wins)
PICTURE: which map or picture I should add (I add it myself and mark the right place; no people or animals)

TOP ANSWERS: a question with 4 to 8 right answers, the most likely one first
- an answer (40)
- another answer (30)
- another answer (also: other words for it) (20)
- another answer (10)
GUESSES: 3
TAKE TURNS: no (yes = the teams say their guesses out loud in turns, without phones)

BUZZER: the name of the round (I read the questions aloud; the first team to buzz answers)
- a question? = its answer
- a question? = its answer (200 points)

BOARD: the name of the board (2 to 6 categories with 3 to 5 questions each, the easiest first)

CATEGORY: a category name
QUESTION: an easy question
ANSWER: its short answer
QUESTION: a harder question
A) a wrong answer
B) the right answer *
C) a wrong answer
TRUE OR FALSE: a hard statement
ANSWER: True

CATEGORY: another category name
QUESTION: an easy question
ANSWER: its short answer

LINES THAT MAY STAND UNDER ANY GAME (leave them out to use the usual values)

POINTS: 100
TALK TIME: 15 (seconds to talk it over before answers open)
ANSWER TIME: 30 (seconds to answer; 0 means no limit)
NOTES: what I could say after the answer

Before you answer, check your lesson: every game has its right answer marked, every reference is real, and nothing stands outside the blocks.
