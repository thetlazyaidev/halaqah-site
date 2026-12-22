// Names stay names. The second look at a
// translated line, beside arabicLost in lesson-say.js: when the English line holds a name of the list, the translated line must hold that
// name too, in ANY way it is known to be written: in that language, in an English spelling or in Arabic. Loaded only by the teacher's pages
// for a lesson's translations (say-sheet.js, view-words.js) and never by a phone.
// When in doubt a line passes: a loose look only misses a lost name, a strict one cries wolf at a teacher who cannot read the language.
// It cannot know that "he" stands for the name, so a line with a pronoun is flagged too.
// words: lead
import { t } from './i18n.js';
import { lettersOf, normText } from './blocks.js';

// THE LIST, made by tools/translate/make-names.py from the checked research: never written by hand.
//   { en: [the English spellings], ar: [...], tr: [...], ... (every language of a lesson), never: { LANG: [words for God that never stand in for Allah] } }
//   '^form'   in a language: found inside everyday words too, so it counts only as a word of its own (alone() below)
//   '^form*'  the same, with anything after it        '^Form' in `en`: only with its capital ("a lot" and "his job" are no names)
// A language with no form is not checked for that name.
// `never`:  Such a word beside the name is fine ("There is no god but Allah"); in place of it the name is lost.
// NAMES: begin
export const NAMES = [
  { en: ['^Adam'], ar: ['^آدم'], ur: ['^آدم'], tr: ['Adem'], so: ['Aadam', '^Aadan', '^Adam'], fr: ['Adam'], bn: ['আদম', 'আদাম'], fa: ['^آدم'], bs: ['Adem'], sq: ['Adem'], hi: ['^आदम'], ps: ['آدم'], id: ['^Adam'] },
  { en: ['Idris', 'Idrees'], ar: ['إدريس'], ur: ['ادریس'], tr: ['İdris'], so: ['Idriis', 'Idris'], fr: ['Idris'], bn: ['ইদ্রিস', 'ইদরীস', 'ইদ্রীস', 'ইদরিস'], fa: ['ادریس'], bs: ['Idris'], sq: ['Idris'], hi: ['इदरीस', 'इद्रीस', 'इदरिस'], ps: ['ادریس'], id: ['Idris'] },
  { en: ['^Nuh', 'Noah', 'Nooh'], ar: ['^نوح'], ur: ['نوح'], tr: ['Nuh'], so: ['Nuux'], fr: ['^Noé', 'Nouh', '^Nuh'], bn: ['নূহ', 'নুহ'], fa: ['نوح'], bs: ['Nuh'], sq: ['Nuh'], hi: ['नूह', 'नुह'], ps: ['نوح'], id: ['^Nuh'] },
  { en: ['^Hud'], ar: ['^هود'], ur: ['^ہود'], tr: ['^Hud'], so: ['^Huud'], fr: ['^Houd', '^Hud'], bn: ['^হুদ', '^হূদ'], fa: ['^هود'], bs: ['^Hud'], sq: ['^Hud'], hi: ['^हूद'], ps: ['^هود'], id: ['^Hud'] },
  { en: ['Salih', 'Saleh', 'Saalih'], ar: ['^صالح'], ur: ['^صالح'], tr: ['Salih'], so: ['Saalax', 'Saalix'], fr: ['Salih', 'Saleh', 'Çalih'], bn: ['সালেহ', 'সালিহ', 'ছালেহ'], fa: ['^صالح'], bs: ['Salih'], sq: ['Salih'], hi: ['सालेह', 'सालिह'], ps: ['^صالح'], id: ['^Saleh', '^Salih', '^Shaleh', '^Shalih'] },
  { en: ['Ibrahim', 'Abraham', 'Ibraheem'], ar: ['إبراهيم'], ur: ['ابراہیم'], tr: ['İbrahim'], so: ['Ibraahiim', 'Ibraahim', 'Ibrahim'], fr: ['Abraham', 'Ibrahim'], bn: ['ইব্রাহিম', 'ইব্রাহীম', 'ইবরাহীম', 'ইবরাহিম'], fa: ['ابراهیم'], bs: ['Ibrahim'], sq: ['Ibrahim'], hi: ['इब्राहीम', 'इबराहीम', 'इब्राहिम', 'इबराहिम'], ps: ['ابراهیم'], id: ['Ibrahim'] },
  { en: ['^Lut', '^Lot'], ar: ['لوط'], ur: ['لوط'], tr: ['^Lut'], so: ['Luud', 'Luudh'], fr: ['^Loth', '^Lot', '^Lout', '^Lut'], bn: ['^লুত', '^লূত'], fa: ['لوط'], bs: ['^Lut'], sq: ['^Lut'], hi: ['^लूत'], ps: ['لوط'], id: ['Luth', '^Lut'] },
  { en: ['Ismail', 'Ishmael', 'Ismaeel'], ar: ['إسماعيل'], ur: ['اسماعیل', 'اسمعیل'], tr: ['İsmail'], so: ['Ismaaciil', 'Ismaciil'], fr: ['Ismaël', 'Ismail'], bn: ['ইসমাইল', 'ইসমাঈল'], fa: ['اسماعیل'], bs: ['Ismail'], sq: ['Ismail'], hi: ['इस्माईल', 'इसमाईल', 'इस्माइल', 'इसमाइल'], ps: ['اسماعیل', 'اسمعیل'], id: ['Ismail'] },
  { en: ['Ishaq', 'Isaac', 'Is-haq'], ar: ['إسحاق', 'إسحق'], ur: ['اسحاق', 'اسحٰق'], tr: ['İshak'], so: ['Isxaaq', 'Isxaq'], fr: ['Isaac', 'Ishaq'], bn: ['ইসহাক', 'ইসহাক্ব'], fa: ['اسحاق', 'اسحق'], bs: ['Ishak'], sq: ['Ishak', 'Is-hak'], hi: ['इसहाक़', 'इस्हाक़'], ps: ['اسحاق'], id: ['Ishak', 'Ishaq'] },
  { en: ['Yaqub', 'Jacob', 'Yaqoob', 'Yakub'], ar: ['يعقوب'], ur: ['یعقوب'], tr: ['Yakup', 'Yakub'], so: ['Yacquub', 'Yacqub'], fr: ['Jacob', 'Yacoub', 'Yaqub', 'Yaqoub'], bn: ['ইয়াকুব', 'ইয়াকূব'], fa: ['یعقوب'], bs: ['Jakub'], sq: ['Jakub'], hi: ['याक़ूब', 'याक़ुब'], ps: ['یعقوب'], id: ['Yakub', 'Yaqub', 'Yaakub'] },
  { en: ['Yusuf', 'Joseph', 'Yousuf', 'Yusef'], ar: ['يوسف'], ur: ['یوسف'], tr: ['Yusuf'], so: ['Yuusuf', 'Yusuf'], fr: ['Joseph', 'Youssef', 'Youssouf', 'Yusuf', 'Yousouf'], bn: ['ইউসুফ'], fa: ['یوسف'], bs: ['Jusuf'], sq: ['Jusuf'], hi: ['यूसुफ़', 'युसुफ़'], ps: ['یوسف'], id: ['Yusuf'] },
  { en: ['Ayyub', '^Job', 'Ayub', 'Ayoub'], ar: ['أيوب'], ur: ['ایوب'], tr: ['Eyüp', 'Eyüb', 'Eyyub'], so: ['Ayuub', 'Ayyuub'], fr: ['^Job', 'Ayoub', 'Ayyoub', 'Ayyub'], bn: ['আইয়ুব', 'আইয়্যুব', 'আইয়ূব', 'আইউব'], fa: ['ایوب'], bs: ['Ejub', 'Ejjub'], sq: ['Ejub', 'Ejjub'], hi: ['अय्यूब', 'अयूब'], ps: ['ایوب'], id: ['Ayub', 'Ayyub'] },
  { en: ['Shuayb', 'Shuaib', 'Shoaib'], ar: ['شعيب'], ur: ['شعیب'], tr: ['Şuayb', 'Şuayip'], so: ['Shucayb', 'Shuceyb'], fr: ['Chouaïb', 'Chuaïb', 'Chouayb', 'Chuayb', 'Shuayb', 'Shuaïb'], bn: ['শোয়াইব', 'শুয়াইব', 'শোআইব', 'শুআইব', 'শোয়ায়েব'], fa: ['شعیب'], bs: ['Šuajb', 'Šuaib'], sq: ['Shuajb', 'Shuaib'], hi: ['शुऐब', 'शुएब', 'शोऐब', 'शोएब'], ps: ['شعیب'], id: ['Syuaib', 'Syuayb'] },
  { en: ['Musa', 'Moses', 'Moosa'], ar: ['موسى'], ur: ['موسیٰ'], tr: ['^Musa'], so: ['Muuse', 'Muusa', 'Musa'], fr: ['Moïse', 'Moussa', '^Musa'], bn: ['^মুসা', 'মূসা'], fa: ['موسی'], bs: ['^Musa', 'Muse', '^Musi'], sq: ['Musa'], hi: ['मूसा', '^मुसा'], ps: ['موسی'], id: ['^Musa'] },
  { en: ['Harun', 'Aaron', 'Haroon'], ar: ['هارون'], ur: ['ہارون'], tr: ['Harun'], so: ['Haaruun', 'Haruun'], fr: ['Aaron', 'Haroun', 'Harun'], bn: ['হারুন', 'হারূন'], fa: ['هارون'], bs: ['Harun'], sq: ['Harun'], hi: ['हारून', 'हारुन'], ps: ['هارون'], id: ['Harun'] },
  { en: ['Dhul-Kifl', 'Dhulkifl', 'Zulkifl'], ar: ['ذو الكفل', 'ذا الكفل', 'ذي الكفل'], ur: ['ذوالکفل', 'ذو الکفل'], tr: ['Zülkifl'], so: ['Dul-Kifl', 'Dulkifl', 'Dul-kifil'], fr: ['Dhul-Kifl', 'Dhoul-Kifl', 'Dhou al-Kifl'], bn: ['যুলকিফল', 'জুল কিফল', 'যুল কিফল', 'যুল-কিফ্‌ল'], fa: ['ذوالکفل', 'ذو الکفل', 'ذالکفل'], bs: ['Zulkifl'], sq: ['Dhulkifl'], hi: ['ज़ुलकिफ़्ल', 'ज़ुल-किफ़्ल', 'ज़ुलकिफ़ल'], ps: ['ذوالکفل'], id: ['Zulkifli', 'Dzulkifli'] },
  { en: ['Dawud', '^David', 'Dawood', 'Daud'], ar: ['داود', 'داوود'], ur: ['داؤد'], tr: ['Davud', 'Davut'], so: ['Daawuud', 'Daa\'uud', 'Dawuud'], fr: ['David', 'Daoud', 'Dawud', 'Dawoud'], bn: ['দাউদ', 'দাঊদ'], fa: ['داوود', 'داود'], bs: ['Davud', 'Dawud', 'Daud'], sq: ['Davud', 'Daud', 'Daut'], hi: ['दाऊद', 'दावूद', 'दाउद'], ps: ['داود', 'داوود'], id: ['Daud', 'Dawud'] },
  { en: ['Sulayman', 'Solomon', 'Sulaiman', 'Suleiman'], ar: ['سليمان'], ur: ['سلیمان'], tr: ['Süleyman'], so: ['Suleymaan', 'Sulaymaan', 'Saleebaan'], fr: ['Salomon', 'Souleymane', 'Soulayman', 'Sulayman', 'Souleyman', 'Souleiman'], bn: ['সুলাইমান', 'সুলায়মান', 'সোলায়মান', 'সোলাইমান', 'সুলেমান'], fa: ['سلیمان'], bs: ['Sulejman'], sq: ['Sulejman'], hi: ['सुलैमान', 'सुलेमान'], ps: ['سلیمان'], id: ['Sulaiman'] },
  { en: ['Ilyas', 'Elijah', 'Elias'], ar: ['إلياس'], ur: ['الیاس'], tr: ['İlyas'], so: ['Ilyaas'], fr: ['^Élie', 'Ilyas'], bn: ['ইলিয়াস', 'ইলইয়াস'], fa: ['الیاس'], bs: ['Ilijas', 'Iljas'], sq: ['Iljas', 'Ilias'], hi: ['इलियास', 'इल्यास', 'इलयास'], ps: ['الیاس'], id: ['Ilyas'] },
  { en: ['Al-Yasa', 'Alyasa', 'Elisha'], ar: ['اليسع'], ur: ['الیسع', '^یسع'], tr: ['Elyesa'], so: ['Al-Yasac', 'Alyasac'], fr: ['Élisée', 'Al-Yasa'], bn: ['আল ইয়াসা'], fa: ['الیسع', '^یسع'], bs: ['Eljese', 'El-Jese'], sq: ['Eljesa', 'Iljesa'], hi: ['अल-यसअ', 'अलयसअ'], ps: ['الیسع'], id: ['Ilyasa', 'Alyasa', 'Ilyasak'] },
  { en: ['Yunus', 'Jonah', 'Younus'], ar: ['يونس'], ur: ['یونس'], tr: ['Yunus'], so: ['Yuunus', 'Yunus'], fr: ['Jonas', 'Younous', 'Younès', 'Yunus', 'Younus'], bn: ['ইউনুস', 'ইউনূস'], fa: ['یونس'], bs: ['Junus'], sq: ['Junus', 'Jonus'], hi: ['यूनुस', 'युनुस'], ps: ['یونس'], id: ['Yunus'] },
  { en: ['Zakariyya', 'Zakariya', 'Zakaria', 'Zechariah', 'Zachariah'], ar: ['زكريا'], ur: ['زکریا'], tr: ['Zekeriya', 'Zekeriyya'], so: ['Zakariya', 'Zakariye', 'Sakariya', 'Sakariye'], fr: ['Zacharie', 'Zakariya', 'Zakaria', 'Zakariyya'], bn: ['যাকারিয়া', 'জাকারিয়া', 'যাকারিয়্যা'], fa: ['زکریا'], bs: ['Zekerija', 'Zekerijja'], sq: ['Zekerija', 'Zekerijja', 'Zekeria', 'Zeqerija'], hi: ['ज़करिया', 'ज़करिय्या', 'ज़करीया', 'ज़कारिया'], ps: ['زکریا'], id: ['Zakaria', 'Zakariya', 'Zakariyya'] },
  { en: ['Yahya', '^John', 'John the Baptist'], ar: ['^يحيى'], ur: ['^یحییٰ', '^یحیٰ'], tr: ['Yahya'], so: ['Yaxye', 'Yaxya'], fr: ['^Jean', 'Yahya'], bn: ['ইয়াহইয়া', 'ইয়াহিয়া', 'ইয়াহ্ইয়া', 'ইয়াহ্য়া'], fa: ['یحیی'], bs: ['Jahja'], sq: ['Jahja'], hi: ['यह्या', 'यहया', 'याह्या'], ps: ['^یحیی', 'یحیا'], id: ['Yahya'] },
  { en: ['^Isa', 'Jesus', 'Eesa'], ar: ['عيسى'], ur: ['عیسیٰ'], tr: ['^İsa'], so: ['Ciise', 'Ciisa'], fr: ['Jésus', '^Issa', '^Isa'], bn: ['^ঈসা', '^ইসা'], fa: ['عیسی'], bs: ['^Isa'], sq: ['^Isa'], hi: ['^ईसा'], ps: ['عیسی'], id: ['^Isa'] },
  { en: ['Muhammad', 'Mohammed', 'Muhammed', 'Mohammad', 'Mohamed'], ar: ['محمد'], ur: ['محمد'], tr: ['Muhammed', 'Muhammet'], so: ['Muxammad', 'Maxamed', 'Muxamad', 'Muxamed', 'Maxamad', 'Muxammed'], fr: ['Muhammad', 'Mohammed', 'Mohamed', 'Mouhammad', 'Muhammed', 'Mouhammed', 'Mohammad', 'Mohamad'], bn: ['মুহাম্মদ', 'মুহাম্মাদ', 'মোহাম্মদ', 'মোহাম্মাদ'], fa: ['محمد', 'Mohammad'], bs: ['Muhammed', 'Muhamed'], sq: ['Muhamed', 'Muhammed'], hi: ['मुहम्मद', 'मोहम्मद'], ps: ['محمد'], id: ['Muhammad', 'Mohammad', 'Mohamad'] },
  { en: ['Jibril', 'Jibreel', 'Gabriel'], ar: ['جبريل', 'جبرائيل'], ur: ['جبرائیل', 'جبریل', 'جبرئیل', 'Jibrail'], tr: ['Cebrail', 'Cibril'], so: ['Jibriil', 'Jabriil'], fr: ['Gabriel', 'Jibril', 'Djibril'], bn: ['জিবরাইল', 'জিব্রাইল', 'জিবরাঈল', 'জিব্রাঈল', 'জিবরীল', 'জিব্রীল', 'জিবরিল', 'জিব্রিল'], fa: ['جبرئیل', 'جبرائیل', 'جبریل', 'Jebreil'], bs: ['Džibril', 'Džebrail'], sq: ['Xhibril', 'Xhebrail'], hi: ['जिब्रील', 'जिबरील', 'जिब्राईल', 'जिबराईल', 'जिब्राइल', 'जिब्रईल'], ps: ['جبرائیل', 'جبریل', 'جبرئیل', 'جبرایل'], id: ['Jibril', 'Jibrail'] },
  { en: ['Mikail', 'Mikaeel', '^Michael', 'Mikal'], ar: ['ميكائيل', 'ميكال'], ur: ['میکائیل'], tr: ['Mikail'], so: ['Miikaa\'iil', 'Miikaal'], fr: ['Michel', 'Michaël', 'Mikaïl'], bn: ['মিকাইল', 'মীকাঈল', 'মিকাঈল'], fa: ['میکائیل', 'میکال'], bs: ['Mikail', 'Mikal'], sq: ['Mikail'], hi: ['मीकाईल', 'मिकाईल', 'मीकाइल'], ps: ['میکائیل'], id: ['Mikail'] },
  { en: ['Israfil', 'Israfeel'], ar: ['إسرافيل'], ur: ['اسرافیل'], tr: ['İsrafil'], so: ['Israafiil'], fr: ['Israfil'], bn: ['ইসরাফিল', 'ইসরাফীল', 'ইস্রাফিল'], fa: ['اسرافیل'], bs: ['Israfil'], sq: ['Israfil'], hi: ['इसराफ़ील', 'इस्राफ़ील'], ps: ['اسرافیل'], id: ['Israfil'] },
  { en: ['Angel of Death'], ar: ['ملك الموت'], ur: ['ملک الموت', 'موت کا فرشتہ', 'موت کے فرشتے'], tr: ['ölüm meleği'], so: ['Malakul Mowd', 'Malaga mowdka'], fr: ['ange de la mort'], bn: ['মৃত্যুর ফেরেশতা', 'মালাকুল মউত', 'মালাকুল মাউত'], fa: ['فرشته مرگ', 'ملک الموت'], bs: ['melek smrti', 'melekom smrti', 'meleka smrti', 'meleku smrti'], sq: ['engjëlli i vdekjes', 'engjëllin e vdekjes', 'engjëllit të vdekjes', 'meleku i vdekjes'], hi: ['मृत्यु का फ़रिश्ता', 'मल्कुलमौत', 'मौत का फ़रिश्ता', 'मौत के फ़रिश्ते'], ps: ['د مرګ پرښته', 'ملک الموت'], id: ['malaikat maut'] },
  { en: ['Abu Bakr', 'Abu Bakar', 'Abubakr'], ar: ['أبو بكر', 'أبي بكر', 'أبا بكر', 'أبوبكر'], ur: ['ابوبکر', 'ابو بکر'], tr: ['Ebu Bekir', 'Ebubekir', 'Ebu Bekr'], so: ['Abuu Bakar', 'Abuubakar', 'Abu Bakar', 'Abuu Bakr', 'Abubakar'], fr: ['Abou Bakr', 'Abu Bakr', 'Aboubakr'], bn: ['আবু বকর', 'আবূ বকর', 'আবূ বাকর', 'আবু বাকর', 'আবুবকর'], fa: ['ابوبکر', 'ابو بکر'], bs: ['Ebu Bekr', 'Ebu Bekir'], sq: ['Ebu Bekr', 'Ebu Bekir', 'Ebu Bekër', 'Ebubekr'], hi: ['अबू बक्र', 'अबु बक्र', 'अबू बकर', 'अबु बकर', 'अबूबक्र'], ps: ['ابوبکر', 'ابو بکر'], id: ['Abu Bakar', 'Abu Bakr'] },
  { en: ['^Umar', '^Omar'], ar: ['^عمر'], ur: ['^عمر'], tr: ['Ömer'], so: ['Cumar'], fr: ['Omar', 'Umar', 'Oumar'], bn: ['^উমর', 'ওমর', '^উমার'], fa: ['^عمر'], bs: ['Omer', 'Umer'], sq: ['Omer', '^Umer', 'Ymer'], hi: ['^उमर'], ps: ['^عمر'], id: ['Umar', 'Omar'] },
  { en: ['Uthman', 'Othman', 'Usman'], ar: ['عثمان'], ur: ['عثمان'], tr: ['Osman'], so: ['Cusmaan', 'Cuthmaan', 'Cismaan'], fr: ['Othmane', 'Othman', 'Uthman', 'Outhman', 'Ousmane'], bn: ['উসমান', 'ওসমান'], fa: ['عثمان', 'Osman'], bs: ['Osman'], sq: ['Osman', 'Othman', 'Uthman'], hi: ['उस्मान', 'उसमान'], ps: ['عثمان'], id: ['Utsman', 'Usman', 'Uthman'] },
  { en: ['^Ali'], ar: ['^علي'], ur: ['^علی'], tr: ['^Ali'], so: ['^Cali'], fr: ['^Ali'], bn: ['^আলী', '^আলি'], fa: ['^علی'], bs: ['^Alija', '^Alije', '^Aliji', '^Aliju', '^Ali'], sq: ['^Ali'], hi: ['^अली'], ps: ['^علي'], id: ['^Ali'] },
  { en: ['Khadijah', 'Khadija'], ar: ['خديجة'], ur: ['خدیجہ'], tr: ['Hatice', 'Hadice'], so: ['Khadiija', 'Khadiijo'], fr: ['Khadija', 'Khadidja'], bn: ['খাদিজা', 'খাদীজা'], fa: ['خدیجه'], bs: ['Hatidž', 'Hadidž'], sq: ['Hatixh'], hi: ['ख़दीजा'], ps: ['خدیجه', 'خدیجې'], id: ['Khadijah', 'Khadija'] },
  { en: ['Aishah', 'Aisha', 'Ayesha'], ar: ['عائشة'], ur: ['عائشہ'], tr: ['Ayşe', 'Aişe'], so: ['Caa\'isha', 'Caasha'], fr: ['Aïcha', 'Aisha'], bn: ['আয়েশা', 'আয়িশা', 'আয়শা', 'আইশা'], fa: ['عایشه'], bs: ['Aiša', 'Aiše', 'Aiši', 'Aišu', 'Ajša', 'Ajše', 'Ajši', 'Ajšu'], sq: ['Aish', 'Ajsh'], hi: ['आयशा', 'आइशा', 'आयेशा', 'आईशा'], ps: ['عایشه', 'عایشې'], id: ['Aisyah', 'Aisha'] },
  { en: ['Fatimah', 'Fatima'], ar: ['فاطمة'], ur: ['فاطمہ'], tr: ['Fatıma', 'Fatma'], so: ['Faadumo', 'Faaduma', 'Faatima', 'Faadima', 'Fadumo'], fr: ['Fatima'], bn: ['ফাতিমা', 'ফাতেমা'], fa: ['فاطمه', 'Fateme'], bs: ['Fatim'], sq: ['Fatim'], hi: ['फ़ातिमा', 'फ़ातमा'], ps: ['فاطمه', 'فاطمې'], id: ['Fatimah', 'Fathimah', 'Fatima'] },
  { en: ['Bilal'], ar: ['بلال'], ur: ['بلال'], tr: ['Bilal'], so: ['Bilaal'], fr: ['Bilal'], bn: ['বিলাল', 'বেলাল'], fa: ['بلال'], bs: ['Bilal'], sq: ['Bilal'], hi: ['बिलाल'], ps: ['بلال'], id: ['Bilal'] },
  { en: ['Hamzah', 'Hamza'], ar: ['حمزة'], ur: ['حمزہ'], tr: ['Hamza'], so: ['Xamza'], fr: ['Hamza'], bn: ['হামজা', 'হামযা'], fa: ['حمزه'], bs: ['Hamza', 'Hamze', 'Hamzi', 'Hamzu'], sq: ['Hamza', 'Hamzë'], hi: ['हम्ज़ा', 'हमज़ा'], ps: ['حمزه'], id: ['Hamzah', 'Hamza'] },
  { en: ['Hasan', 'Hassan'], ar: ['^الحسن', '^حسن'], ur: ['^حسن'], tr: ['Hasan'], so: ['Xasan'], fr: ['Hassan', 'Hasan'], bn: ['হাসান'], fa: ['^حسن'], bs: ['Hasan'], sq: ['Hasan'], hi: ['हसन'], ps: ['^حسن'], id: ['Hasan', 'Hassan'] },
  { en: ['Husayn', 'Hussein', 'Husain', 'Hussain'], ar: ['الحسين', 'حسين'], ur: ['حسین'], tr: ['Hüseyin'], so: ['Xuseen'], fr: ['Hussein', 'Husayn', 'Houssein', 'Hussain', 'Houssayn', 'Hossein', 'Husain'], bn: ['হুসাইন', 'হোসাইন', 'হোসেন', 'হুসেইন', 'হুসায়ন'], fa: ['حسین', 'Hossein'], bs: ['Husejn', 'Husein', 'Husajn'], sq: ['Husejn', 'Hysejn', 'Hysen', 'Husein'], hi: ['हुसैन', 'हुसेन'], ps: ['حسین'], id: ['Husain', 'Husein', 'Hussein'] },
  { en: ['Zayd', 'Zaid'], ar: ['^زيد'], ur: ['^زید'], tr: ['Zeyd'], so: ['Zayd', 'Zeyd'], fr: ['Zayd', 'Zaïd', 'Zeïd'], bn: ['যায়েদ', 'যায়দ', 'জায়েদ', 'যাইদ'], fa: ['^زید'], bs: ['Zejd'], sq: ['Zejd', 'Zaid'], hi: ['ज़ैद'], ps: ['^زید'], id: ['Zaid'] },
  { en: ['^Salman'], ar: ['^سلمان'], ur: ['^سلمان'], tr: ['Selman'], so: ['Salmaan', 'Salman'], fr: ['Salman'], bn: ['সালমান'], fa: ['^سلمان'], bs: ['Selman', 'Salman'], sq: ['Selman', 'Salman'], hi: ['^सलमान'], ps: ['^سلمان'], id: ['Salman'] },
  { en: ['Maryam', '^Mary', 'Mariam'], ar: ['مريم'], ur: ['مریم'], tr: ['Meryem'], so: ['Maryam', 'Maryan'], fr: ['^Marie', 'Maryam', 'Mariam', 'Myriam'], bn: ['মরিয়ম', 'মারইয়াম', 'মারিয়াম'], fa: ['مریم'], bs: ['Merjem'], sq: ['Merjem'], hi: ['मरयम', 'मरियम', 'मर्यम'], ps: ['مریم'], id: ['Maryam', 'Mariam'] },
  { en: ['Hajar', 'Hagar', 'Haajar'], ar: ['^هاجر'], ur: ['ہاجرہ', 'Hajra'], tr: ['Hacer'], so: ['Haajar', 'Haajara', 'Haajira'], fr: ['^Agar', 'Hajar'], bn: ['হাজেরা', 'হাযেরা', 'Hajera'], fa: ['^هاجر', '^هاجره'], bs: ['Hadžer'], sq: ['Haxher', 'Haxhere'], hi: ['हाजरा', 'हाजिरा', 'हाजर', 'Hajra'], ps: ['هاجره', 'هاجرې'], id: ['^Hajar'] },
  { en: ['^Sarah', '^Sara'], ar: ['^سارة'], ur: ['سارہ'], tr: ['^Sare', '^Sara'], so: ['^Saara', '^Sarah', '^Saaro'], fr: ['Sarah', 'Sara'], bn: ['^সারা', '^সারাহ'], fa: ['ساره', 'سارا'], bs: ['^Sara', '^Sare', '^Sari', '^Saru'], sq: ['^Sara', '^Sare'], hi: ['^सारा'], ps: ['ساره', 'سارا'], id: ['^Sarah', '^Sara'] },
  { en: ['Asiyah', 'Asiya', 'Aasiya'], ar: ['آسية'], ur: ['آسیہ'], tr: ['^Asiye'], so: ['Aasiya', 'Aasiyo'], fr: ['Assia', 'Assiya', 'Asiya'], bn: ['আসিয়া', 'আছিয়া'], fa: ['آسیه'], bs: ['Asija', 'Asije', 'Asiji', 'Asiju'], sq: ['Asije', 'Asija'], hi: ['आसिया'], ps: ['آسیه', 'آسیې'], id: ['Asiyah', 'Asiah'] },
  { en: ['Aminah', 'Amina'], ar: ['^آمنة'], ur: ['آمنہ'], tr: ['^Amine', '^Emine'], so: ['^Aamina', '^Aamino'], fr: ['^Amina'], bn: ['আমিনা', 'আমেনা'], fa: ['آمنه'], bs: ['^Amina', '^Amine', '^Amini', '^Aminu'], sq: ['^Amine', '^Amina', '^Emine'], hi: ['आमिना', 'आमना'], ps: ['آمنه', 'آمنې'], id: ['Aminah'] },
  { en: ['Halimah', 'Halima'], ar: ['^حليمة'], ur: ['حلیمہ'], tr: ['Halime'], so: ['Xaliimo', 'Xaliima'], fr: ['Halima'], bn: ['হালিমা', 'হালীমা'], fa: ['حلیمه'], bs: ['Halima', 'Halime', 'Halimi', 'Halimu'], sq: ['Halime', 'Halima'], hi: ['हलीमा'], ps: ['حلیمه', 'حلیمې'], id: ['Halimah'] },
  { en: ['Makkah', 'Mecca', 'Makka'], ar: ['مكة'], ur: ['مکہ', '^مکے'], tr: ['Mekke'], so: ['^Maka', '^Makka', 'Makkah'], fr: ['Mecque', 'Makkah'], bn: ['মক্কা'], fa: ['مکه', 'Makke'], bs: ['^Meka', '^Meke', '^Meki', '^Meku', 'Mekka', 'Mekke', 'Mekki', 'Mekku', '^Mekom'], sq: ['^Meka', '^Mekë', 'Mekk'], hi: ['मक्का', 'मक्के'], ps: ['^مکه', '^مکې'], id: ['Mekah', 'Makkah', 'Mekkah', 'Mekka'] },
  { en: ['Madinah', 'Medina', 'Madina'], ar: ['^المدينة', '^مدينة'], ur: ['مدینہ', 'مدینے'], tr: ['Medine'], so: ['Madiina', 'Madiino', 'Madiinah'], fr: ['Médine'], bn: ['মদিনা', 'মদীনা'], fa: ['مدینه', 'Madine'], bs: ['Medin'], sq: ['Medin'], hi: ['मदीना', 'मदीने'], ps: ['مدینه', 'مدینې'], id: ['Madinah', 'Medinah'] },
  { en: ['Jerusalem', 'al-Quds', 'Bayt al-Maqdis'], ar: ['القدس', 'بيت المقدس', 'قدس'], ur: ['بیت المقدس', 'یروشلم', 'القدس'], tr: ['Kudüs'], so: ['^Qudus', '^Quds', 'Baytul Maqdis', 'Beytul Maqdis'], fr: ['Jérusalem', 'Al-Quds', 'Al-Qods'], bn: ['জেরুজালেম', 'জেরুসালেম', 'বায়তুল মুকাদ্দাস', 'বাইতুল মুকাদ্দাস', 'বাইতুল মাকদিস', 'আল-কুদস'], fa: ['^قدس', 'بیت المقدس', 'بیت‌المقدس', 'اورشلیم', 'Ghods'], bs: ['Jerusalem', 'Jeruzalem', 'Kuds', 'Bejtul-Makdis'], sq: ['Jerusalem', 'Jeruzalem', 'Kuds'], hi: ['यरूशलम', 'यरुशलम', 'येरुशलम', 'बैतुल मक़दिस', 'बैतुल मुक़द्दस', 'जेरूसलम'], ps: ['بیت المقدس', 'القدس'], id: ['Yerusalem', 'Baitulmaqdis', 'Baitul Maqdis', 'Al-Quds', 'Baitulmakdis', 'Jerusalem'] },
  { en: ['Kaaba', 'Kabah', 'Ka\'bah'], ar: ['الكعبة', 'كعبة'], ur: ['کعبہ', 'کعبے'], tr: ['^Kâbe'], so: ['Kacba'], fr: ['Kaaba', 'Kaba'], bn: ['^কাবা', 'ক্বাবা'], fa: ['کعبه', 'Kaabe'], bs: ['Kaba', '^Kabe', '^Kabi', '^Kabu', 'Kabom', 'Ćaba', 'Ćabe', 'Ćabi'], sq: ['Qabe', 'Qabja', 'Qabës', 'Qaben'], hi: ['काबा', 'काबे'], ps: ['کعبه', 'کعبې'], id: ['Ka\'bah', 'Kakbah', 'Kaabah'] },
  { en: ['Masjid al-Haram', 'Al-Masjid al-Haram', 'Sacred Mosque'], ar: ['المسجد الحرام', 'مسجد الحرام'], ur: ['مسجد حرام', 'مسجد الحرام'], tr: ['Mescid-i Haram', 'Mescidi Haram'], so: ['Masjidka Xaramka', 'Masjidka Xurmada', 'Masjidul-Xaraam', 'Masjid al-Xaraam', 'Masjidka Xurmaysan'], fr: ['Mosquée sacrée', 'Masjid al-Haram', 'mosquée al-Haram', 'Grande Mosquée'], bn: ['মসজিদুল হারাম', 'মাসজিদুল হারাম', 'মসজিদে হারাম'], fa: ['مسجدالحرام', 'مسجد الحرام'], bs: ['Mesdžidul-haram', 'Mesdžidu-l-haram', 'Časnog hrama', 'Časnom hramu', 'Časni hram', 'Hram časni', 'Hrama časnog', 'Hramu časnom'], sq: ['Mesxhidul Haram', 'Mesxhidi Haram', 'Xhamia e Shenjtë', 'Xhaminë e Shenjtë', 'Xhamisë së Shenjtë', 'Xhami e Shenjtë'], hi: ['मस्जिदे हराम', 'मस्जिद-ए-हराम', 'मस्जिदुल हराम', 'मस्जिद अल-हराम', 'मस्जिद अल-हरम'], ps: ['مسجد الحرام', 'مسجد حرام'], id: ['Masjidil Haram', 'Masjidilharam', 'Masjid al-Haram'] },
  { en: ['Masjid an-Nabawi', 'Masjid al-Nabawi', 'Al-Masjid an-Nabawi', 'Prophet\'s Mosque'], ar: ['المسجد النبوي', 'مسجد النبي', 'مسجد الرسول', 'مسجد النبوي'], ur: ['مسجد نبوی'], tr: ['Mescid-i Nebevi', 'Mescidi Nebevi', 'Mescid-i Nebi', 'Peygamber Mescidi'], so: ['Masjidka Nabiga', 'Masjidka Nebiga', 'Masjidka Nabi'], fr: ['Mosquée du Prophète', 'Masjid an-Nabawi', 'mosquée prophétique'], bn: ['মসজিদে নববী', 'মসজিদে নববি'], fa: ['مسجدالنبی', 'مسجد النبی', 'مسجد نبوی', 'مسجد پیامبر', 'مسجد رسول الله'], bs: ['Poslanikova džamija', 'Poslanikove džamije', 'Poslanikovoj džamiji', 'Poslanikovu džamiju', 'Poslanikov mesdžid', 'Poslanikovom mesdžidu', 'Poslanikova mesdžida', 'Mesdžidun-nebevi', 'Vjerovjesnikova džamija'], sq: ['Xhamia e Profetit', 'Xhaminë e Profetit', 'Xhamisë së Profetit', 'Xhamia e Pejgamberit', 'Xhaminë e Pejgamberit', 'Xhamisë së Pejgamberit', 'Mesxhidi Nebevi'], hi: ['मस्जिद-ए-नबवी', 'मस्जिदे नबवी', 'मस्जिद नबवी', 'मस्जिद अल-नबवी'], ps: ['نبوي مسجد', 'نبوي جومات', 'مسجد نبوي'], id: ['Masjid Nabawi', 'Masjid an-Nabawi'] },
  { en: ['al-Aqsa', 'Aqsa', 'Masjid al-Aqsa'], ar: ['الأقصى', 'أقصى'], ur: ['اقصیٰ'], tr: ['^Aksa'], so: ['^Aqsa'], fr: ['Aqsa'], bn: ['আকসা', 'আকছা'], fa: ['الاقصی', 'اقصی'], bs: ['^Aksa', '^Akse', '^Aksi', '^Aksu'], sq: ['Aksa'], hi: ['अक़्सा', 'अक़सा'], ps: ['الاقصی', 'اقصی'], id: ['Aqsa', 'Aqsha'] },
  { en: ['^Hira'], ar: ['^حراء'], ur: ['^حرا'], tr: ['^Hira'], so: ['Xira', 'Xiraa'], fr: ['^Hira'], bn: ['^হেরা', '^হিরা'], fa: ['^حرا'], bs: ['^Hira', '^Hire', '^Hiri', '^Hiru'], sq: ['^Hira', '^Hirasë'], hi: ['हिरा'], ps: ['^حرا'], id: ['^Hira'] },
  { en: ['^Safa'], ar: ['^الصفا', '^صفا'], ur: ['^صفا'], tr: ['^Safa'], so: ['^Safa', '^Safaa'], fr: ['Safa'], bn: ['সাফা'], fa: ['^صفا'], bs: ['^Safa', '^Safe', '^Safi', '^Safu'], sq: ['Safa', 'Sefa'], hi: ['सफ़ा'], ps: ['صفا'], id: ['^Safa', '^Shafa'] },
  { en: ['Marwah', 'Marwa'], ar: ['المروة', 'مروة'], ur: ['مروہ'], tr: ['Merve'], so: ['Marwa'], fr: ['^Marwa'], bn: ['মারওয়া'], fa: ['مروه'], bs: ['Merva', 'Merve', 'Mervi', 'Mervu'], sq: ['Merva', 'Merve', 'Marva'], hi: ['मरवा', 'मर्वा'], ps: ['مروه', 'مروې'], id: ['Marwah', '^Marwa'] },
  { en: ['Zamzam'], ar: ['زمزم'], ur: ['زمزم'], tr: ['Zemzem'], so: ['Zamzam', 'Samsam'], fr: ['Zamzam'], bn: ['জমজম', 'যমযম'], fa: ['زمزم'], bs: ['Zemzem', 'Zem-zem'], sq: ['Zemzem', 'Zamzam'], hi: ['ज़मज़म'], ps: ['زمزم'], id: ['Zamzam', 'Zam-zam'] },
  { en: ['^Mina'], ar: ['^منى'], ur: ['^منیٰ'], tr: ['^Mina'], so: ['^Mina'], fr: ['^Mina'], bn: ['মিনা'], fa: ['^منا', '^منی'], bs: ['^Mina', '^Mine', '^Mini', '^Minu'], sq: ['^Mina', '^Minë'], hi: ['मिना', 'मीना'], ps: ['^منا', '^منی'], id: ['^Mina'] },
  { en: ['Arafat', 'Arafah', 'Arafa', 'Day of Arafah', 'Day of Arafat'], ar: ['عرفات', '^عرفة'], ur: ['عرفات', '^عرفہ'], tr: ['Arafat', 'Arefe', 'Arife'], so: ['Carafa', 'Carafo', 'Carafaat'], fr: ['Arafat', 'Arafa'], bn: ['আরাফাত', 'আরাফা'], fa: ['عرفات', 'عرفه'], bs: ['Arefat', 'Arafat'], sq: ['Arafat'], hi: ['अरफ़ात', 'अराफ़ात', 'अरफ़ा'], ps: ['عرفات', 'عرفه', 'عرفې'], id: ['Arafah', 'Arafat'] },
  { en: ['Muzdalifah', 'Muzdalifa'], ar: ['مزدلفة'], ur: ['مزدلفہ'], tr: ['Müzdelife'], so: ['Muzdalifa'], fr: ['Mouzdalifa', 'Muzdalifa'], bn: ['মুজদালিফা', 'মুযদালিফা'], fa: ['مزدلفه'], bs: ['Muzdelif'], sq: ['Muzdelif', 'Muzdalif'], hi: ['मुज़दलिफ़ा'], ps: ['مزدلفه', 'مزدلفې'], id: ['Muzdalifah'] },
  { en: ['^Badr'], ar: ['^بدر'], ur: ['^بدر'], tr: ['Bedir', 'Bedr'], so: ['Badar', 'Badr', 'Beder'], fr: ['Badr'], bn: ['^বদর', 'বাদর', 'বাদার'], fa: ['بدر'], bs: ['Bedr'], sq: ['Bedr', 'Bedër'], hi: ['बद्र', 'बदर'], ps: ['بدر'], id: ['Badar', 'Badr'] },
  { en: ['Uhud', 'Uhod'], ar: ['^أحد'], ur: ['^احد'], tr: ['Uhud'], so: ['Uxud'], fr: ['Uhud', 'Ouhoud'], bn: ['উহুদ', 'ওহুদ', 'উহূদ'], fa: ['^احد'], bs: ['Uhud'], sq: ['Uhud'], hi: ['उहुद', 'उहद'], ps: ['^احد'], id: ['Uhud'] },
  { en: ['Abyssinia', 'Habasha', 'Habashah', 'Ethiopia'], ar: ['الحبشة', 'حبشة'], ur: ['حبشہ', '^حبش'], tr: ['Habeş'], so: ['Xabash', 'Itoobiya'], fr: ['Abyssinie', 'Éthiopie'], bn: ['আবিসিনিয়া', 'হাবশা', 'ইথিওপিয়া'], fa: ['حبشه', 'اتیوپی'], bs: ['Abesinij', 'Etiopij', 'Habeš'], sq: ['Abisini', 'Etiopi'], hi: ['हबशा', 'हब्शा', 'इथियोपिया', 'अबीसीनिया', 'एबिसिनिया'], ps: ['حبشه', 'حبشې', 'ایتوپیا'], id: ['Habasyah', 'Habsyah', 'Abisinia', 'Etiopia', 'Ethiopia'] },
  { en: ['Taif', 'Ta\'if'], ar: ['^الطائف', '^طائف'], ur: ['طائف'], tr: ['Taif'], so: ['Daa\'if'], fr: ['Taïf', 'Taëf'], bn: ['তায়েফ', 'তাইফ'], fa: ['طائف'], bs: ['Taif'], sq: ['Taif'], hi: ['ताइफ़', 'ताईफ़', 'तायफ़'], ps: ['طائف'], id: ['Taif', 'Thaif'] },
  { en: ['Ramadan', 'Ramadhan', 'Ramadaan'], ar: ['رمضان'], ur: ['رمضان', 'Ramzan'], tr: ['Ramazan'], so: ['Ramadaan', 'Ramadan'], fr: ['Ramadan'], bn: ['রমজান', 'রমযান', 'রমাযান', 'রামাদান', 'রমাদান', 'Romzan'], fa: ['رمضان', 'Ramazan'], bs: ['Ramazan'], sq: ['Ramazan', 'Ramadan'], hi: ['रमज़ान', 'रमदान', 'रमादान', 'Ramzan'], ps: ['رمضان', 'روژې میاشت'], id: ['Ramadan', 'Ramadhan'] },
  { en: ['Muharram'], ar: ['^محرم'], ur: ['^محرم'], tr: ['Muharrem'], so: ['Muxarram', 'Muxaram'], fr: ['Mouharram', 'Muharram', 'Moharram', 'Mouharam'], bn: ['মুহাররম', 'মহররম', 'মুহররম', 'মহরম', 'মুহাররাম'], fa: ['^محرم', 'Moharram'], bs: ['Muharrem', 'Muharram'], sq: ['Muharrem', 'Muharram'], hi: ['मुहर्रम', 'मोहर्रम'], ps: ['^محرم'], id: ['Muharam', 'Muharram'] },
  { en: ['Dhul-Hijjah', 'Dhu al-Hijjah', 'Zul Hijjah', 'Dhul Hijja'], ar: ['ذو الحجة', 'ذي الحجة', 'ذا الحجة'], ur: ['ذوالحجہ', 'ذو الحجہ', 'ذی الحجہ', 'ذی الحج', 'ذوالحج', 'Zilhaj'], tr: ['Zilhicce'], so: ['Dul-Xijja', 'Dul-Xija', 'Dulxijja'], fr: ['Dhoul-Hijja', 'Dhou al-Hijja', 'Dhul-Hijja', 'Dhou-l-Hijja'], bn: ['জিলহজ', 'যিলহজ', 'যিলহাজ্জ', 'জ্বিলহজ', 'জিলহাজ্জ'], fa: ['ذی‌الحجه', 'ذی الحجه', 'ذیحجه', 'ذوالحجه'], bs: ['Zul-hidždže', 'Zul-hidže', 'Zulhidždže', 'Zulhidže'], sq: ['Dhulhixhe', 'Dhul Hixhe', 'Dhul-Hixhxhe', 'Dhulhixhxhe', 'Dhilhixhe', 'Zilhixhe'], hi: ['ज़ुल-हिज्जा', 'ज़ुलहिज्जा', 'ज़िल-हिज्जा', 'ज़िलहिज्जा', 'ज़ुल-हज्जा'], ps: ['ذوالحجه', 'ذوالحجې', 'ذي الحجه', 'ذي الحجې', 'ذو الحجه', 'ذو الحجې'], id: ['Zulhijah', 'Zulhijjah', 'Dzulhijjah', 'Dzulhijah'] },
  { en: ['Friday', 'Jumuah', 'Jummah', 'Jumah'], ar: ['الجمعة', 'جمعة'], ur: ['جمعہ', 'جمعے'], tr: ['^cuma'], so: ['Jimc', 'Jumc'], fr: ['vendredi', 'Joumou\'a', 'Jumu\'a'], bn: ['শুক্রবার', 'জুমা', 'জুমআ', 'জুমুআ'], fa: ['جمعه'], bs: ['petak', 'petka', 'petku', 'petkom', 'džuma', 'džume', 'džumu', 'džumi'], sq: ['premte', 'xhuma'], hi: ['शुक्रवार', 'जुमा', 'जुमे', 'जुमुआ', 'जुम्मा'], ps: ['جمعه', 'جمعې', 'ادینه'], id: ['Jumat', 'Jumaat'] },
  { en: ['Laylat al-Qadr', 'Laylatul Qadr', 'Night of Decree', 'Night of Power'], ar: ['ليلة القدر'], ur: ['شب قدر', 'لیلۃ القدر', 'قدر والی رات', 'قدر کی رات', 'Shab-e-Qadr'], tr: ['Kadir Gecesi'], so: ['Laylatul-Qadr', 'Laylatul-Qadar', 'Laylatulqadar', 'Laylatul Qadri'], fr: ['Nuit du Destin', 'Laylat al-Qadr', 'Nuit du Décret', 'Nuit d\'al-Qadr', 'Laylatoul Qadr'], bn: ['শবে কদর', 'লাইলাতুল কদর', 'লাইলাতুল ক্বদর', 'কদরের রাত', 'Shab-e-Qadr'], fa: ['شب قدر', 'لیلة القدر', 'شب‌های قدر'], bs: ['Lejletul-kadr', 'Lejletu-l-kadr', 'Noć Kadr', 'Noći Kadr', 'Kadr-noć', 'Noć Kadra'], sq: ['Nata e Kadrit', 'Natën e Kadrit', 'Natës së Kadrit', 'Lejletul Kadr'], hi: ['शब-ए-क़द्र', 'शबे क़द्र', 'लैलतुल क़द्र', 'क़द्र की रात'], ps: ['قدر شپه', 'قدر شپې', 'لیلة القدر'], id: ['Lailatul Qadar', 'Lailatulqadar', 'Lailatulkadar', 'Malam Qadar', 'Lailatul Qadr'] },
  { en: ['Ashura', 'Aashura'], ar: ['عاشوراء'], ur: ['عاشورہ', 'عاشورا'], tr: ['Aşure', 'Aşura'], so: ['Caashuur', 'Cashuur'], fr: ['Achoura'], bn: ['আশুরা', 'আশূরা'], fa: ['عاشورا'], bs: ['Ašur'], sq: ['^Ashur'], hi: ['आशूरा', 'आशुरा'], ps: ['عاشورا', 'عاشورې'], id: ['Asyura'] },
  { en: ['Allah'], ar: ['^الله*', '^لله'], ur: ['^اللہ*'], tr: ['Allah'], so: ['Allaah', 'Allah', '^Alle'], fr: ['Allah'], bn: ['আল্লাহ'], fa: ['^الله*'], bs: ['Allah'], sq: ['Allah', 'All-llah'], hi: ['अल्लाह'], ps: ['^الله*'], id: ['Allah'], never: { ur: ['^خدا*'], tr: ['^Tanrı*'], so: ['^Eebe', '^Ilaahay*', '^Ilaah*'], fr: ['^Dieu'], bn: ['^খোদা', '^ঈশ্বর'], fa: ['^خدا*', '^خداوند*'], bs: ['^Bog'], sq: ['^Zot', '^Perëndi'], hi: ['^ख़ुदा', '^भगवान', '^ईश्वर'], ps: ['^خدای*'], id: ['^Tuhan'] } },
  { en: ['Islam'], ar: ['الإسلام', 'إسلام'], ur: ['اسلام'], tr: ['İslam'], so: ['Islaam', 'Islam'], fr: ['Islam'], bn: ['ইসলাম'], fa: ['اسلام'], bs: ['Islam'], sq: ['Islam'], hi: ['इस्लाम', 'इसलाम'], ps: ['اسلام'], id: ['Islam'] },
  { en: ['Muslim', 'Moslem'], ar: ['^مسلم*', 'الإسلام', 'إسلام'], ur: ['مسلمان', 'مسلم', 'اسلام'], tr: ['Müslüman', 'Müslim', 'İslam'], so: ['Muslim', 'Muslin', 'Islaam', 'Islam'], fr: ['musulman', 'Muslim', 'Islam'], bn: ['মুসলিম', 'মুসলমান', 'ইসলাম'], fa: ['مسلمان', 'مسلم', 'اسلام'], bs: ['musliman', 'Muslim', 'Islam'], sq: ['musliman', 'mysliman', 'Muslim', 'Islam'], hi: ['मुसलमान', 'मुस्लिम', 'मुसलिम', 'इस्लाम', 'इसलाम'], ps: ['مسلمان', 'مسلم', 'اسلام'], id: ['Muslim', 'orang Islam', 'umat Islam', 'Islam'] },
  { en: ['Quran', 'Koran', 'Qur\'an'], ar: ['القرآن', 'قرآن'], ur: ['قرآن'], tr: ['Kur\'an'], so: ['Qur\'aan', 'Qur\'an'], fr: ['Coran'], bn: ['কুরআন', 'কোরআন', 'কোরান'], fa: ['قرآن', 'Ghoran'], bs: ['Kur\'an'], sq: ['Kur\'an'], hi: ['क़ुरआन', 'क़ुरान', 'क़ुर्आन'], ps: ['قرآن'], id: ['Al-Qur\'an', 'Alquran', 'Quran'] },
  { en: ['Injil', 'Injeel', 'Gospel'], ar: ['الإنجيل', 'إنجيل'], ur: ['انجیل'], tr: ['İncil'], so: ['Injiil'], fr: ['Évangile', 'Injil'], bn: ['ইঞ্জিল', 'ইনজিল', 'ইঞ্জীল', 'ইনজীল'], fa: ['انجیل'], bs: ['Indžil'], sq: ['Inxhil', 'Ungjill'], hi: ['इंजील', 'इन्जील', 'इनजील'], ps: ['انجیل'], id: ['Injil'] },
  { en: ['Tawrat', 'Torah', 'Taurat'], ar: ['التوراة', 'توراة'], ur: ['تورات', 'توریت', 'توراۃ'], tr: ['Tevrat'], so: ['Tawraad', 'Towraad', 'Tawreed', 'Towreed'], fr: ['Torah', 'Thora'], bn: ['তাওরাত', 'তওরাত', 'তৌরাত'], fa: ['تورات'], bs: ['Tevrat', 'Tewrat'], sq: ['Tevrat', 'Teurat'], hi: ['तौरात', 'तौरेत'], ps: ['تورات'], id: ['Taurat'] },
  { en: ['Zabur', 'Zaboor', 'Psalms'], ar: ['الزبور', 'زبور'], ur: ['زبور'], tr: ['Zebur'], so: ['Zabuur', 'Sabuur'], fr: ['Zabour', 'Zabur', 'Psaumes'], bn: ['যাবূর', 'যাবুর', 'যবুর', 'জবুর', 'যবূর'], fa: ['زبور'], bs: ['Zebur'], sq: ['Zebur'], hi: ['^ज़बूर'], ps: ['زبور'], id: ['Zabur'] },
];
// NAMES: end

// ---------- the English line ----------

const bareS = s => String(s).replace(/['\u2019]s(?![\p{L}\p{N}])/gu, '');      // (Musa's is Musa)
// The signs of blessing hold the letters of الله and علي once they are taken apart: out of both lines before anything is looked for.
const noSigns = s => String(s).replace(/[\uFDFA\uFDFB]/g, ' ');
const EVERYDAY = ['Job', 'Lot'];      // a name never comes after these: "A Lot of Good", "Your Job"
const BEFORE = /(^|[^\p{L}])(a|an|the|this|that|my|your|his|her|its|our|their|every|each|no|good|great|nice|new)\s+$/iu;
function withCapital(raw, form) {
  for (let i = raw.indexOf(form); i >= 0; i = raw.indexOf(form, i + 1)) {
    const before = raw.slice(0, i), after = raw.slice(i + form.length);
    if (/[\p{L}\p{N}\p{M}]$/u.test(before) || /^[\p{L}\p{N}\p{M}]/u.test(after)) continue;
    if (EVERYDAY.indexOf(form) < 0 || !BEFORE.test(before)) return true;
  }
  return false;
}
// "may Allah ...", "... of Allah be ...": a wish after somebody's name, which a language may write as two letters in brackets. A line that
// names Allah only so may lose the name, but never to a word for God (nameLost); an Allah standing elsewhere in the line must be there.
const notOnlyWish = words => words.some((w, i) => w === 'allah' && words[i - 1] !== 'may' && words[i + 1] !== 'be');

// The names an English line holds: [{ x: the entry, as: the spelling that stands there, wish: Allah, only in a wish }]. The spellings are folded once for each list.
const ready = list => list.filter(x => x && Array.isArray(x.en)).map(x => ({ x, forms: x.en.map(f => {
  const cap = f.charAt(0) === '^', as = cap ? f.slice(1) : f;
  return { as, cap, all: ' ' + lettersOf(bareS(as)) + ' ', short: ' ' + normText(bareS(as)) + ' ' };      // (short: without "the" and "al-")
}) }));
function namesIn(en, entries) {
  const raw = bareS(noSigns(en)), line = ' ' + lettersOf(raw) + ' ', short = ' ' + normText(raw) + ' ', out = [];
  for (const { x, forms } of entries) {
    const at = forms.find(f => (f.cap ? withCapital(raw, f.as) : line.indexOf(f.all) >= 0)) || forms.find(f => !f.cap && f.short.length > 4 && short.indexOf(f.short) >= 0);
    if (at) out.push({ x, as: at.as, wish: !!x.never && !notOnlyWish(line.trim().split(' ')) });
  }
  return out;
}

// ---------- the translated line ----------

const tight = s => s.replace(/ /g, '');
// Joined in front of an Arabic word: and, then, by, for, like, the.
const ARAB = ['ar', 'ur', 'fa', 'ps'], AR_FRONT = /^[\u0648\u0641]?(?:\u0644\u0644|[\u0628\u0644\u0643]?(?:\u0627\u0644)?)$/;
const NOT_NAME = ['\u0648\u0627\u062D\u062F'];      // "one": not "and Uhud"
// What may be joined behind a name, on folded letters (case endings and little words), after a vowel and after another letter. Not here: a
// letter or two that make another word of it (Turkish saray, Bengali and Hindi "Christian" from ঈসা and ईसा). None: the word as it is.
const TR = '(?:(?:n?d[ae]n?|[ae]|[iu]|n[iu]n|l[ae]r|l[iu]|y?l[ae]|d[iu]r|t[iu]r|t[ae]n?|ki|c[ae]|s[iu]|y[iuae]|n[ae]|n[iu]))*';
const ENDS = {
  ar: ['', '\u0627|\u064A\u0646|\u0648\u0646|\u0627\u0646|\u0627\u062A'],
  fa: ['\u064A|\u064A\u064A|\u0631\u0627|\u0647\u0627|\u0627\u0633\u062A', '\u0631\u0627|\u0647\u0627|\u0627\u0633\u062A'],
  tr: ['(?:y[iuae]|n[iu]n|n[iuae]|d[ae]n?|y?l[ae]|l[ae]r|l[iu]|s[iu]|yd[iu]|yk[ae]n|d[iu]r)' + TR, '(?:[iuae]|[iu]n|[dt][ae]n?|l[ae]|l[ae]r|l[iu]|[dt][iu]r)' + TR],
  so: ['', 0].map(() => 'na|se|ba|ka|ku|da|du|kii|kiisa|dii|h|ah|i|u|ow|yow|uu|ay|oo'),
  fr: ['', ''],
  bs: ['', 0].map(() => 'a|e|i|o|u|m|om|em|ama|[oe]v(?:a|e|i|o|u|og|oj|om|im|ih|omu)?|in(?:a|e|i|o|u|og|oj|om|im|ih)?|ji|jin|jin[aeiou]|jom|jo|j[aeu]'),
  sq: ['', 0].map(() => 'a|i|t|n|s|se|ne|in|it|ut|un'),
  bn: ['', 0].map(() => '(?:\u09B0|\u098F\u09B0|\u09C7\u09B0|\u0995\u09C7|\u09A4\u09C7|\u09AF\u09BC|\u09AF\u09BC\u09C7|\u09AF\u09BC\u09C7\u09B0|\u09C7|\u0993|\u0987|\u0995\u09C7\u0993|\u099F\u09BF|\u099F\u09BE|\u099F\u09BF\u09B0|\u09B0\u09BE|\u09A6\u09C7\u09B0|\u09C7\u09B0\u09BE)[\u0993\u0987]?'),
  hi: ['', 0].map(() => '\u0928\u0947|\u0915\u094B|\u0915\u093E|\u0915\u0947|\u0915\u0940|\u0938\u0947|\u092E\u0947\u0902|\u092A\u0930|\u0924\u0915|\u091C\u0940'),
  id: ['', 0].map(() => 'ku|mu|nya|lah|kah|pun'),
};
export const ENDS_RE = {};
for (const c of Object.keys(ENDS)) ENDS_RE[c] = ENDS[c].map(e => new RegExp('^(?:' + e + ')?$'));

// Is the form there as a word of its own: after a joined prefix perhaps, and with one of the endings above, or (open) with anything after it?
function alone(words, f, open, c) {
  const arab = /[\u0600-\u06FF]/.test(f), ends = ENDS_RE[arab && ARAB.indexOf(c) < 0 ? 'ar' : c], end = ends && ends[/[aeiou\u0627]$/.test(f) ? 0 : 1];
  return words.some(w => {
    const i = w.indexOf(f);
    if (i < 0 || NOT_NAME.indexOf(w) >= 0) return false;
    if (i > 0 && !(arab && AR_FRONT.test(w.slice(0, i)))) return false;
    const rest = w.slice(i + f.length);
    return !rest || open || (!!end && end.test(rest));
  });
}

// The phrase inside the sign ﷺ, by its own letters: where a line writes it out, its first three words are taken out, so that the names
// in it stand for nobody. In Latin letters: the first word, or the first two, of the same phrase ("sall..." and what "alla..." it is joined to).
const PHRASE = lettersOf('\uFDFA'.normalize('NFKD')).split(' ').slice(0, 3).join(' ');
const noPhrase = s => (' ' + s + ' ').split(' ' + PHRASE + ' ').join('  ').replace(/ sh?[ao]ll?all?a+h[a-z]*(?= )| sh?[ao]ll?a? alla+h[a-z]*(?= )/g, ' ').replace(/ +/g, ' ').trim();

// A translated line made ready: its letters without spaces ("Al-Quran" and "alquran" are one), and its words, also cut at an apostrophe
// (d'Ali, Musa'nın: the name is then a whole word).
function readied(text) {
  const raw = bareS(noSigns(text)), line = noPhrase(lettersOf(raw));
  const cut = raw.replace(/['\u2018\u2019\u02BC\u0060\u00B4]/g, ' ');
  return { all: tight(line), words: line.split(' ').concat(cut === raw ? [] : noPhrase(lettersOf(cut)).split(' ')) };
}

// Every way an entry may stand in a line of language c, folded once: [{ f, care, open }].
const kept = new WeakMap();
const read = s => { const care = s.charAt(0) === '^', open = care && s.slice(-1) === '*'; return { f: tight(lettersOf(bareS(s.slice(care ? 1 : 0, open ? -1 : undefined)))), care, open }; };
function waysOf(x, c) {
  let by = kept.get(x);
  if (!by) { by = {}; kept.set(x, by); }
  if (by[c]) return by[c];
  const out = [];
  for (const s of x[c].concat(c === 'ar' ? [] : x.ar || [])) out.push(read(s));
  // The Arabic "li-" swallows the article's first letter (الليل, لليل).
  for (const w of out.slice()) if (/^\u0627\u0644\u0644/.test(w.f)) out.push(Object.assign({}, w, { f: w.f.slice(1) }));
  // An English spelling, unless it is one of the language's own already. A short one counts only as a word of its own.
  for (const s of x.en) { const w = read(s); if (!out.some(y => y.f === w.f)) out.push(Object.assign(w, { care: w.care || w.f.length < 5 })); }
  by[c] = out.filter(w => w.f);
  return by[c];
}
const holds = (line, x, c) => waysOf(x, c).some(w => (w.care ? alone(line.words, w.f, w.open, c) : line.all.indexOf(w.f) >= 0));
// Is this one word a form of the name, with an ending of its language or none? (say-glory.js)
export const isWordOf = (x, word, c) => { const { words } = readied(word); return !!x[c] && waysOf(x, c).some(w => alone(words, w.f, w.open, c)); };
// Does the line hold a word for God that never stands in for the name (x.never)?
const holdsNever = (line, x, c) => ((x.never && x.never[c]) || []).map(read).some(w => alone(line.words, w.f, w.open, c));

// The names of an English line are kept: the sheet looks a whole reply over again at every draw.
let seen = new Map(), seenOf = null, entries = [];
function named(en, list) {
  if (seenOf !== list) { seenOf = list; entries = ready(list); seen = new Map(); }
  if (seen.size > 4000) seen = new Map();
  let r = seen.get(en);
  if (!r) { r = namesIn(en, entries); seen.set(en, r); }
  return r;
}

// (the English line, the translated line, its language) gives a reason, or '' when no name is missing.
export function nameLost(en, text, lang, list = NAMES) {
  let line = null;
  for (const { x, as, wish } of named(String(en), list)) {
    if (!Array.isArray(x[lang]) || !x[lang].length) continue;
    if (!line) line = readied(text);
    if (!holds(line, x, lang) && (!wish || holdsNever(line, x, lang))) return t('the name {name} is not in this line', { name: as });
  }
  return '';
}

// A word teams may type for an answer: is it a word for God where the English answer (`answers`: every spelling the teacher accepts) names
// Allah? Such a word is never kept (checkReply in lesson-say.js, `drop`), whatever else stands in the line.
export function notAllah(answers, word, lang) {
  const at = named(answers.join(' / '), NAMES).find(n => n.x.never);
  if (!at) return false;
  const line = readied(word);
  return holdsNever(line, at.x, lang) && !holds(line, at.x, lang);
}
