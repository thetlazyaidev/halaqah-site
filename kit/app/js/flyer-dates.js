// The days and months on the flyer in the site's twelve other languages. English stays in flyer-art.js.
// Written down here and not asked of the phone (toLocaleDateString), because a flyer is a picture that everybody gets: some phones have
// no Somali or Pashto and would write English, some write "M12 26" in Bosnian, and Persian would come out in another calendar than the
// time and place beside it. tools/flyer-test.js looks the lists over.
//   days: Sunday first. months: January first. line: how a whole date is put together. short, mshort: three letters or so for the
//   small round places (left out where a language has no short forms: the whole word is drawn smaller there).
// The numbers are 1, 2, 3 in every language: the time beside the date stays as the teacher typed it, so one flyer never mixes two kinds.
// Somali, Bosnian and Pashto: the pages use the same lists
import { OWN } from './dates.js';
const L = s => s.split(' ');
export const DATES = {
  ar: { days: L('الأحد الاثنين الثلاثاء الأربعاء الخميس الجمعة السبت'), months: L('يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر'), line: '{w} {d} {m}' },
  ur: { days: L('اتوار پیر منگل بدھ جمعرات جمعہ ہفتہ'), months: L('جنوری فروری مارچ اپریل مئی جون جولائی اگست ستمبر اکتوبر نومبر دسمبر'), line: '{w}، {d} {m}' },
  tr: { days: L('Pazar Pazartesi Salı Çarşamba Perşembe Cuma Cumartesi'), months: L('Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'), line: '{d} {m} {w}',
    short: L('Paz Pzt Sal Çar Per Cum Cmt'), mshort: L('Oca Şub Mar Nis May Haz Tem Ağu Eyl Eki Kas Ara') },
  so: { ...OWN.so, line: '{w}, {d} {m}' },
  fr: { days: L('Dimanche Lundi Mardi Mercredi Jeudi Vendredi Samedi'), months: L('janvier février mars avril mai juin juillet août septembre octobre novembre décembre'), line: '{w} {d} {m}', first: '1er',
    short: L('Dim Lun Mar Mer Jeu Ven Sam'), mshort: L('Janv Févr Mars Avr Mai Juin Juil Août Sept Oct Nov Déc') },
  bn: { days: L('রবিবার সোমবার মঙ্গলবার বুধবার বৃহস্পতিবার শুক্রবার শনিবার'), months: L('জানুয়ারি ফেব্রুয়ারি মার্চ এপ্রিল মে জুন জুলাই আগস্ট সেপ্টেম্বর অক্টোবর নভেম্বর ডিসেম্বর'), line: '{w}, {d} {m}' },
  fa: { days: L('یکشنبه دوشنبه سه‌شنبه چهارشنبه پنجشنبه جمعه شنبه'), months: L('ژانویه فوریه مارس آوریل مه ژوئن ژوئیه اوت سپتامبر اکتبر نوامبر دسامبر'), line: '{w} {d} {m}' },
  bs: { ...OWN.bs, line: '{w}, {d}. {m}' },
  sq: { days: ['E diel', 'E hënë', 'E martë', 'E mërkurë', 'E enjte', 'E premte', 'E shtunë'], months: L('janar shkurt mars prill maj qershor korrik gusht shtator tetor nëntor dhjetor'), line: '{w}, {d} {m}',
    short: L('Die Hën Mar Mër Enj Pre Sht'), mshort: L('Jan Shk Mar Pri Maj Qer Korr Gush Sht Tet Nën Dhj') },
  hi: { days: L('रविवार सोमवार मंगलवार बुधवार गुरुवार शुक्रवार शनिवार'), months: L('जनवरी फ़रवरी मार्च अप्रैल मई जून जुलाई अगस्त सितंबर अक्टूबर नवंबर दिसंबर'), line: '{w}, {d} {m}' },
  ps: { ...OWN.ps, line: '{w}، {d} {m}' },
  id: { days: L('Ahad Senin Selasa Rabu Kamis Jumat Sabtu'), months: L('Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember'), line: '{w}, {d} {m}',
    short: L('Ahd Sen Sel Rab Kam Jum Sab'), mshort: L('Jan Feb Mar Apr Mei Jun Jul Agu Sep Okt Nov Des') },
};
