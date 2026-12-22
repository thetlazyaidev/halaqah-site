// Urdu (اردو): the site's screens. Written and read through a second time by the AI translator, not by a native
// speaker. Everyday Urdu in Urdu script, with the English words Urdu speakers really use (ٹیم، کوڈ، اسکرین، فون، پوائنٹس).
// How it works: app/js/i18n.js. Each line is 'the English, exactly as in the code': 'the Urdu'. {name}, {n}, {code}, {place}
// and the other placeholders stay as they are: the site puts a name or a number there. tools/lang-check.js says what is missing.
// Never put Qur'an, hadith or du'a wording here, nor 'Jazakum Allahu khayran' or the teacher's own words: they are never translated.
// Words used throughout (keep them the same everywhere):
//   team = ٹیم · teacher = استاد (with the respectful plural verb: استاد بتائیں گے) · student = طالب علم · lesson = سبق
//   code = کوڈ · big screen = بڑی اسکرین · join = شامل ہونا · halaqah = حلقہ · garden = باغ · phone = فون · points = پوائنٹس
//   buzz = وائبریشن (the phone's)
//   "you": the polite آپ with its verb forms (لکھیں، بھیجیں). Buttons: the same short polite form (بھیجیں). tap = ٹیپ کریں.
//   question = سوال · answer = جواب · clue = اشارہ · guess = اندازہ · lock in = پکا کریں · board (Top Answers, Question Board) = بورڈ
//   group = گروپ · tile = ٹکڑا · mosaic = موزیک · slide = سلائیڈ · the Buzzer round's button = دبائیں (not وائبریشن: that is the
//   phone's buzz)
//   A name is put in after a colon ("باری: {name}") or before a postposition with a space ("{name} نے"), never glued to a letter.
//   The places: '1st' is پہلے and '{n}th' is the bare number, so "آپ {place} نمبر پر ہیں" reads well for every place.
// Least sure:
//   'mosaic' = موزیک (پچی کاری is the old word, but fewer readers may know it).
//   'Tap one on the left, then its match on the right.': written without left and right ("the numbered list ... the other
//     list"), because a right-to-left page may swap the two columns.
//   'Think it over: answers open in {n}': "سیکنڈ" added after the number, as the Turkish file adds "sn".
//   'lock in' = پکا کریں; 'Sitting out this board' = اس بورڈ میں آپ کی باری ختم.
//   'Listen for' (a label above what to listen out for) = دھیان سے سنیں.
//   'Learn by heart' / 'Recite together' as زبانی یاد کریں / مل کر دہرائیں (دہرانا, not تلاوت, which is kept for the Qur'an).
export const dir = 'rtl';
// Urdu has two forms: one (n = 1) and other.
export const plural = n => (n === 1 ? 0 : 1);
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
  'Language': 'زبان',
  'Close': 'بند کریں',

  // the start page
  'Enter the code on the big screen': 'بڑی اسکرین پر دیا گیا کوڈ درج کریں',
  'Join code': 'شامل ہونے کا کوڈ',
  'CODE': 'کوڈ',
  'Join': 'شامل ہوں',
  'Type the five-letter code from the big screen.': 'بڑی اسکرین پر دیا گیا پانچ حروف کا کوڈ لکھیں۔',
  'Could not check that code. Check the internet connection and try again.': 'یہ کوڈ جانچا نہیں جا سکا۔ انٹرنیٹ کنکشن دیکھیں اور دوبارہ کوشش کریں۔',
  'No halaqah is using that code right now.': 'اس وقت کوئی حلقہ یہ کوڈ استعمال نہیں کر رہا۔',
  'Sign in': 'سائن اِن کریں',
  'Students and teachers': 'طلبہ اور اساتذہ کے لیے',
  'Teacher dashboard': 'استاد کا ڈیش بورڈ',
  'My garden': 'میرا باغ',
  'Open as the big screen': 'بڑی اسکرین کے طور پر کھولیں',
  'Sign out ({name})': 'سائن آؤٹ ({name})',
  'Sign out': 'سائن آؤٹ',

  // a team phone: choosing a name
  'Set up your team': 'اپنی ٹیم بنائیں',
  'Join in': 'شامل ہو جائیں',
  'Team name': 'ٹیم کا نام',
  'Your name': 'آپ کا نام',
  'Agree on a name together': 'مل کر ایک نام طے کریں',
  'Emblem': 'نشان',
  'Colour': 'رنگ',
  'Colour {n}': 'رنگ {n}',
  'Type a team name.': 'ٹیم کا نام لکھیں۔',
  'Type your name.': 'اپنا نام لکھیں۔',
  'No halaqah is using the code {code}': 'کوئی حلقہ کوڈ {code} استعمال نہیں کر رہا',
  'Try another code': 'کوئی اور کوڈ آزمائیں',
  'Sign in to your student page on this phone, and coming to the halaqah brings a rose bush to your garden.': 'اس فون پر اپنے طالب علم والے صفحے میں سائن اِن کریں، تو حلقے میں آنے پر آپ کے باغ میں گلاب کا ایک پودا لگے گا۔',
  'You are checked in: a rose bush for coming to the halaqah is waiting in your garden.': 'آپ کی حاضری لگ گئی: حلقے میں آنے پر گلاب کا ایک پودا آپ کے باغ میں آپ کا منتظر ہے۔',
  'My team already has a phone': 'میری ٹیم کے پاس پہلے سے فون ہے',
  'Your check-in could not be saved yet.': 'آپ کی حاضری ابھی محفوظ نہیں ہو سکی۔',
  'Try again': 'دوبارہ کوشش کریں',
  'You are checked in': 'آپ کی حاضری لگ گئی',
  'Put your phone away and enjoy the halaqah. A rose bush for coming is waiting in your garden.': 'فون رکھ دیں اور حلقے سے لطف اٹھائیں۔ آنے پر گلاب کا ایک پودا آپ کے باغ میں آپ کا منتظر ہے۔',
  'Set up a team on this phone instead': 'اس کے بجائے اس فون پر ٹیم بنائیں',

  // a team phone: waiting for the start
  'You are in': 'آپ شامل ہو گئے',
  'Your name will show on the big screen once the teacher approves it.': 'استاد کی منظوری کے بعد آپ کا نام بڑی اسکرین پر نظر آئے گا۔',
  'Watch the big screen. The halaqah will start soon.': 'بڑی اسکرین پر نظر رکھیں۔ حلقہ جلد شروع ہوگا۔',
  '{n} team in so far|{n} teams in so far': ['اب تک {n} ٹیم شامل ہوئی ہے', 'اب تک {n} ٹیمیں شامل ہوئی ہیں'],
  '{n} in so far': 'اب تک شامل ہونے والے: {n}',
  'Big screen': 'بڑی اسکرین',
  'Your phone can rest.': 'اب آپ کا فون آرام کر سکتا ہے۔',
  'Buzz on': 'وائبریشن آن',
  'Buzz off': 'وائبریشن بند',
  'Stop this phone buzzing': 'اس فون کی وائبریشن بند کریں',
  'Let this phone buzz again': 'اس فون کی وائبریشن دوبارہ آن کریں',

  // a team phone: asking the teacher
  'Ask a question': 'سوال پوچھیں',
  'Only the teacher sees this, and your team’s name is not shown with it.': 'اسے صرف استاد دیکھیں گے، اور اس کے ساتھ آپ کی ٹیم کا نام نہیں دکھایا جائے گا۔',
  'Type your question': 'اپنا سوال لکھیں',
  'Cancel': 'منسوخ کریں',
  'Send': 'بھیجیں',
  'Sent to the teacher': 'استاد کو بھیج دیا گیا',
  'That was not sent. Try again.': 'یہ نہیں بھیجا جا سکا۔ دوبارہ کوشش کریں۔',

  // a team phone: the end (the closing words themselves are the teacher's and are never translated)
  'Leaderboard': 'درجہ بندی',
  'You are {place}': 'آپ {place} نمبر پر ہیں',
  'You finished {place} with {n} points.': 'آپ {n} پوائنٹس کے ساتھ {place} نمبر پر رہے۔',
  '1st': 'پہلے',
  '2nd': 'دوسرے',
  '3rd': 'تیسرے',
  '{n}th': '{n}',

  // on every page: the connection
  'No connection. Stay on this page: it carries on by itself.': 'کنکشن نہیں ہے۔ اسی صفحے پر رہیں: یہ خود ہی دوبارہ چل پڑے گا۔',
  'Connected again': 'کنکشن بحال ہو گیا',
  'This page could not load': 'یہ صفحہ نہیں کھل سکا',
  'Check the internet connection, then try again.': 'انٹرنیٹ کنکشن دیکھیں، پھر دوبارہ کوشش کریں۔',
  'Back to the start': 'شروع پر واپس جائیں',
  'Could not connect': 'رابطہ نہیں ہو سکا',

  // a team phone: a question
  'Multiple choice': 'کثیر انتخابی',
  'True or false': 'درست یا غلط',
  'Fill in the blank': 'خالی جگہ پُر کریں',
  'Matching': 'جوڑ ملائیں',
  'Put in order': 'ترتیب دیں',
  'Closest guess': 'سب سے قریب اندازہ',
  'Short answer': 'مختصر جواب',
  'Poll': 'رائے شماری',
  'Top Answers': 'مقبول ترین جوابات',
  'Word cloud': 'الفاظ کا بادل',
  'Clue by clue': 'اشارہ بہ اشارہ',
  'Find it on the picture': 'تصویر میں تلاش کریں',
  'Get ready.': 'تیار ہو جائیں۔',
  'Get ready. Read the question together.': 'تیار ہو جائیں۔ سوال مل کر پڑھیں۔',
  'Think it over: answers open in {n}': 'سوچ لیں: جوابات {n} سیکنڈ میں کھلیں گے',
  'Talk it over with your team: answers open in {n}': 'اپنی ٹیم سے مشورہ کریں: جوابات {n} سیکنڈ میں کھلیں گے',
  'True': 'درست',
  'False': 'غلط',
  'Choose an answer': 'ایک جواب چنیں',
  'Lock in': 'پکا کریں',
  'Opens soon': 'جلد کھلے گا',
  'Tap one on the left, then its match on the right.': 'نمبر والی فہرست میں سے کسی ایک پر ٹیپ کریں، پھر دوسری فہرست میں اس کے جوڑ پر۔',
  'Match all {n}': 'تمام {n} جوڑ ملائیں',
  'Tap them in order, first to last. Tap one again to take it back.': 'انہیں ترتیب سے ٹیپ کریں، پہلے سے آخر تک۔ کسی کو واپس لینے کے لیے اس پر دوبارہ ٹیپ کریں۔',
  '{n} of {all} placed': '{all} میں سے {n} رکھے گئے',
  'Your number': 'آپ کا عدد',
  'Write your answer together': 'مل کر اپنا جواب لکھیں',
  'Type the missing word': 'غائب لفظ لکھیں',
  'Your guess for this clue': 'اس اشارے پر آپ کا اندازہ',
  '{n} answer is hidden on the board.|{n} answers are hidden on the board.': ['بورڈ پر {n} جواب چھپا ہوا ہے۔', 'بورڈ پر {n} جوابات چھپے ہوئے ہیں۔'],
  'Your team has {n} guess.|Your team has {n} guesses.': ['آپ کی ٹیم کے پاس {n} اندازہ ہے۔', 'آپ کی ٹیم کے پاس {n} اندازے ہیں۔'],
  'Guess {n}': 'اندازہ {n}',
  'Lock in {n} of {all}': 'پکا کریں ({all} میں سے {n})',
  'Up to {n} words or short phrases. The teacher chooses which go on the big screen.': 'زیادہ سے زیادہ {n} الفاظ یا مختصر جملے۔ کون سے بڑی اسکرین پر آئیں گے، یہ استاد طے کریں گے۔',
  'Word {n}': 'لفظ {n}',
  'Word {n} (if you like)': 'لفظ {n} (اگر چاہیں)',
  'Send the word|Send {n} words': ['لفظ بھیجیں', '{n} الفاظ بھیجیں'],
  'Type a word': 'کوئی لفظ لکھیں',
  'Right now a right answer is worth {n} points.': 'اس وقت درست جواب کے {n} پوائنٹس ہیں۔',
  'You can try once with every clue: guess now, or wait for the next one.': 'ہر اشارے پر آپ ایک بار کوشش کر سکتے ہیں: ابھی اندازہ لگائیں، یا اگلے اشارے کا انتظار کریں۔',
  'The picture of this question': 'اس سوال کی تصویر',
  'Make the picture bigger': 'تصویر بڑی کریں',
  'Make the picture smaller': 'تصویر چھوٹی کریں',
  'Tap the picture': 'تصویر پر ٹیپ کریں',
  'Lock in this place': 'یہ جگہ پکی کریں',
  'Locked in': 'پکا ہو گیا',
  'Answer coming up.': 'جواب آنے والا ہے۔',
  'Time is up': 'وقت ختم',
  'What you had was sent for you. Answer on the big screen.': 'جو کچھ آپ نے چنا یا لکھا تھا، وہ خود بخود بھیج دیا گیا۔ جواب بڑی اسکرین پر ہے۔',
  'Sent': 'بھیج دیا گیا',
  'Words soon on the big screen.': 'الفاظ جلد بڑی اسکرین پر آئیں گے۔',
  'See the big screen.': 'بڑی اسکرین دیکھیں۔',
  'You have it, on the very first clue!': 'آپ نے پہلے ہی اشارے پر بوجھ لیا!',
  'You have it!': 'آپ نے بوجھ لیا!',
  'Keep it secret. The others are still guessing.': 'اسے راز رکھیں۔ باقی ابھی اندازہ لگا رہے ہیں۔',
  'Not this one': 'یہ نہیں',
  'You can try again when the next clue comes.': 'اگلا اشارہ آنے پر آپ دوبارہ کوشش کر سکتے ہیں۔',
  'That was the last clue. Answer on the big screen.': 'یہ آخری اشارہ تھا۔ جواب بڑی اسکرین پر ہے۔',

  // a team phone: slides and memorise
  'Listen along.': 'ساتھ ساتھ سنیں۔',
  'Listen for': 'دھیان سے سنیں',
  'Show the slides here': 'سلائیڈیں یہاں دکھائیں',
  'Hide the slides': 'سلائیڈیں چھپائیں',
  'Show the words here': 'الفاظ یہاں دکھائیں',
  'Hide the words': 'الفاظ چھپائیں',
  'Let\'s recite together': 'آئیں مل کر دہرائیں',
  'Look at the big screen and say the words with everyone. When a word is covered, fill it in from memory.': 'بڑی اسکرین کو دیکھیں اور سب کے ساتھ الفاظ دہرائیں۔ جب کوئی لفظ چھپ جائے تو اسے یاد سے پڑھیں۔',
  'Learn by heart': 'زبانی یاد کریں',
  'Recite together': 'مل کر دہرائیں',
  'All words showing': 'تمام الفاظ نظر آ رہے ہیں',
  'A quarter covered': 'چوتھائی الفاظ چھپے ہوئے',
  'Half covered': 'آدھے الفاظ چھپے ہوئے',
  'Three quarters covered': 'تین چوتھائی الفاظ چھپے ہوئے',
  'Every word covered': 'تمام الفاظ چھپے ہوئے',

  // a team phone: the answer
  'Correct': 'درست',
  'Not this time': 'اس بار نہیں',
  'No answer sent': 'کوئی جواب نہیں بھیجا گیا',
  'The answer was: {answer}': 'جواب تھا: {answer}',
  'The answer was {answer}.': 'جواب تھا: {answer}۔',
  '+{n} point|+{n} points': ['+{n} پوائنٹ', '+{n} پوائنٹس'],
  'On the very first clue!': 'پہلے ہی اشارے پر!',
  'The team that picked was right too, so you get half': 'چننے والی ٹیم نے بھی درست جواب دیا، اس لیے آپ کو آدھے پوائنٹس ملے',
  'The team that picked missed it, so you get them all': 'چننے والی ٹیم جواب نہ دے سکی، اس لیے آپ کو سارے پوائنٹس ملے',
  'All correct': 'سب درست',
  '{n} of {all} right': '{all} میں سے {n} درست',
  'Answer on the big screen.': 'جواب بڑی اسکرین پر ہے۔',
  'Closest!': 'سب سے قریب!',
  'Not the closest': 'سب سے قریب نہیں',
  'You found it!': 'آپ نے ڈھونڈ لیا!',
  'Very near': 'بہت قریب',
  'The teacher picked out your answer.': 'استاد نے آپ کا جواب چنا۔',
  'Answer sent': 'جواب بھیج دیا گیا',
  'Answers are closed': 'جوابات بند ہو گئے',
  'Thank you for taking part.': 'شرکت کا شکریہ۔',
  'Thank you for your words': 'آپ کے الفاظ کا شکریہ',
  'Words are closed': 'الفاظ بھیجنا بند ہو گیا',
  'How the room voted': 'سب نے کیسے ووٹ دیا',
  'Your vote': 'آپ کا ووٹ',

  // a team phone: Top Answers
  'You found {n} of {all}': 'آپ نے {all} میں سے {n} ڈھونڈ لیے',
  '{n} found so far': 'اب تک {n} ملے',
  'None of your guesses were on the board': 'آپ کا کوئی اندازہ بورڈ پر نہیں تھا',
  'Guessing is closed': 'اندازے بند ہو گئے',
  'The answers are being turned over': 'جوابات کھولے جا رہے ہیں',
  'Not turned over yet': 'ابھی نہیں کھولا گیا',
  '{n} on the board': 'بورڈ پر {n}',
  'Taking turns: this round is played out loud. Your turn will show here.': 'باری باری: یہ راؤنڈ بول کر کھیلا جاتا ہے۔ آپ کی باری یہاں نظر آئے گی۔',
  'Your turn!': 'آپ کی باری!',
  'Agree on a guess together, then say it out loud to the teacher.': 'مل کر ایک اندازہ طے کریں، پھر اونچی آواز میں استاد کو بتائیں۔',
  'Sitting out this board': 'اس بورڈ میں آپ کی باری ختم',
  '{n} misses.': '{n} غلط اندازے۔',
  'Listen in: the other teams are still guessing.': 'سنتے رہیں: باقی ٹیمیں ابھی اندازہ لگا رہی ہیں۔',
  'The answers are being turned over.': 'جوابات کھولے جا رہے ہیں۔',
  '{name}’s turn': 'باری: {name}',
  'Listen in': 'سنتے رہیں',
  'Listen in, and get your next guess ready.': 'سنتے رہیں، اور اپنا اگلا اندازہ تیار رکھیں۔',
  'Your team has {n} of {all} misses.': 'آپ کی ٹیم کے {all} میں سے {n} اندازے غلط ہو چکے ہیں۔',
  'Next team': 'اگلی ٹیم',

  // a team phone: the Question Board
  'Question Board': 'سوالوں کا بورڈ',
  'Every question has been played': 'تمام سوال کھیلے جا چکے',
  'Your pick!': 'چننے کی باری آپ کی!',
  '{name} picks next.': 'اگلی باری چننے کی: {name}۔',
  'Category {n}': 'زمرہ {n}',
  'Played': 'کھیلا جا چکا',
  '{n} point|{n} points': ['{n} پوائنٹ', '{n} پوائنٹس'],
  'Your pick: {n} points if you are right.': 'آپ کا انتخاب: درست جواب پر {n} پوائنٹس۔',
  'The other team': 'دوسری ٹیم',
  '{name} picked this one. A right answer gives you {half} points, or all {all} if they miss it.': 'یہ سوال {name} نے چنا۔ درست جواب پر آپ کو {half} پوائنٹس ملیں گے، اور اگر وہ جواب نہ دے سکے تو پورے {all}۔',

  // a team phone: the Buzzer round
  'Get ready to buzz': 'بٹن دبانے کے لیے تیار ہو جائیں',
  'Listen to the question. The button appears when the teacher opens the buzzers.': 'سوال سنیں۔ جب استاد بٹن کھولیں گے تو بٹن یہاں آ جائے گا۔',
  'Get ready. The button appears when the teacher opens the buzzers.': 'تیار ہو جائیں۔ جب استاد بٹن کھولیں گے تو بٹن یہاں آ جائے گا۔',
  'Question {n}': 'سوال {n}',
  'Question {n} of {all}': 'سوال {n} (کل {all})',
  'Buzz': 'دبائیں',
  'Buzzed': 'دبا دیا',
  'Know it? Be the first to press.': 'جواب معلوم ہے؟ سب سے پہلے دبائیں۔',
  'Sent.': 'بھیج دیا گیا۔',
  'That did not go through. Press again.': 'یہ نہیں پہنچا۔ دوبارہ دبائیں۔',
  'Sit this one out': 'اس سوال میں آپ کی باری نہیں',
  'You have had your go at this question. You are back in for the next one.': 'اس سوال پر آپ اپنی باری لے چکے۔ اگلے سوال میں آپ پھر شامل ہوں گے۔',
  'Your team has had its go at this question. You are back in for the next one.': 'اس سوال پر آپ کی ٹیم اپنی باری لے چکی۔ اگلے سوال میں آپ پھر شامل ہوں گے۔',
  'You are in first!': 'آپ سب سے پہلے تھے!',
  'Say your answer out loud to the teacher.': 'اپنا جواب اونچی آواز میں استاد کو بتائیں۔',
  'Another team': 'ایک اور ٹیم',
  '{name} got in first': 'سب سے پہلے: {name}',
  'Just ahead of you.': 'آپ سے ذرا پہلے۔',
  'Listen to their answer. If it is wrong, the buzzers open again.': 'ان کا جواب سنیں۔ اگر غلط ہوا تو بٹن پھر کھل جائیں گے۔',
  'Right!': 'درست!',
  '{name} got it': 'درست جواب: {name}',
  'The answer: {answer}': 'جواب: {answer}',
  'No one got this one': 'اس کا جواب کوئی نہ دے سکا',
  'Round over': 'راؤنڈ ختم',
  'You got {n} right: +{p} points.': 'آپ کے {n} جواب درست رہے: +{p} پوائنٹس۔',
  'Your team got {n} right: +{p} points.': 'آپ کی ٹیم کے {n} جواب درست رہے: +{p} پوائنٹس۔',
  'Results on the big screen.': 'نتائج بڑی اسکرین پر۔',

  // a team phone: the teacher's tools
  'Picking a team': 'ٹیم چنی جا رہی ہے',
  'Your team is up': 'آپ کی ٹیم کی باری',
  'Eyes on the teacher.': 'استاد کی طرف دیکھیں۔',
  '{name} is up': 'باری: {name}',
  'New team': 'نئی ٹیم',
  'Countdown': 'الٹی گنتی',
  'Paused': 'روک دیا گیا',
  'Picking one': 'چناؤ ہو رہا ہے',
  'Picking a number': 'ایک عدد چنا جا رہا ہے',
  'Picked': 'یہ چنا گیا',
  'One of {n}': '{n} میں سے ایک',
  'The number is': 'چنا گیا عدد',
  'From 1 to {n}': '1 سے {n} تک',
  'Your groups': 'آپ کے گروپ',
  'You are in the {name} group': 'آپ {name} گروپ میں ہیں',
  'Ask the teacher which group to join.': 'استاد سے پوچھیں کہ کس گروپ میں شامل ہونا ہے۔',
  'No one yet': 'ابھی کوئی نہیں',
  'Green': 'سبز',
  'Blue': 'نیلا',
  'Red': 'سرخ',
  'Gold': 'سنہری',
  'Purple': 'جامنی',
  'Teal': 'فیروزی',

  // a team phone: play together (the mosaic)
  'Our mosaic: {n} of {all} tiles': 'ہمارا موزیک: {all} میں سے {n} ٹکڑے',
  'Mosaic: {n} of {all} tiles': 'موزیک: {all} میں سے {n} ٹکڑے',
  'Every point any team earns lays another tile. Eyes up.': 'کسی بھی ٹیم کا ہر پوائنٹ ایک نیا ٹکڑا لگاتا ہے۔ بڑی اسکرین کی طرف دیکھیں۔',
  'The mosaic is complete. Points from now on inlay it with gold.': 'موزیک مکمل ہو گیا۔ اب سے پوائنٹس اس میں سونا جڑیں گے۔',
  'Together you completed the mosaic: all {n} tiles.': 'آپ سب نے مل کر موزیک مکمل کیا: پورے {n} ٹکڑے۔',
  'Together you laid {n} of {all} tiles.': 'آپ سب نے مل کر {all} میں سے {n} ٹکڑے لگائے۔',

  // ---------- added (the big screen in one language per halaqah, and sentences that came with three merged branches) ----------
  // The translator's own notes on these lines:
  // Urdu (اردو): the base sentences ADDED (the big screen's fixed words, the Buzzer round, the mosaic, the page
  // turner, the way back, a student's lesson as the teacher reads it, the big screen's language). The lead puts them at the end of
  // `words` in app/lang/ur.js. Most of these are shown on the BIG SCREEN, read by a whole room from far away: short and plain.
  // Written by the AI translator and read through a second time by it, every line beside its English; not by a
  // native speaker.
  // Words used throughout (as in ur.js, ur-class.js and ur-lead.js): team = ٹیم · question = سوال · answer = جواب · clue = اشارہ
  //   guess = اندازہ · tile = ٹکڑا · mosaic = موزیک · points = پوائنٹس · join = شامل ہونا · code = کوڈ · big screen = بڑی اسکرین
  //   Buzzer round = بٹن راؤنڈ · the buzzers = بٹن · lock in = پکا کریں · board = بورڈ · round = راؤنڈ · season = سیزن
  //   garden = باغ · halaqah = حلقہ · organizer = منتظم · "got it" = درست جواب دیا / بوجھ لیا · "you" = آپ.
  //   A name stands after a colon ("باری: {name}") or before a postposition with a space ("{name} کا باغ").
  // Least sure:
  //   'buzzed in first' = سب سے پہلے دبایا (shown under a team's name; Urdu would normally want نے after the name).
  //   'A question from the room' = حاضرین کی طرف سے ایک سوال.
  //   'Join at {place} with code {code}' = شامل ہوں: {place} · کوڈ {code} (the Turkish file's shape).
  //   'The team got it all right!' and the like = سب کچھ درست کیا.
  //   'Only where it is from. The teacher adds the words from a source.' = صرف یہ کہ یہ کہاں سے ہے ...
  // Read through a second time by the translator, every line beside its English (PLAN.md decision 14). Buzzer round = بٹن راؤنڈ,
  // the buzzers = بٹن (as in ur-lead.js); tile = ٹکڑا; lock in = پکا کریں.

  // the Buzzer round on the big screen (app/js/buzzer.js)
  'Buzzer round': 'بٹن راؤنڈ',
  'Team': 'ٹیم',
  'How the round went': 'راؤنڈ کیسا رہا',
  'No right answers this round': 'اس راؤنڈ میں کوئی درست جواب نہیں',
  '{n} right': '{n} درست',
  'and {n} more team|and {n} more teams': ['اور مزید {n} ٹیم', 'اور مزید {n} ٹیمیں'],
  'Well tried, everyone.': 'سب نے بہت اچھی کوشش کی۔',
  'This round was not played.': 'یہ راؤنڈ نہیں کھیلا گیا۔',
  'A team': 'ایک ٹیم',
  'The answer': 'جواب',
  'buzzed in first': 'سب سے پہلے دبایا',
  'The buzzers are open again': 'بٹن پھر کھل گئے',
  'The buzzers are open': 'بٹن کھل گئے',
  'Press the button on your phone': 'اپنے فون پر بٹن دبائیں',
  'The buzzers open once the question has been read': 'سوال پڑھے جانے کے بعد بٹن کھلیں گے',
  'Listen to the question': 'سوال سنیں',
  'The buzzers open once it has been read': 'سوال پڑھ لیا جائے تو بٹن کھلیں گے',

  // a lesson a student made, as the teacher reads it (app/js/classroom.js)
  'Give your lesson a name.': 'اپنے سبق کا نام رکھیں۔',
  'Add at least one slide or question.': 'کم از کم ایک سلائیڈ یا سوال شامل کریں۔',
  'One part is not finished yet. It has a small sign beside it.': 'ایک حصہ ابھی مکمل نہیں ہوا۔ اس کے ساتھ ایک چھوٹا سا نشان ہے۔',
  '{n} parts are not finished yet. They have a small sign beside them.': '{n} حصے ابھی مکمل نہیں ہوئے۔ ان کے ساتھ ایک چھوٹا سا نشان ہے۔',
  'Answer: {key}': 'جواب: {key}',
  'No reference given': 'کوئی حوالہ نہیں دیا گیا',
  'Only where it is from. The teacher adds the words from a source.': 'صرف یہ کہ یہ کہاں سے ہے۔ الفاظ استاد کسی ماخذ سے شامل کریں گے۔',
  'Not written yet': 'ابھی لکھا نہیں گیا',
  'right answer': 'درست جواب',
  'What they want to say: {notes}': 'وہ کیا کہنا چاہتے ہیں: {notes}',

  // Word cloud, Clue by clue, the pages of a long page, the way back (cloud.js, clues.js, pages.js, logo.js, main.js)
  'Send up to three words from your phone': 'اپنے فون سے زیادہ سے زیادہ تین الفاظ بھیجیں',
  '{n} more clue|{n} more clues': ['مزید {n} اشارہ', 'مزید {n} اشارے'],
  'That was the last clue': 'یہ آخری اشارہ تھا',
  '{n} of {all}': '{all} میں سے {n}',
  'Back to my garden': 'اپنے باغ میں واپس جائیں',
  'Back to the start page': 'شروع کے صفحے پر واپس جائیں',
  '{name}: back to my garden': '{name}: اپنے باغ میں واپس جائیں',
  '{name}: back to the start page': '{name}: شروع کے صفحے پر واپس جائیں',
  'This part is not switched on for you': 'یہ حصہ آپ کے لیے آن نہیں کیا گیا',
  'The organizer of this site chooses what each teacher can do.': 'ہر استاد کیا کر سکتے ہیں، یہ اس سائٹ کے منتظم طے کرتے ہیں۔',
  'More of this page': 'اس صفحے کا باقی حصہ',
  'Back one page': 'ایک صفحہ پیچھے',
  'Next page': 'اگلا صفحہ',
  'Page {n} of {all}': 'صفحہ {n} (کل {all})',
  'Larger letters': 'بڑے حروف',
  'Everything is bigger and the pages scroll. Only on this phone or computer.': 'ہر چیز بڑی ہو جاتی ہے اور صفحے اسکرول ہوتے ہیں۔ صرف اس فون یا کمپیوٹر پر۔',
  'Hides the phone’s bar with the time and notifications. Only on this phone.': 'فون کی وہ پٹی چھپا دیتا ہے جس میں وقت اور اطلاعات ہوتی ہیں۔ صرف اس فون پر۔',
  'This phone still opens the app without that bar. The bar comes back by itself within a few days, or at once if you take the app off your home screen and add it again.': 'یہ فون ابھی ایپ کو اس پٹی کے بغیر کھولتا ہے۔ پٹی چند دنوں میں خود واپس آ جاتی ہے، یا فوراً، اگر آپ ایپ کو ہوم اسکرین سے ہٹا کر دوبارہ شامل کریں۔',

  // the mosaic on the big screen (app/js/mosaic.js)
  'All {n} tiles laid, and {gold} inlaid with gold': 'تمام {n} ٹکڑے لگ گئے، اور {gold} میں سونا جڑا گیا',
  'All {n} tiles laid': 'تمام {n} ٹکڑے لگ گئے',
  'Every point any team earned laid a tile': 'کسی بھی ٹیم کے ہر پوائنٹ نے ایک ٹکڑا لگایا',
  'Every point any team earns lays another tile': 'کسی بھی ٹیم کا ہر پوائنٹ ایک نیا ٹکڑا لگاتا ہے',
  'Our mosaic is complete': 'ہمارا موزیک مکمل ہو گیا',
  'Together you completed it.': 'آپ سب نے مل کر اسے مکمل کیا۔',
  'Together you laid {n} tile.|Together you laid {n} tiles.': ['آپ سب نے مل کر {n} ٹکڑا لگایا۔', 'آپ سب نے مل کر {n} ٹکڑے لگائے۔'],

  // the big screen (app/js/stage.js, spot.js, tools.js, top-turns.js, view-tv.js)
  'Join at {place} with code {code}': 'شامل ہوں: {place} · کوڈ {code}',
  'Join the halaqah': 'حلقے میں شامل ہوں',
  'One phone per team: scan with your camera': 'ہر ٹیم کا ایک فون: کیمرے سے اسکین کریں',
  'or go to {place} and enter': 'یا {place} پر جائیں اور یہ درج کریں',
  'On one phone per team, go to': 'ہر ٹیم ایک فون پر یہاں جائے',
  'and enter the code': 'اور کوڈ درج کریں',
  '{n} team is in|{n} teams are in': ['{n} ٹیم شامل ہو گئی', '{n} ٹیمیں شامل ہو گئیں'],
  'Waiting for teams': 'ٹیموں کا انتظار ہے',
  'A question from the room': 'حاضرین کی طرف سے ایک سوال',
  'Our class garden': 'ہماری کلاس کا باغ',
  '{name}’s garden': '{name} کا باغ',
  'The garden is being prepared': 'باغ تیار ہو رہا ہے',
  'Hadith': 'حدیث',
  'Qur’an': 'قرآن',
  '{name} picks next': 'اگلی باری: {name}',
  '{name} picked this one': 'یہ سوال {name} نے چنا',
  '{n} answer on the board|{n} answers on the board': ['بورڈ پر {n} جواب', 'بورڈ پر {n} جوابات'],
  '{n} clue. The earlier you know it, the more points you get|{n} clues. The earlier you know it, the more points you get': ['{n} اشارہ۔ جتنا جلدی بوجھیں گے، اتنے زیادہ پوائنٹس ملیں گے', '{n} اشارے۔ جتنا جلدی بوجھیں گے، اتنے زیادہ پوائنٹس ملیں گے'],
  'Get ready': 'تیار ہو جائیں',
  '{all} points for {name}, {half} for every other team that is right. If {name} misses it, the others can win all {all}.': '{name} کے لیے {all} پوائنٹس، درست جواب دینے والی ہر دوسری ٹیم کے لیے {half}۔ اگر {name} جواب نہ دے سکے تو باقی ٹیمیں پورے {all} جیت سکتی ہیں۔',
  '{all} points for {name}, {half} for the other team. If {name} misses it, the other team can win all {all}.': '{name} کے لیے {all} پوائنٹس، دوسری ٹیم کے لیے {half}۔ اگر {name} جواب نہ دے سکے تو دوسری ٹیم پورے {all} جیت سکتی ہے۔',
  '{n} of {all} have it': '{all} میں سے {n} نے بوجھ لیا',
  'All locked in': 'سب نے پکا کر دیا',
  '{n} of {all} locked in': '{all} میں سے {n} نے پکا کر دیا',
  'Type your answer on your phone': 'اپنا جواب فون پر لکھیں',
  'Write your answer on your phone': 'اپنا جواب فون پر لکھیں',
  'Thank you for your answers': 'آپ کے جوابات کا شکریہ',
  'No answers came in': 'کوئی جواب نہیں آیا',
  'No team was close this time': 'اس بار کوئی ٹیم قریب نہیں پہنچی',
  '{n} of {all} team found it or came closest|{n} of {all} teams found it or came closest': ['بوجھ لیا یا سب سے قریب: {all} میں سے {n}'],      // the form is chosen by {all}, not by {n} (set by the lead)
  'The team got it all right!': 'ٹیم نے سب کچھ درست کیا!',
  'The team got it!': 'ٹیم نے درست جواب دیا!',
  'Both teams got it all right!': 'دونوں ٹیموں نے سب کچھ درست کیا!',
  'Both teams got it!': 'دونوں ٹیموں نے درست جواب دیا!',
  'All {n} teams got it all right!': 'تمام {n} ٹیموں نے سب کچھ درست کیا!',
  'All {n} teams got it!': 'تمام {n} ٹیموں نے درست جواب دیا!',
  'No team got this one': 'اس کا جواب کوئی ٹیم نہ دے سکی',
  '{n} of {all} team got it all right|{n} of {all} teams got it all right': ['سب کچھ درست کیا: {all} میں سے {n}'],      // the form is chosen by {all}, not by {n} (set by the lead)
  '{n} of {all} team got it|{n} of {all} teams got it': ['درست جواب دیا: {all} میں سے {n}'],      // the form is chosen by {all}, not by {n} (set by the lead)
  'Closest guess: {n}': 'سب سے قریب اندازہ: {n}',
  '{a} and {b}': '{a} اور {b}',
  'Agree on a number and type it on your phone': 'مل کر ایک عدد طے کریں اور اسے فون پر لکھیں',
  'Talk it over': 'آپس میں بات کریں',
  'Answer now': 'اب جواب دیں',
  'Final standings': 'آخری درجہ بندی',
  'No teams yet': 'ابھی کوئی ٹیم نہیں',
  'Points this season': 'اس سیزن کے پوائنٹس',
  '{n} halaqah so far|{n} halaqahs so far': ['اب تک {n} حلقہ', 'اب تک {n} حلقے'],
  '{n} week|{n} weeks': ['{n} ہفتہ', '{n} ہفتے'],
  'No points yet this season': 'اس سیزن میں ابھی کوئی پوائنٹ نہیں',
  '{name}, you are up': 'آپ کی باری: {name}',
  'Teams take turns to say a guess out loud': 'ٹیمیں باری باری اپنا اندازہ اونچی آواز میں بتاتی ہیں',
  '{name}, your turn: say a guess out loud': '{name}: آپ کی باری، اپنا اندازہ اونچی آواز میں بتائیں',
  'Every answer has been found': 'تمام جوابات مل گئے',
  'Every team is out of turns on this board': 'اس بورڈ پر کسی ٹیم کی باری باقی نہیں رہی',
  'Here is what was left on the board': 'بورڈ پر یہ جوابات باقی رہ گئے تھے',
  'Back': 'واپس',
  'Full screen': 'پوری اسکرین',

  // the start sheet and the remote: the big screen's language (view-lead.js, view-remote.js)
  'Big screen language': 'بڑی اسکرین کی زبان',
  'Each phone still chooses its own language.': 'ہر فون پھر بھی اپنی زبان خود چنتا ہے۔',

  // a lost connection, a screen that failed, a lesson of one’s own switched off (view-play.js, ui.js, view-portal.js, view-editor.js)
  'Something went wrong on this screen.': 'اس اسکرین پر کچھ گڑبڑ ہو گئی۔',
  'Your answer came too late': 'آپ کا جواب دیر سے پہنچا',
  'There was no connection. Show your answer to the teacher:': 'کنکشن نہیں تھا۔ اپنا جواب استاد کو دکھائیں:',
  'There was no connection. Tell the teacher.': 'کنکشن نہیں تھا۔ استاد کو بتائیں۔',
  'Your teacher has switched making lessons off for the class.': 'آپ کے استاد نے کلاس کے لیے سبق بنانا بند کر دیا ہے۔',
  'That did not work. Try again.': 'یہ نہیں ہو سکا۔ دوبارہ کوشش کریں۔',
  'Open this one?': 'یہ سوال کھولیں؟',
  'Choose another': 'کوئی اور چنیں',
  'Open it': 'کھولیں',
  'There is no connection. Tell the teacher which one you picked.': 'کنکشن نہیں ہے۔ استاد کو بتائیں کہ آپ نے کون سا چنا ہے۔',
  'Your pick is waiting. Tell the teacher: it opens as soon as their remote is awake.': 'آپ کا انتخاب انتظار میں ہے۔ استاد کو بتائیں: ان کا ریموٹ جاگتے ہی سوال کھل جائے گا۔',
  'One moment: it is about to open.': 'ایک لمحہ، سوال کھلنے والا ہے۔',
  'Tap the question you want.': 'جو سوال چاہیں اسے ٹیپ کریں۔',
  'Agree on a question together, then tap it.': 'مل کر ایک سوال طے کریں، پھر اسے ٹیپ کریں۔',
  'Your pick is sent': 'آپ کا انتخاب بھیج دیا گیا',

  // the last look through the site (ui.js, stage.js, view-play.js)
  'What is this?': 'یہ کیا ہے؟',
  'Scan with your camera': 'کیمرے سے اسکین کریں',
  'On your phone, go to': 'اپنے فون پر یہاں جائیں',
  'Waiting for everyone to join': 'سب کے شامل ہونے کا انتظار ہے',
  'Someone new': 'کوئی نیا',
  'The halaqah has ended': 'حلقہ ختم ہو گیا',
  // app/js/settings.js: the closing words on the big screen; the greeting before it stays as it is
  'See you next week.': 'اگلے ہفتے ملیں گے۔',
};
