// Hindi (हिन्दी): the site's screens. Written and read through a second time by the AI translator, not by a
// native speaker. Everyday Hindustani in Devanagari, as Indian Muslims speak it, polite आप forms.
// How it works: app/js/i18n.js. Each line is 'the English, exactly as in the code': 'the Hindi'. {name}, {n}, {code} and {place}
// stay as they are: the site puts a name or a number there. tools/lang-check.js says what is missing or no longer used.
// Never put Qur'an, hadith or du'a wording here, nor 'Jazakum Allahu khayran' or the teacher's own words: they are never translated.
// Words used throughout (keep them the same everywhere):
//   team = टीम · teacher = टीचर (the everyday word, and the same for a man or a woman) · student = स्टूडेंट · lesson = सबक़
//   code = कोड · big screen = बड़ी स्क्रीन · join = जुड़ें / शामिल हों · halaqah = हलक़ा (हलक़े में) · garden = बाग़
//   phone = फ़ोन · points = पॉइंट · buzz (the phone) = वाइब्रेशन
//   "you": आप, for one person and for a whole team alike. Buttons: the short polite form (भेजें).
//   question = सवाल · answer = जवाब · clue = इशारा · guess = अंदाज़ा · lock in = पक्का करें · board = बोर्ड
//   group = ग्रुप · tile = टुकड़ा · mosaic = मोज़ेक · slide = स्लाइड · the Buzzer round's button = दबाएँ (not वाइब्रेशन)
//   category = कैटेगरी · turn = बारी · check-in = हाज़िरी · tap = टैप करें
//   A team's name is put in as "बारी: {name}" or "सही बताया: {name}", so that no ending has to follow a name the team typed.
// Least sure:
//   'teacher' = टीचर rather than उस्ताद or शिक्षक: everyday, and it does not change for a woman teacher.
//   'Top Answers' = सबसे आम जवाब (the answers most people gave); 'Word cloud' = शब्दों का बादल (a calque).
//   'Multiple choice' = मल्टिपल चॉइस (as said in Indian schools); 'Leaderboard' = स्कोरबोर्ड.
//   '1st' etc. are oblique (पहले, दूसरे, {n}वें) because they always come before नंबर पर.
//   'Let's recite together' / 'Recite together' use पढ़ें, not तिलावत, as the words may not be the Qur'an.
//   'Send the word' (one word) leaves the number out: शब्द भेजें.
export const dir = 'ltr';
// Hindi has one form for 0 and 1 (1 टीम) and another from 2 on (2 टीमें).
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
  'Language': 'भाषा',
  'Close': 'बंद करें',

  // the start page
  'Enter the code on the big screen': 'बड़ी स्क्रीन पर दिखा कोड डालें',
  'Join code': 'जुड़ने का कोड',
  'CODE': 'कोड',
  'Join': 'जुड़ें',
  'Type the five-letter code from the big screen.': 'बड़ी स्क्रीन पर दिखा पाँच अक्षरों का कोड लिखें।',
  'Could not check that code. Check the internet connection and try again.': 'कोड जाँचा नहीं जा सका। इंटरनेट कनेक्शन देखकर फिर से कोशिश करें।',
  'No halaqah is using that code right now.': 'अभी कोई हलक़ा यह कोड इस्तेमाल नहीं कर रहा है।',
  'Sign in': 'साइन इन',
  'Students and teachers': 'स्टूडेंट और टीचर',
  'Teacher dashboard': 'टीचर डैशबोर्ड',
  'My garden': 'मेरा बाग़',
  'Open as the big screen': 'बड़ी स्क्रीन के तौर पर खोलें',
  'Sign out ({name})': 'साइन आउट ({name})',
  'Sign out': 'साइन आउट',

  // a team phone: choosing a name
  'Set up your team': 'अपनी टीम बनाएँ',
  'Join in': 'शामिल हों',
  'Team name': 'टीम का नाम',
  'Your name': 'आपका नाम',
  'Agree on a name together': 'मिलकर एक नाम तय करें',
  'Emblem': 'निशान',
  'Colour': 'रंग',
  'Colour {n}': 'रंग {n}',
  'Type a team name.': 'टीम का नाम लिखें।',
  'Type your name.': 'अपना नाम लिखें।',
  'No halaqah is using the code {code}': 'यह कोड कोई हलक़ा इस्तेमाल नहीं कर रहा: {code}',
  'Try another code': 'दूसरा कोड आज़माएँ',
  'Sign in to your student page on this phone, and coming to the halaqah brings a rose bush to your garden.': 'इस फ़ोन पर अपने स्टूडेंट पेज में साइन इन करें, तो हलक़े में आने पर आपके बाग़ में गुलाब का एक पौधा लगेगा।',
  'You are checked in: a rose bush for coming to the halaqah is waiting in your garden.': 'आपकी हाज़िरी लग गई: हलक़े में आने के लिए गुलाब का एक पौधा आपके बाग़ में आपका इंतज़ार कर रहा है।',
  'My team already has a phone': 'मेरी टीम के पास पहले से एक फ़ोन है',
  'Your check-in could not be saved yet.': 'आपकी हाज़िरी अभी सेव नहीं हो पाई।',
  'Try again': 'फिर से कोशिश करें',
  'You are checked in': 'आपकी हाज़िरी लग गई',
  'Put your phone away and enjoy the halaqah. A rose bush for coming is waiting in your garden.': 'फ़ोन रख दें और हलक़े का लुत्फ़ उठाएँ। आने के लिए गुलाब का एक पौधा आपके बाग़ में आपका इंतज़ार कर रहा है।',
  'Set up a team on this phone instead': 'इसके बजाय इस फ़ोन पर टीम बनाएँ',

  // a team phone: waiting for the start
  'You are in': 'आप शामिल हो गए',
  'Your name will show on the big screen once the teacher approves it.': 'टीचर के मंज़ूरी देते ही नाम बड़ी स्क्रीन पर दिखेगा।',
  'Watch the big screen. The halaqah will start soon.': 'बड़ी स्क्रीन पर नज़र रखें। हलक़ा जल्द ही शुरू होगा।',
  '{n} team in so far|{n} teams in so far': ['अब तक {n} टीम शामिल हुई है', 'अब तक {n} टीमें शामिल हुई हैं'],
  '{n} in so far': 'अब तक शामिल: {n}',
  'Big screen': 'बड़ी स्क्रीन',
  'Your phone can rest.': 'आपका फ़ोन अब आराम कर सकता है।',
  'Buzz on': 'वाइब्रेशन चालू',
  'Buzz off': 'वाइब्रेशन बंद',
  'Stop this phone buzzing': 'इस फ़ोन का वाइब्रेशन बंद करें',
  'Let this phone buzz again': 'इस फ़ोन का वाइब्रेशन फिर चालू करें',

  // a team phone: asking the teacher
  'Ask a question': 'सवाल पूछें',
  'Only the teacher sees this, and your team’s name is not shown with it.': 'इसे सिर्फ़ टीचर देखेंगे, और इसके साथ आपकी टीम का नाम नहीं दिखेगा।',
  'Type your question': 'अपना सवाल लिखें',
  'Cancel': 'रद्द करें',
  'Send': 'भेजें',
  'Sent to the teacher': 'टीचर को भेज दिया गया',
  'That was not sent. Try again.': 'भेजा नहीं जा सका। फिर से कोशिश करें।',

  // a team phone: the end (the closing words themselves are the teacher's and are never translated)
  'Leaderboard': 'स्कोरबोर्ड',
  'You are {place}': 'आप {place} नंबर पर हैं',
  'You finished {place} with {n} points.': '{n} पॉइंट के साथ आप {place} नंबर पर रहे।',
  '1st': 'पहले',
  '2nd': 'दूसरे',
  '3rd': 'तीसरे',
  '{n}th': '{n}वें',

  // on every page: the connection
  'No connection. Stay on this page: it carries on by itself.': 'कनेक्शन नहीं है। इसी पेज पर रहें: कनेक्शन लौटते ही यह अपने-आप चल पड़ेगा।',
  'Connected again': 'फिर से जुड़ गया',
  'This page could not load': 'यह पेज खुल नहीं सका',
  'Check the internet connection, then try again.': 'इंटरनेट कनेक्शन देखें, फिर से कोशिश करें।',
  'Back to the start': 'शुरुआत पर लौटें',
  'Could not connect': 'कनेक्शन नहीं हो सका',

  // a team phone: a question
  'Multiple choice': 'मल्टिपल चॉइस',
  'True or false': 'सही या ग़लत',
  'Fill in the blank': 'ख़ाली जगह भरें',
  'Matching': 'जोड़ी मिलाएँ',
  'Put in order': 'सही क्रम में लगाएँ',
  'Closest guess': 'सबसे क़रीबी अंदाज़ा',
  'Short answer': 'छोटा जवाब',
  'Poll': 'राय',
  'Top Answers': 'सबसे आम जवाब',
  'Word cloud': 'शब्दों का बादल',
  'Clue by clue': 'इशारा दर इशारा',
  'Find it on the picture': 'तस्वीर में ढूँढें',
  'Get ready.': 'तैयार हो जाएँ।',
  'Get ready. Read the question together.': 'तैयार हो जाएँ। मिलकर सवाल पढ़ें।',
  'Think it over: answers open in {n}': 'सोच लें: जवाब {n} सेकंड में खुलेंगे',
  'Talk it over with your team: answers open in {n}': 'अपनी टीम से बात कर लें: जवाब {n} सेकंड में खुलेंगे',
  'True': 'सही',
  'False': 'ग़लत',
  'Choose an answer': 'एक जवाब चुनें',
  'Lock in': 'पक्का करें',
  'Opens soon': 'जल्द खुलेगा',
  'Tap one on the left, then its match on the right.': 'बाईं ओर किसी एक पर टैप करें, फिर दाईं ओर उसकी जोड़ी पर।',
  'Match all {n}': 'सभी {n} की जोड़ी मिलाएँ',
  'Tap them in order, first to last. Tap one again to take it back.': 'पहले से आख़िरी तक, क्रम से टैप करें। वापस लेने के लिए उस पर फिर टैप करें।',
  '{n} of {all} placed': 'क्रम में लगे: {n}/{all}',
  'Your number': 'आपकी संख्या',
  'Write your answer together': 'मिलकर जवाब लिखें',
  'Type the missing word': 'छूटा हुआ शब्द लिखें',
  'Your guess for this clue': 'इस इशारे पर आपका अंदाज़ा',
  '{n} answer is hidden on the board.|{n} answers are hidden on the board.': ['बोर्ड पर {n} जवाब छिपा है।', 'बोर्ड पर {n} जवाब छिपे हैं।'],
  'Your team has {n} guess.|Your team has {n} guesses.': ['आपकी टीम {n} अंदाज़ा लगा सकती है।', 'आपकी टीम {n} अंदाज़े लगा सकती है।'],
  'Guess {n}': 'अंदाज़ा {n}',
  'Lock in {n} of {all}': 'पक्का करें ({n}/{all})',
  'Up to {n} words or short phrases. The teacher chooses which go on the big screen.': 'ज़्यादा से ज़्यादा {n} शब्द या छोटे जुमले। कौन-से बड़ी स्क्रीन पर जाएँगे, यह टीचर चुनेंगे।',
  'Word {n}': 'शब्द {n}',
  'Word {n} (if you like)': 'शब्द {n} (चाहें तो)',
  'Send the word|Send {n} words': ['शब्द भेजें', '{n} शब्द भेजें'],
  'Type a word': 'एक शब्द लिखें',
  'Right now a right answer is worth {n} points.': 'अभी सही जवाब पर {n} पॉइंट मिलेंगे।',
  'You can try once with every clue: guess now, or wait for the next one.': 'हर इशारे पर एक बार कोशिश कर सकते हैं: अभी अंदाज़ा लगाएँ, या अगले इशारे का इंतज़ार करें।',
  'The picture of this question': 'इस सवाल की तस्वीर',
  'Make the picture bigger': 'तस्वीर बड़ी करें',
  'Make the picture smaller': 'तस्वीर छोटी करें',
  'Tap the picture': 'तस्वीर पर टैप करें',
  'Lock in this place': 'यह जगह पक्की करें',
  'Locked in': 'पक्का हो गया',
  'Answer coming up.': 'जवाब आने वाला है।',
  'Time is up': 'वक़्त ख़त्म',
  'What you had was sent for you. Answer on the big screen.': 'आपने जो भरा था, वह भेज दिया गया। जवाब बड़ी स्क्रीन पर।',
  'Sent': 'भेज दिया',
  'Words soon on the big screen.': 'शब्द जल्द ही बड़ी स्क्रीन पर।',
  'See the big screen.': 'बड़ी स्क्रीन देखें।',
  'You have it, on the very first clue!': 'पहले ही इशारे पर बूझ लिया!',
  'You have it!': 'बूझ लिया!',
  'Keep it secret. The others are still guessing.': 'किसी को न बताएँ। बाक़ी अभी अंदाज़ा लगा रहे हैं।',
  'Not this one': 'यह नहीं',
  'You can try again when the next clue comes.': 'अगला इशारा आने पर फिर कोशिश कर सकते हैं।',
  'That was the last clue. Answer on the big screen.': 'यह आख़िरी इशारा था। जवाब बड़ी स्क्रीन पर।',

  // a team phone: slides and memorise
  'Listen along.': 'ध्यान से सुनें।',
  'Listen for': 'इस पर ध्यान दें',
  'Show the slides here': 'स्लाइड यहाँ दिखाएँ',
  'Hide the slides': 'स्लाइड छिपाएँ',
  'Show the words here': 'शब्द यहाँ दिखाएँ',
  'Hide the words': 'शब्द छिपाएँ',
  'Let\'s recite together': 'आइए, मिलकर पढ़ें',
  'Look at the big screen and say the words with everyone. When a word is covered, fill it in from memory.': 'बड़ी स्क्रीन देखें और सबके साथ शब्द बोलें। कोई शब्द छिप जाए तो उसे याद से बोलें।',
  'Learn by heart': 'ज़बानी याद करें',
  'Recite together': 'मिलकर पढ़ें',
  'All words showing': 'सभी शब्द दिख रहे हैं',
  'A quarter covered': 'एक चौथाई छिपा',
  'Half covered': 'आधा छिपा',
  'Three quarters covered': 'तीन चौथाई छिपा',
  'Every word covered': 'हर शब्द छिपा',

  // a team phone: the answer
  'Correct': 'सही',
  'Not this time': 'इस बार नहीं',
  'No answer sent': 'कोई जवाब नहीं भेजा गया',
  'The answer was: {answer}': 'जवाब था: {answer}',
  'The answer was {answer}.': 'जवाब था: {answer}।',
  '+{n} point|+{n} points': ['+{n} पॉइंट', '+{n} पॉइंट'],
  'On the very first clue!': 'पहले ही इशारे पर!',
  'The team that picked was right too, so you get half': 'चुनने वाली टीम भी सही थी, इसलिए आपको आधे पॉइंट मिले',
  'The team that picked missed it, so you get them all': 'चुनने वाली टीम चूक गई, इसलिए सारे पॉइंट आपके',
  'All correct': 'सब सही',
  '{n} of {all} right': '{all} में से {n} सही',
  'Answer on the big screen.': 'जवाब बड़ी स्क्रीन पर।',
  'Closest!': 'सबसे क़रीब!',
  'Not the closest': 'सबसे क़रीब नहीं',
  'You found it!': 'ढूँढ लिया!',
  'Very near': 'बहुत क़रीब',
  'The teacher picked out your answer.': 'टीचर ने आपका जवाब चुना।',
  'Answer sent': 'जवाब भेज दिया गया',
  'Answers are closed': 'जवाब देना बंद',
  'Thank you for taking part.': 'हिस्सा लेने के लिए शुक्रिया।',
  'Thank you for your words': 'आपके शब्दों के लिए शुक्रिया',
  'Words are closed': 'शब्द भेजना बंद',
  'How the room voted': 'सबने कैसे वोट दिया',
  'Your vote': 'आपका वोट',

  // a team phone: Top Answers
  'You found {n} of {all}': 'आपको {all} में से {n} जवाब मिले',
  '{n} found so far': 'अब तक मिले: {n}',
  'None of your guesses were on the board': 'आपका कोई अंदाज़ा बोर्ड पर नहीं था',
  'Guessing is closed': 'अंदाज़े लगाना बंद',
  'The answers are being turned over': 'जवाब खोले जा रहे हैं',
  'Not turned over yet': 'अभी खुला नहीं',
  '{n} on the board': 'बोर्ड पर {n}',
  'Taking turns: this round is played out loud. Your turn will show here.': 'बारी-बारी से: यह राउंड बोलकर खेला जाता है। आपकी बारी आने पर यहाँ दिखेगी।',
  'Your turn!': 'आपकी बारी!',
  'Agree on a guess together, then say it out loud to the teacher.': 'मिलकर एक अंदाज़ा तय करें, फिर टीचर को ज़ोर से बताएँ।',
  'Sitting out this board': 'इस बोर्ड पर आपका खेल ख़त्म',
  '{n} misses.': '{n} ग़लत अंदाज़े।',
  'Listen in: the other teams are still guessing.': 'सुनते रहें: बाक़ी टीमें अभी अंदाज़ा लगा रही हैं।',
  'The answers are being turned over.': 'जवाब खोले जा रहे हैं।',
  '{name}’s turn': 'बारी: {name}',
  'Listen in': 'सुनते रहें',
  'Listen in, and get your next guess ready.': 'सुनते रहें, और अपना अगला अंदाज़ा तैयार रखें।',
  'Your team has {n} of {all} misses.': 'आपकी टीम के ग़लत अंदाज़े: {all} में से {n}।',
  'Next team': 'अगली टीम',

  // a team phone: the Question Board
  'Question Board': 'सवालों का बोर्ड',
  'Every question has been played': 'सारे सवाल खेले जा चुके हैं',
  'Your pick!': 'चुनने की बारी आपकी!',
  '{name} picks next.': 'अगली चुनने की बारी: {name}।',
  'Category {n}': 'कैटेगरी {n}',
  'Played': 'खेला जा चुका',
  '{n} point|{n} points': ['{n} पॉइंट', '{n} पॉइंट'],
  'Your pick: {n} points if you are right.': 'आपकी पसंद: सही जवाब पर {n} पॉइंट।',
  'The other team': 'दूसरी टीम',
  '{name} picked this one. A right answer gives you {half} points, or all {all} if they miss it.': 'इसे चुना है: {name}। सही जवाब पर आपको {half} पॉइंट मिलेंगे, और अगर वे चूक जाएँ तो पूरे {all}।',

  // a team phone: the Buzzer round
  'Get ready to buzz': 'बटन दबाने के लिए तैयार रहें',
  'Listen to the question. The button appears when the teacher opens the buzzers.': 'सवाल सुनें। टीचर के बज़र खोलते ही यहाँ बटन आ जाएगा।',
  'Get ready. The button appears when the teacher opens the buzzers.': 'तैयार रहें। टीचर के बज़र खोलते ही यहाँ बटन आ जाएगा।',
  'Question {n}': 'सवाल {n}',
  'Question {n} of {all}': 'सवाल {n}/{all}',
  'Buzz': 'दबाएँ',
  'Buzzed': 'दबा दिया',
  'Know it? Be the first to press.': 'जानते हैं? सबसे पहले दबाएँ।',
  'Sent.': 'भेज दिया।',
  'That did not go through. Press again.': 'नहीं पहुँचा। फिर से दबाएँ।',
  'Sit this one out': 'इस सवाल पर रुकें',
  'You have had your go at this question. You are back in for the next one.': 'इस सवाल पर आप अपनी बारी ले चुके हैं। अगले सवाल पर फिर खेल सकते हैं।',
  'Your team has had its go at this question. You are back in for the next one.': 'इस सवाल पर आपकी टीम अपनी बारी ले चुकी है। अगले सवाल पर फिर खेल सकते हैं।',
  'You are in first!': 'सबसे पहले आपने दबाया!',
  'Say your answer out loud to the teacher.': 'अपना जवाब टीचर को ज़ोर से बताएँ।',
  'Another team': 'कोई दूसरी टीम',
  '{name} got in first': 'सबसे पहले दबाया: {name}',
  'Just ahead of you.': 'आपसे ज़रा पहले।',
  'Listen to their answer. If it is wrong, the buzzers open again.': 'उनका जवाब सुनें। ग़लत हुआ तो बज़र फिर खुलेंगे।',
  'Right!': 'सही!',
  '{name} got it': 'सही बताया: {name}',
  'The answer: {answer}': 'जवाब: {answer}',
  'No one got this one': 'इसका जवाब कोई नहीं दे पाया',
  'Round over': 'राउंड ख़त्म',
  'You got {n} right: +{p} points.': 'आपके {n} जवाब सही: +{p} पॉइंट।',
  'Your team got {n} right: +{p} points.': 'आपकी टीम के {n} जवाब सही: +{p} पॉइंट।',
  'Results on the big screen.': 'नतीजे बड़ी स्क्रीन पर।',

  // a team phone: the teacher's tools
  'Picking a team': 'टीम चुनी जा रही है',
  'Your team is up': 'आपकी टीम की बारी',
  'Eyes on the teacher.': 'टीचर की ओर देखें।',
  '{name} is up': 'बारी: {name}',
  'New team': 'नई टीम',
  'Countdown': 'उलटी गिनती',
  'Paused': 'रुका हुआ',
  'Picking one': 'एक चुना जा रहा है',
  'Picking a number': 'एक संख्या चुनी जा रही है',
  'Picked': 'चुना गया',
  'One of {n}': '{n} में से एक',
  'The number is': 'संख्या है',
  'From 1 to {n}': '1 से {n} तक',
  'Your groups': 'आपके ग्रुप',
  'You are in the {name} group': 'आपका ग्रुप: {name}',
  'Ask the teacher which group to join.': 'किस ग्रुप में जाना है, टीचर से पूछें।',
  'No one yet': 'अभी कोई नहीं',
  'Green': 'हरा',
  'Blue': 'नीला',
  'Red': 'लाल',
  'Gold': 'सुनहरा',
  'Purple': 'बैंगनी',
  'Teal': 'फ़िरोज़ी',

  // a team phone: play together (the mosaic)
  'Our mosaic: {n} of {all} tiles': 'हमारा मोज़ेक: {all} में से {n} टुकड़े',
  'Mosaic: {n} of {all} tiles': 'मोज़ेक: {all} में से {n} टुकड़े',
  'Every point any team earns lays another tile. Eyes up.': 'किसी भी टीम के हर पॉइंट से एक और टुकड़ा जुड़ता है। बड़ी स्क्रीन देखें।',
  'The mosaic is complete. Points from now on inlay it with gold.': 'मोज़ेक पूरा हो गया। अब से हर पॉइंट उसमें सोने की नक़्क़ाशी जोड़ेगा।',
  'Together you completed the mosaic: all {n} tiles.': 'आप सबने मिलकर मोज़ेक पूरा किया: सभी {n} टुकड़े।',
  'Together you laid {n} of {all} tiles.': 'आप सबने मिलकर {all} में से {n} टुकड़े लगाए।',

  // ---------- added (the big screen in one language per halaqah, and sentences that came with three merged branches) ----------
  // The translator's own notes on these lines:
  // Hindi (हिन्दी): the base sentences ADDED (the big screen's fixed words, the Buzzer round, the mosaic, the
  // page turner, the way back, a student's lesson as the teacher reads it, the big screen's language). The lead puts them at
  // the end of `words` in app/lang/hi.js. Most are shown on the BIG SCREEN, read by a whole room from far away: short and plain.
  // Written by the AI translator and read through a second time by it, every line beside its English; not by a
  // native speaker.
  // Words used throughout (the same as hi.js, hi-class.js and hi-lead.js):
  //   team = टीम · question = सवाल · answer = जवाब · clue = इशारा · guess = अंदाज़ा · board = बोर्ड · points = पॉइंट
  //   Buzzer round = बज़र राउंड · the buzzers = बज़र · press = दबाएँ · tile = टुकड़ा · mosaic = मोज़ेक · inlay with gold =
  //   सोने की नक़्क़ाशी · lock in = पक्का करें · join = जुड़ें / शामिल हों · code = कोड · page = पेज · start page = शुरुआती पेज
  //   garden = बाग़ · halaqah = हलक़ा · Hadith = हदीस · Qur'an = क़ुरआन · organizer = ऑर्गनाइज़र · reference = हवाला
  //   "you": आप. A team's name stands free ("बारी: {name}", "({name}) को"), never with an ending glued to it.
  //   "{n} of {all}" as a bare count is {n}/{all}; in a sentence it is "{all} में से {n}".
  // Least sure:
  //   'A question from the room' = हलक़े से एक सवाल (the room is the halaqah; हाज़िरीन would be harder for a child).
  //   'On one phone per team, go to' / 'and enter the code': two halves around the web address, as हर टीम के एक फ़ोन पर यह
  //     पता खोलें / और कोड डालें.
  //   'or go to {place} and enter' = या {place} पर जाकर यह डालें (the code follows it on the screen).
  //   'buzzed in first' = सबसे पहले दबाया, shown under the team's name without ने.
  //   'Only where it is from. The teacher adds the words from a source.'
  // Read through a second time by the translator, every line beside its English (PLAN.md decision 14). Buzzer round = बज़र राउंड,
  // the buzzers = बज़र (as in hi-lead.js); tile = टुकड़ा; lock in = पक्का करें.

  // the Buzzer round on the big screen (app/js/buzzer.js)
  'Buzzer round': 'बज़र राउंड',
  'Team': 'टीम',
  'How the round went': 'राउंड कैसा रहा',
  'No right answers this round': 'इस राउंड में कोई सही जवाब नहीं',
  '{n} right': '{n} सही',
  'and {n} more team|and {n} more teams': ['और {n} टीम', 'और {n} टीमें'],
  'Well tried, everyone.': 'सबने अच्छी कोशिश की।',
  'This round was not played.': 'यह राउंड नहीं खेला गया।',
  'A team': 'एक टीम',
  'The answer': 'जवाब',
  'buzzed in first': 'सबसे पहले दबाया',
  'The buzzers are open again': 'बज़र फिर खुल गए',
  'The buzzers are open': 'बज़र खुले हैं',
  'Press the button on your phone': 'अपने फ़ोन पर बटन दबाएँ',
  'The buzzers open once the question has been read': 'सवाल पढ़े जाने के बाद बज़र खुलेंगे',
  'Listen to the question': 'सवाल सुनें',
  'The buzzers open once it has been read': 'सवाल पढ़े जाते ही बज़र खुलेंगे',

  // a lesson a student made, as the teacher reads it (app/js/classroom.js)
  'Give your lesson a name.': 'अपने सबक़ का नाम रखें।',
  'Add at least one slide or question.': 'कम से कम एक स्लाइड या सवाल जोड़ें।',
  'One part is not finished yet. It has a small sign beside it.': 'एक हिस्सा अभी पूरा नहीं हुआ। उसके पास एक छोटा निशान है।',
  '{n} parts are not finished yet. They have a small sign beside them.': '{n} हिस्से अभी पूरे नहीं हुए। उनके पास एक छोटा निशान है।',
  'Answer: {key}': 'जवाब: {key}',
  'No reference given': 'कोई हवाला नहीं दिया गया',
  'Only where it is from. The teacher adds the words from a source.': 'सिर्फ़ यह कि कहाँ से है। अल्फ़ाज़ टीचर किसी ज़रिये से जोड़ेंगे।',
  'Not written yet': 'अभी लिखा नहीं गया',
  'right answer': 'सही जवाब',
  'What they want to say: {notes}': 'वे क्या कहना चाहते हैं: {notes}',

  // Word cloud, Clue by clue, the pages of a long page, the way back (cloud.js, clues.js, pages.js, logo.js, main.js)
  'Send up to three words from your phone': 'अपने फ़ोन से ज़्यादा से ज़्यादा तीन शब्द भेजें',
  '{n} more clue|{n} more clues': ['{n} इशारा और', '{n} इशारे और'],
  'That was the last clue': 'यह आख़िरी इशारा था',
  '{n} of {all}': '{n}/{all}',
  'Back to my garden': 'अपने बाग़ पर लौटें',
  'Back to the start page': 'शुरुआती पेज पर लौटें',
  '{name}: back to my garden': '{name}: अपने बाग़ पर लौटें',
  '{name}: back to the start page': '{name}: शुरुआती पेज पर लौटें',
  'This part is not switched on for you': 'यह हिस्सा आपके लिए चालू नहीं है',
  'The organizer of this site chooses what each teacher can do.': 'हर टीचर क्या कर सकता है, यह इस साइट का ऑर्गनाइज़र चुनता है।',
  'More of this page': 'इस पेज का बाक़ी हिस्सा',
  'Back one page': 'एक पेज पीछे',
  'Next page': 'अगला पेज',
  'Page {n} of {all}': 'पेज {n}/{all}',
  'Larger letters': 'बड़े अक्षर',
  'Everything is bigger and the pages scroll. Only on this phone or computer.': 'सब कुछ बड़ा दिखता है और पेज स्क्रॉल होते हैं। सिर्फ़ इस फ़ोन या कंप्यूटर पर।',
  'Hides the phone’s bar with the time and notifications. Only on this phone.': 'फ़ोन की वह पट्टी छिपा देता है जिसमें समय और सूचनाएँ होती हैं। सिर्फ़ इस फ़ोन पर।',
  'This phone still opens the app without that bar. The bar comes back by itself within a few days, or at once if you take the app off your home screen and add it again.': 'यह फ़ोन अभी भी ऐप को उस पट्टी के बिना खोलता है। पट्टी कुछ दिनों में अपने आप लौट आती है, या तुरंत, अगर आप ऐप को होम स्क्रीन से हटाकर फिर से जोड़ें।',

  // the mosaic on the big screen (app/js/mosaic.js)
  'All {n} tiles laid, and {gold} inlaid with gold': 'सभी {n} टुकड़े लग गए, और {gold} पर सोने की नक़्क़ाशी',
  'All {n} tiles laid': 'सभी {n} टुकड़े लग गए',
  'Every point any team earned laid a tile': 'किसी भी टीम के हर पॉइंट से एक टुकड़ा जुड़ा',
  'Every point any team earns lays another tile': 'किसी भी टीम के हर पॉइंट से एक और टुकड़ा जुड़ता है',
  'Our mosaic is complete': 'हमारा मोज़ेक पूरा हो गया',
  'Together you completed it.': 'आप सबने मिलकर इसे पूरा किया।',
  'Together you laid {n} tile.|Together you laid {n} tiles.': ['आप सबने मिलकर {n} टुकड़ा लगाया।', 'आप सबने मिलकर {n} टुकड़े लगाए।'],

  // the big screen (app/js/stage.js, spot.js, tools.js, top-turns.js, view-tv.js)
  'Join at {place} with code {code}': 'जुड़ें: {place} · कोड {code}',
  'Join the halaqah': 'हलक़े में शामिल हों',
  'One phone per team: scan with your camera': 'हर टीम का एक फ़ोन: कैमरे से स्कैन करें',
  'or go to {place} and enter': 'या {place} पर जाकर यह डालें',
  'On one phone per team, go to': 'हर टीम के एक फ़ोन पर यह पता खोलें',
  'and enter the code': 'और कोड डालें',
  '{n} team is in|{n} teams are in': ['{n} टीम शामिल हुई', '{n} टीमें शामिल हुईं'],
  'Waiting for teams': 'टीमों का इंतज़ार है',
  'A question from the room': 'हलक़े से एक सवाल',
  'Our class garden': 'हमारी क्लास का बाग़',
  '{name}’s garden': 'बाग़: {name}',
  'The garden is being prepared': 'बाग़ तैयार हो रहा है',
  'Hadith': 'हदीस',
  'Qur’an': 'क़ुरआन',
  '{name} picks next': 'अगली बारी चुनने की: {name}',
  '{name} picked this one': 'इसे चुना है: {name}',
  '{n} answer on the board|{n} answers on the board': ['बोर्ड पर {n} जवाब'],
  '{n} clue. The earlier you know it, the more points you get|{n} clues. The earlier you know it, the more points you get': ['{n} इशारा। जितनी जल्दी बूझें, उतने ज़्यादा पॉइंट', '{n} इशारे। जितनी जल्दी बूझें, उतने ज़्यादा पॉइंट'],
  'Get ready': 'तैयार हो जाएँ',
  '{all} points for {name}, {half} for every other team that is right. If {name} misses it, the others can win all {all}.': 'चुनने वाली टीम ({name}) को {all} पॉइंट, सही बताने वाली हर दूसरी टीम को {half}। अगर {name} चूक जाए, तो बाक़ी टीमें पूरे {all} जीत सकती हैं।',
  '{all} points for {name}, {half} for the other team. If {name} misses it, the other team can win all {all}.': 'चुनने वाली टीम ({name}) को {all} पॉइंट, दूसरी टीम सही हो तो उसे {half}। अगर {name} चूक जाए, तो दूसरी टीम पूरे {all} जीत सकती है।',
  '{n} of {all} have it': '{all} में से {n} ने बूझ लिया',
  'All locked in': 'सबने पक्का कर दिया',
  '{n} of {all} locked in': '{all} में से {n} ने पक्का किया',
  'Type your answer on your phone': 'अपना जवाब फ़ोन पर लिखें',
  'Write your answer on your phone': 'अपना जवाब फ़ोन पर लिखें',
  'Thank you for your answers': 'आपके जवाबों के लिए शुक्रिया',
  'No answers came in': 'कोई जवाब नहीं आया',
  'No team was close this time': 'इस बार कोई टीम क़रीब नहीं पहुँची',
  '{n} of {all} team found it or came closest|{n} of {all} teams found it or came closest': ['ढूँढ लिया या सबसे क़रीब: {all} में से {n}'],      // the form is chosen by {all}, not by {n} (set by the lead)
  'The team got it all right!': 'टीम ने सब सही बताया!',
  'The team got it!': 'टीम ने सही बताया!',
  'Both teams got it all right!': 'दोनों टीमों ने सब सही बताया!',
  'Both teams got it!': 'दोनों टीमों ने सही बताया!',
  'All {n} teams got it all right!': 'सभी {n} टीमों ने सब सही बताया!',
  'All {n} teams got it!': 'सभी {n} टीमों ने सही बताया!',
  'No team got this one': 'इसे कोई टीम नहीं बता पाई',
  '{n} of {all} team got it all right|{n} of {all} teams got it all right': ['सब सही बताया: {all} में से {n}'],      // the form is chosen by {all}, not by {n} (set by the lead)
  '{n} of {all} team got it|{n} of {all} teams got it': ['सही बताया: {all} में से {n}'],      // the form is chosen by {all}, not by {n} (set by the lead)
  'Closest guess: {n}': 'सबसे क़रीबी अंदाज़ा: {n}',
  '{a} and {b}': '{a} और {b}',
  'Agree on a number and type it on your phone': 'मिलकर एक संख्या तय करें और फ़ोन पर लिखें',
  'Talk it over': 'आपस में बात करें',
  'Answer now': 'अब जवाब दें',
  'Final standings': 'आख़िरी स्कोरबोर्ड',
  'No teams yet': 'अभी कोई टीम नहीं',
  'Points this season': 'इस सीज़न के पॉइंट',
  '{n} halaqah so far|{n} halaqahs so far': ['अब तक {n} हलक़ा', 'अब तक {n} हलक़े'],
  '{n} week|{n} weeks': ['{n} हफ़्ता', '{n} हफ़्ते'],
  'No points yet this season': 'इस सीज़न में अभी कोई पॉइंट नहीं',
  '{name}, you are up': 'आपकी बारी: {name}',
  'Teams take turns to say a guess out loud': 'टीमें बारी-बारी से ज़ोर से अंदाज़ा बताती हैं',
  '{name}, your turn: say a guess out loud': 'बारी: {name}। ज़ोर से अंदाज़ा बताएँ',
  'Every answer has been found': 'सारे जवाब मिल गए',
  'Every team is out of turns on this board': 'इस बोर्ड पर किसी टीम की बारी नहीं बची',
  'Here is what was left on the board': 'बोर्ड पर ये जवाब बाक़ी थे',
  'Back': 'वापस',
  'Full screen': 'फ़ुल स्क्रीन',

  // the start sheet and the remote: the big screen's language (view-lead.js, view-remote.js)
  'Big screen language': 'बड़ी स्क्रीन की भाषा',
  'Each phone still chooses its own language.': 'हर फ़ोन अपनी भाषा अब भी ख़ुद चुनता है।',

  // a lost connection, a screen that failed, a lesson of one’s own switched off (view-play.js, ui.js, view-portal.js, view-editor.js)
  'Something went wrong on this screen.': 'इस स्क्रीन पर कुछ गड़बड़ हो गई।',
  'Your answer came too late': 'आपका जवाब देर से पहुँचा',
  'There was no connection. Show your answer to the teacher:': 'कनेक्शन नहीं था। अपना जवाब टीचर को दिखाएँ:',
  'There was no connection. Tell the teacher.': 'कनेक्शन नहीं था। टीचर को बताएँ।',
  'Your teacher has switched making lessons off for the class.': 'आपके टीचर ने क्लास के लिए सबक़ बनाना बंद कर दिया है।',
  'That did not work. Try again.': 'यह नहीं हो सका। फिर से कोशिश करें।',
  'Open this one?': 'यह सवाल खोलें?',
  'Choose another': 'कोई और चुनें',
  'Open it': 'खोलें',
  'There is no connection. Tell the teacher which one you picked.': 'कनेक्शन नहीं है। टीचर को बताएँ कि आपने कौन-सा चुना।',
  'Your pick is waiting. Tell the teacher: it opens as soon as their remote is awake.': 'आपकी पसंद इंतज़ार में है। टीचर को बताएँ: उनके रिमोट की स्क्रीन चालू होते ही सवाल खुल जाएगा।',
  'One moment: it is about to open.': 'एक पल रुकें, सवाल खुलने वाला है।',
  'Tap the question you want.': 'जो सवाल चाहिए, उस पर टैप करें।',
  'Agree on a question together, then tap it.': 'मिलकर एक सवाल तय करें, फिर उस पर टैप करें।',
  'Your pick is sent': 'आपकी पसंद भेज दी गई',

  // the last look through the site (ui.js, stage.js, view-play.js)
  'What is this?': 'यह क्या है?',
  'Scan with your camera': 'कैमरे से स्कैन करें',
  'On your phone, go to': 'अपने फ़ोन पर यह पता खोलें',
  'Waiting for everyone to join': 'सबके जुड़ने का इंतज़ार है',
  'Someone new': 'कोई नया',
  'The halaqah has ended': 'हलक़ा ख़त्म हो गया',
  // app/js/settings.js: the closing words on the big screen; the greeting before it stays as it is
  'See you next week.': 'अगले हफ़्ते मिलते हैं।',
};
