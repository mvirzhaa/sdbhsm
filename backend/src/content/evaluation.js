'use strict';
/**
 * Konten evaluasi Side A dan Muhasabah (dipindahkan dari resultside1.php & result.php lama).
 * Disajikan sebagai daftar blok agar bisa dirender oleh web (EJS) maupun aplikasi mobile.
 * Jenis blok: heading | text (HTML sederhana) | image | youtube
 */
const { escapeHtml: e } = require('../lib/util');

function b(s) { return `<b>${e(s)}</b>`; }

/** @param {Object<number,string>} a jawaban Side A per nomor urut (1..6) */
function sideAEvaluation(a, lang) {
  if (lang === 'en') return sideAEvaluationEn(a);
  const blocks = [
    { type: 'text', html: '<b>Dari hasil jawaban Anda di atas, mari kita cermati hasil jawaban tersebut:</b>' },

    { type: 'heading', seq: 1, letter: 'S', text: 'Siapakah Anda?' },
    { type: 'text', html: `Jika Anda ${b(a[1])}, mari kita amati... Apakah nama Anda dan nama orang tua Anda hanya satu-satunya di semesta ini? Bukankah orang lain juga memiliki nama yang sama? Jadi, siapakah Anda?` },
    { type: 'image', url: '/uploads/img/peta_konsep_mahluk_allah.png', caption: 'Peta konsep makhluk Allah' },
    { type: 'text', html: 'Anda termasuk makhluk Allah jenis yang mana?' },

    { type: 'heading', seq: 2, letter: 'D', text: 'Darimana Anda berasal?' },
    { type: 'text', html: `Jika Anda berasal dari ${b(a[2])}, apakah keadaannya seperti ini: di malam gelap gulita saat hujan turun rintik-rintik, lalu “<i>Cling...</i>” muncullah seorang bayi (Anda) di ${b(a[2])}, apakah begitu kejadiannya? Atau saat siang terik matahari lalu bumi terbelah “<i>Krakk!</i>” keluar seorang bayi (Anda), begitukah kejadiannya?` },
    { type: 'youtube', id: 'FeXcjEXsDOo', caption: 'Mari perhatikan video berikut' },

    { type: 'heading', seq: 3, letter: 'B', text: 'Berada dimana Anda saat ini?' },
    { type: 'text', html: `Jika Anda sekarang berada di ${b(a[3])}, coba amati ${b(a[3])} berada di provinsi mana? Lalu berada di negara mana?` },
    { type: 'youtube', id: 'iR1KW5VrrgY', caption: 'Lihatlah, Anda berada di planet biru bernama Bumi' },
    { type: 'text', html: 'Kemudian Anda ke arah luar lagi, Anda berada di galaksi tata surya... Masya Allah... ciptaan Allah, lautan dan milyaran planet. Betapa kecilnya Anda?' },
    { type: 'text', html: 'Selanjutnya, apakah ketika Anda meninggal dunia, ruh Anda dapat jalan-jalan pergi ke berbagai planet itu? Tentu tidak, karena setelah kematian Anda masuk ke alam barzah.' },
    { type: 'text', html: 'Apakah ketika terjadi Kiamat Kubro kehancuran hanya terjadi pada Bumi saja, atau pada seluruh alam semesta? Apakah Anda mampu menyelamatkan diri saat Kiamat Kubro dengan pergi ke planet lain? Bukankah semua alam semesta akan hancur lebur saat terjadi Kiamat Kubro?' },
    { type: 'text', html: 'Berada di mana Anda saat ini? Di manapun Anda sekarang pasti sedang berada di dunia, yaitu alam sementara yang akan hancur lebur tanpa sisa pada saatnya tiba.' },
    { type: 'youtube', id: 'cN8MD8pH5zs', caption: 'Renungan alam semesta' },

    { type: 'heading', seq: 4, letter: 'H', text: 'Hendak kemana tujuan Anda?' },
    { type: 'text', html: `Jika tujuan Anda ${b(a[4])}, apakah begitu Anda sampai ke tujuan tersebut, maka “<i>Twing!!</i>” semua kehidupan Anda berakhir, selesai? Apakah setelah mendapatkan hal tersebut, maka “<i>Cling!!</i>” semua menghilang begitu saja? Mari amati perjalanan Anda selanjutnya...` },
    { type: 'image', url: '/uploads/img/dakwahmuslimah_com-hidup.jpg', caption: 'Perjalanan hidup manusia' },
    { type: 'text', html: 'Apakah Anda mampu menghindari satu atau beberapa dari proses perjalanan ini? Hendak ke mana tujuan Anda... Surga? Siapa pemilik surga? Apakah Sang Pemilik surga membebaskan siapa pun boleh masuk dan berada di surga? Tentu hanya atas Rahmat dan Ridho Allah maka keselamatan dan kenikmatan dunia dan akhirat dapat diraih.' },

    { type: 'heading', seq: 5, letter: 'S', text: 'Sedang apa Anda sekarang?' },
    { type: 'text', html: `Apabila Anda sekarang sedang ${b(a[5])}, mari amati: dalam setiap tarikan nafas, dalam setiap detak jantung, di setiap ruang dan waktu di mana kita berada, apakah kita melakukan aktivitas, menggunakan pikiran dan sikap kita yang bernilai meraih Rahmat dan Ridho Allah?` },

    { type: 'heading', seq: 6, letter: 'M', text: 'Manfaat apa yang Anda peroleh?' },
    { type: 'text', html: `${b(a[6])}, apakah hal ini ada manfaatnya untuk Anda, keluarga, dan lingkungan? Bukankah sebaik-baik manusia adalah yang bermanfaat untuk orang lain?` },
  ];
  return blocks;
}

const COMPARE_NOTE = [
  '<b>Silakan amati jawaban Anda pada Side A, bandingkan dengan jawaban Anda pada Side B. Manakah yang lebih baik?</b>',
  'Berapa lama kita masih diberi kesempatan hidup? Bisa jadi tinggal 1 tahun, 1 bulan, atau 1 hari bahkan 1 jam.',
  'Tergantung pada pilihan Anda sendiri, apakah sisa waktu yang Anda miliki akan berada pada keadaan seperti <b>Side B</b> atau tetap pada <b>Side A</b>.',
];

const MUHASABAH = [
  'Kita adalah makhluk Allah jenis manusia, yang lahir dari seorang ibu yang diberi kesempatan hidup di semesta ini.',
  'Sekarang ini kita berada di semesta, tepatnya di bumi yang hanya bersifat sementara. Karena bumi, galaksi tata surya, dan alam semesta akan hancur saat Kiamat tiba.',
  'Tujuan kita sekarang ini mencari Rahmat dan Ridho Allah agar keselamatan dan kenikmatan dunia dan akhirat dapat diraih, yang pada akhirnya Surga-Nya yang menjadi tempat singgah nanti.',
  'Dalam setiap detak jantung, di setiap ruang dan waktu, berpikir dan melakukan segala aktivitas yang sedang dikerjakan harus bernilai meraih Rahmat dan Ridho Allah.',
  'Kemudian, apa yang kita lakukan harus bernilai manfaat. Karena kita sebagai manusia (insan kamil) harus mampu menjalankan tugas sebagai hamba Allah (abdi Allah) dan Khalifah Allah (berperan dalam kelestarian, kesejahteraan manusia dan makhluk lainnya di semesta ini).',
];

const MUHASABAH_AUTHOR = 'Dr. Hj. Imas Kania Rahman, M.A.';

const ABOUT = [
  'Permainan kartu SDBHSM adalah permainan interaktif antara konselor dan konseli yang bertujuan mendorong konseli mengalami situasi dalam kontinum kesadaran yang melemah kemudian bergeser pada kesadaran penuh dengan prinsip di sini dan sekarang.',
  'Kartu SDBHSM merupakan media G-Pro yang berisi enam slogan, yaitu: (S) Siapakah Anda?; (D) Dari mana Anda berasal?; (B) Berada di mana Anda saat ini?; (H) Hendak ke mana tujuan Anda?; (S) Sedang apa Anda saat ini?; dan (M) Manfaat apa yang Anda peroleh?. Strategi konseling individual dilakukan dengan permainan dialog internal yang diadaptasi dari Terapi Gestalt Frederick S. Perls.',
];


function sideAEvaluationEn(a) {
  return [
    { type: 'text', html: '<b>Based on your answers above, let us reflect on them carefully:</b>' },

    { type: 'heading', seq: 1, letter: 'S', text: 'Who are you?' },
    { type: 'text', html: `If you are ${b(a[1])}, let us observe... Are your name and your parents' names the only ones in this universe? Don't other people have the same names? So, who are you?` },
    { type: 'image', url: '/uploads/img/peta_konsep_mahluk_allah.png', caption: 'Concept map of the creations of Allah' },
    { type: 'text', html: 'Which kind of Allah\'s creation are you?' },

    { type: 'heading', seq: 2, letter: 'D', text: 'Where do you come from?' },
    { type: 'text', html: `If you come from ${b(a[2])}, did it happen like this: on a pitch-dark night while rain was drizzling, then “<i>Cling...</i>” a baby (you) appeared in ${b(a[2])}? Or in the blazing midday sun the earth split open “<i>Krakk!</i>” and a baby (you) came out, is that how it happened?` },
    { type: 'youtube', id: 'FeXcjEXsDOo', caption: 'Please watch the following video' },

    { type: 'heading', seq: 3, letter: 'B', text: 'Where are you right now?' },
    { type: 'text', html: `If you are now in ${b(a[3])}, observe: which province is ${b(a[3])} in? And which country?` },
    { type: 'youtube', id: 'iR1KW5VrrgY', caption: 'Look, you are on the blue planet called Earth' },
    { type: 'text', html: 'Then move further out, you are in the solar system... Masya Allah... the creation of Allah, oceans and billions of planets. How small are you?' },
    { type: 'text', html: 'Next, when you die, can your soul travel to those planets? Of course not, because after death you enter the realm of barzakh.' },
    { type: 'text', html: 'When the Great Day of Judgement (Kiamat Kubro) comes, will only the Earth be destroyed, or the whole universe? Could you save yourself by moving to another planet? Will not the entire universe be utterly destroyed on that day?' },
    { type: 'text', html: 'Where are you right now? Wherever you are, you are surely in this world, a temporary realm that will be destroyed without a trace when its time comes.' },
    { type: 'youtube', id: 'cN8MD8pH5zs', caption: 'Reflection on the universe' },

    { type: 'heading', seq: 4, letter: 'H', text: 'Where are you heading?' },
    { type: 'text', html: `If your goal is ${b(a[4])}, once you reach it, does “<i>Twing!!</i>” your whole life simply end? After obtaining it, does everything “<i>Cling!!</i>” just disappear? Let us observe your next journey...` },
    { type: 'image', url: '/uploads/img/dakwahmuslimah_com-hidup.jpg', caption: 'The journey of human life' },
    { type: 'text', html: 'Can you avoid one or more stages of this journey? Where are you heading... Paradise? Who owns Paradise? Does its Owner let anyone enter and stay there freely? Surely only by the Mercy and Pleasure of Allah can safety and bliss in this world and the Hereafter be attained.' },

    { type: 'heading', seq: 5, letter: 'S', text: 'What are you doing now?' },
    { type: 'text', html: `If you are now ${b(a[5])}, let us observe: with every breath, every heartbeat, in every place and time we are in, do our activities, thoughts and attitudes have the value of attaining the Mercy and Pleasure of Allah?` },

    { type: 'heading', seq: 6, letter: 'M', text: 'What benefit do you gain?' },
    { type: 'text', html: `${b(a[6])}, does this bring benefit to you, your family and your surroundings? Is not the best of people the one who is most beneficial to others?` },
  ];
}

const COMPARE_NOTE_EN = [
  '<b>Observe your answers on Side A and compare them with your answers on Side B. Which is better?</b>',
  'How long do we still have to live? Perhaps one year, one month, one day or even one hour.',
  'It depends on your own choice whether the rest of your time will be spent in the state of <b>Side B</b> or remain at <b>Side A</b>.',
];

const MUHASABAH_EN = [
  'We are creations of Allah of the human kind, born of a mother and given the chance to live in this universe.',
  'We are now in the universe, precisely on Earth, which is only temporary, because the Earth, the solar system and the universe will be destroyed when the Day of Judgement comes.',
  'Our goal now is to seek the Mercy and Pleasure of Allah so that safety and bliss in this world and the Hereafter can be attained, and in the end His Paradise becomes our resting place.',
  'In every heartbeat, in every place and time, our thinking and all the activities we do must have the value of attaining the Mercy and Pleasure of Allah.',
  'Furthermore, what we do must be beneficial, because as complete human beings (insan kamil) we must be able to carry out our role as servants of Allah (abdi Allah) and vicegerents of Allah (khalifah), taking part in preserving and bringing prosperity to humankind and other creatures in this universe.',
];

const ABOUT_EN = [
  'The SDBHSM card game is an interactive game between counsellor and counselee that aims to lead the counselee from a weakened state of awareness towards full awareness, following the principle of here and now.',
  'The SDBHSM card is a G-Pro medium containing six slogans: (S) Who are you?; (D) Where do you come from?; (B) Where are you right now?; (H) Where are you heading?; (S) What are you doing now?; and (M) What benefit do you gain?. The individual counselling strategy uses internal dialogue games adapted from Frederick S. Perls\' Gestalt Therapy.',
];

const pick = (lang, idv, env) => (lang === 'en' ? env : idv);

const LETTER_COLORS = { 1: '#ED7D31', 2: '#8C8C8C', 3: '#E0A800', 4: '#5B9BD5', 5: '#70AD47', 6: '#D9622B' };

module.exports = {
  sideAEvaluation, MUHASABAH_AUTHOR, LETTER_COLORS,
  COMPARE_NOTE, MUHASABAH, ABOUT,
  compareNote: (lang) => pick(lang, COMPARE_NOTE, COMPARE_NOTE_EN),
  muhasabah: (lang) => pick(lang, MUHASABAH, MUHASABAH_EN),
  about: (lang) => pick(lang, ABOUT, ABOUT_EN),
};
