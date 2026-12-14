-- =====================================================================
--  Data awal (master) SDBHSM
--  Placeholder di teks umpan balik: {jawaban} = jawaban konseli,
--  {nama} = nama lengkap konseli. Teks boleh memakai <b>, <i>, <p>.
-- =====================================================================
BEGIN;

INSERT INTO questions (question_id, seq, letter, question_text, feedback_match, feedback_reflect, reflect_media_type, reflect_media_url) VALUES
('qu1', 1, 'S', 'Siapakah Anda ?',
 'Anda sadar bahwa anda adalah <b>{jawaban}</b> bernama <b>{nama}</b> yang diciptakan Allah atas kehendak-Nya.',
 'Jika Anda <b>{jawaban}</b>, mari kita amati...<p>Anda termasuk makhluk Allah jenis yang mana?</p><p>Harus disadari bahwa anda adalah makhluk Allah jenis manusia bernama <b>{nama}</b> yang lahir dari seorang ibu dan dinafkahi ayah.</p>',
 'image', '/uploads/img/peta_konsep_mahluk_allah.png'),
('qu2', 2, 'D', 'Darimana Anda berasal ?',
 'Anda sadar bahwa anda berasal dari <b>{jawaban}</b> bernama <b>{nama}</b>.',
 'Jika anda berasal dari <b>{jawaban}</b> maka seharusnya anda memiliki saudara kandung minimal sejumlah 100 atau 1000 orang. Karena rahim ibu dalam setiap bulan mengeluarkan ratusan ovum dan sperma ayah satu kali keluar jumlahnya ratusan bahkan ribuan, kenapa anda dan saudara kandung anda yang diberi kesempatan hidup di semesta ini?',
 NULL, NULL),
('qu3', 3, 'B', 'Berada dimana Anda saat ini ?',
 'Anda sadar bahwa anda saat ini berada di <b>{jawaban}</b>. Di manapun anda sekarang pasti sedang berada di alam semesta, yaitu alam sementara yang akan hancur lebur tanpa sisa pada saatnya tiba.',
 'Berada di mana anda saat ini? Di <b>{jawaban}</b> atau di bumi (planet biru) galaksi tata surya, alam semesta, alam sementara yang akan hancur saat Kiamat tiba.',
 NULL, NULL),
('qu4', 4, 'H', 'Hendak kemana tujuan Anda ?',
 'Anda sadar bahwa tujuan anda yaitu <b>{jawaban}</b>. Selain itu juga tujuan kita mendapatkan Rahmat dan Ridho Allah.',
 'Jika anda menjawab <b>{jawaban}</b>, jika demikian tujuan anda...<p>Hendak ke mana tujuan anda? Tentu... mendapatkan Rahmat dan Ridho Allah dan meraih kenikmatan surga.</p>',
 NULL, NULL),
('qu5', 5, 'S', 'Sedang apa Anda sekarang ?',
 'Anda sadar bahwa anda sekarang ini sedang <b>{jawaban}</b> untuk menjemput Rahmat dan Ridho Allah.',
 'Jika anda sekarang sedang <b>{jawaban}</b>...<p>Mari amati, apakah yang anda kerjakan saat ini adalah tiket untuk meraih Rahmat dan Ridho Allah, atau sebaliknya?</p><p>Mari kita hitung dan kita nilai, dari sejak bangun tidur hari ini sampai tarikan nafas detik ini, berapa aktivitas (ucapan, perbuatan, sikap) yang bernilai menjemput Rahmat dan Ridho Allah? Mana yang lebih banyak anda kumpulkan, apakah tiket ke surga atau ke neraka?</p>',
 NULL, NULL),
('qu6', 6, 'M', 'Manfaat apa yang Anda peroleh ?',
 'Anda sadar bahwa anda mendapat manfaat <b>{jawaban}</b> untuk Anda, keluarga, dan lingkungan.',
 '<b>{jawaban}</b>, hal ini apakah ada manfaatnya?<p>Bukankah manusia (insan kamil) adalah yang mampu menjalankan tugas sebagai hamba Allah (abdi Allah) dan Khalifah Allah (berperan dalam kelestarian, kesejahteraan manusia dan makhluk lainnya di semesta ini)?</p>',
 NULL, NULL)
ON CONFLICT (question_id) DO NOTHING;

INSERT INTO alternative_answers (question_id, answer_text) VALUES
('qu1','Manusia'), ('qu1','Dari Allah'), ('qu1','Hamba Allah'), ('qu1','Mahluk Allah'), ('qu1','Mahluk Ciptaan Allah'), ('qu1','Makhluk Allah'),
('qu2','Dari Allah'), ('qu2','Dari Kehendak Allah'), ('qu2','Dari Saripati Tanah'),
('qu3','Bumi Allah'), ('qu3','Alam Semesta'), ('qu3','Alam Sementara'),
('qu4','Surga Allah'), ('qu4','Kembali Kepada Allah'),
('qu5','Beribadah kepada Allah'), ('qu5','Mencari Ridho Allah'),
('qu6','Membantu Mensejahterakan')
ON CONFLICT DO NOTHING;

INSERT INTO question_media (question_id, media_type, file_name, title)
SELECT v.q, 'audio', v.f, v.t FROM (VALUES
  ('qu1','/uploads/audio/siapakah_anda_1.mp3','Siapakah Anda (1)'),
  ('qu2','/uploads/audio/darimana_anda_1.mp3','Darimana Anda (1)')
) AS v(q,f,t)
WHERE NOT EXISTS (SELECT 1 FROM question_media);

-- Versi bahasa Inggris (hanya diisi bila masih kosong)
UPDATE questions q SET
  question_text_en    = COALESCE(q.question_text_en, v.qt),
  feedback_match_en   = COALESCE(q.feedback_match_en, v.fm),
  feedback_reflect_en = COALESCE(q.feedback_reflect_en, v.fr)
FROM (VALUES
 ('qu1', 'Who are you?',
  'You are aware that you are <b>{jawaban}</b> named <b>{nama}</b>, created by Allah by His will.',
  'If you are <b>{jawaban}</b>, let us observe...<p>Which kind of Allah''s creation are you?</p><p>Realise that you are a creation of Allah of the human kind named <b>{nama}</b>, born of a mother and provided for by a father.</p>'),
 ('qu2', 'Where do you come from?',
  'You are aware that your origin is <b>{jawaban}</b>, named <b>{nama}</b>.',
  'If you come from <b>{jawaban}</b>, then you should have at least 100 or 1,000 siblings. Every month a mother''s womb releases an ovum and a father releases hundreds or even thousands of sperm at once, so why were you and your siblings the ones given the chance to live in this universe?'),
 ('qu3', 'Where are you right now?',
  'You are aware that you are now in <b>{jawaban}</b>. Wherever you are now, you are surely in the universe, a temporary world that will be destroyed without a trace when its time comes.',
  'Where are you right now? In <b>{jawaban}</b>, or on Earth (the blue planet), in the solar system, in the universe, a temporary world that will be destroyed on the Day of Judgement?'),
 ('qu4', 'Where are you heading?',
  'You are aware that your goal is <b>{jawaban}</b>. Beyond that, our goal is to attain the Mercy and Pleasure of Allah.',
  'If your answer is <b>{jawaban}</b>, then that is your goal...<p>Where are you heading? Surely... to attain the Mercy and Pleasure of Allah and the bliss of Paradise.</p>'),
 ('qu5', 'What are you doing now?',
  'You are aware that you are now <b>{jawaban}</b> to seek the Mercy and Pleasure of Allah.',
  'If you are now <b>{jawaban}</b>...<p>Let us observe: is what you are doing now a ticket to the Mercy and Pleasure of Allah, or the opposite?</p><p>Let us count and weigh, from waking up today until this very breath, how many of your activities (words, deeds, attitudes) were worth seeking the Mercy and Pleasure of Allah? Which have you collected more of, tickets to Paradise or to Hell?</p>'),
 ('qu6', 'What benefit do you gain?',
  'You are aware that you gain the benefit of <b>{jawaban}</b> for yourself, your family and your surroundings.',
  '<b>{jawaban}</b>, is there any benefit in this?<p>Is not a complete human being (insan kamil) one who is able to carry out the role of a servant of Allah (abdi Allah) and a vicegerent of Allah (khalifah), taking part in preserving and bringing prosperity to people and all creatures in this universe?</p>')
) AS v(id, qt, fm, fr)
WHERE q.question_id = v.id;

-- Jawaban alternatif berbahasa Inggris
INSERT INTO alternative_answers (question_id, answer_text) VALUES
('qu1','Human'), ('qu1','Servant Of Allah'), ('qu1','Creation Of Allah'), ('qu1','Creature Of Allah'),
('qu2','From Allah'), ('qu2','By The Will Of Allah'), ('qu2','From The Essence Of Clay'),
('qu3','Earth Of Allah'), ('qu3','The Universe'), ('qu3','A Temporary World'),
('qu4','Paradise Of Allah'), ('qu4','Returning To Allah'),
('qu5','Worshipping Allah'), ('qu5','Seeking The Pleasure Of Allah'),
('qu6','Helping Others Prosper')
ON CONFLICT DO NOTHING;

COMMIT;
