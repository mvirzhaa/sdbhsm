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

COMMIT;
