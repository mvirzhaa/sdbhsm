import React, { useCallback, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { Button, C, Card, Eyebrow, H2, Letter, P, Progress, Row, Screen, SideTag } from '../../components/ui';
import { Ionicons } from '@expo/vector-icons';
import { sendLocationOnce } from '../../lib/location';
import { t } from '../../lib/i18n';

export default function Beranda() {
  const { user } = useAuth();
  const [p, setP] = useState(null);
  const [qs, setQs] = useState([]);
  const [about, setAbout] = useState([]);
  const [loading, setLoading] = useState(false);
  const [consent, setConsent] = useState(undefined);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pr, q, ab, lc] = await Promise.all([api.progress(), api.questions(), api.about(), api.locationConsent()]);
      setP(pr); setQs(q); setAbout(ab.paragraphs); setConsent(lc.consent);
      if (lc.consent === true && user?.role === 'konseli') sendLocationOnce();
    } catch {} finally { setLoading(false); }
  }, [user]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function answerConsent(v) {
    await api.setLocationConsent(v);
    setConsent(v);
    if (v) sendLocationOnce();
  }

  function start() {
    if (!p) return;
    if (!p.sideAComplete) return router.push(`/side-a/${p.nextASeq || 1}`);
    if (!p.sideBDone) return router.push('/evaluasi');
    if (!p.sideBComplete) return router.push(`/side-b/${p.nextBSeq}`);
    router.push('/konseling');
  }
  const label = !p ? 'Memuat…' : p.sideADone === 0 ? 'Mulai Permainan Kartu' : p.sideBComplete ? 'Lihat Hasil Konseling' : 'Lanjutkan Permainan';

  return (
    <Screen refreshing={loading} onRefresh={load}>
      {consent === null && user?.role === 'konseli' && (
        <Card style={{ borderLeftWidth: 4, borderLeftColor: C.gold }}>
          <Row style={{ alignItems: 'flex-start' }}>
            <Ionicons name="location" size={26} color={C.gold} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={{ fontWeight: '800', color: C.ink, marginBottom: 4 }}>{t('Bantu kami memetakan sebaran pengguna SDBHSM')}</Text>
              <Text style={{ color: C.muted, lineHeight: 20 }}>{t('Bolehkah kami mencatat lokasi perkiraan Anda (dibulatkan ± 1 km, tanpa alamat)? Data hanya dilihat admin untuk peta sebaran dan dapat Anda cabut kapan saja di menu Akun.')}</Text>
            </View>
          </Row>
          <Row style={{ gap: 10, marginTop: 12 }}>
            <Button title={t('Izinkan')} icon="checkmark" small onPress={() => answerConsent(true)} style={{ flex: 1 }} />
            <Button title={t('Tidak')} variant="outline" small onPress={() => answerConsent(false)} style={{ flex: 1 }} />
          </Row>
        </Card>
      )}
      <View style={st.hero}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={st.eb}>{t('ASSALAMU\'ALAIKUM, {nama}', { nama: String(user?.firstname || '').toUpperCase() })}</Text>
            <Text style={st.title}>{t('Bimbingan dan Konseling Islami')}</Text>
          </View>
          <Image source={require('../../../assets/logo.png')} style={st.logo} resizeMode="contain" />
        </Row>
        <Text style={st.lead}>{t('Jawab enam pertanyaan kartu SDBHSM pada Side A, renungkan evaluasinya, lalu jawab kembali pada Side B.')}</Text>
        <Button title={label} icon="play-circle" variant="gold" onPress={start} disabled={!p} />
      </View>

      {p && (
        <Card>
          <Eyebrow>{t('Kemajuan Anda')}</Eyebrow>
          <H2>{t('Progres Konseling')}</H2>
          <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}><SideTag side="A" /><Text>{p.sideADone}/6</Text></Row>
          <Progress value={p.sideADone / 6} />
          <Row style={{ justifyContent: 'space-between', marginTop: 14, marginBottom: 6 }}><SideTag side="B" /><Text>{p.sideBDone}/6</Text></Row>
          <Progress value={p.sideBDone / 6} />
        </Card>
      )}

      <Card>
        <Eyebrow>{t('Tentang')}</Eyebrow>
        <H2>{t('Apa itu SDBHSM?')}</H2>
        {about.map((t, i) => <P key={i}>{t}</P>)}
        {qs.map((q) => (
          <Row key={q.seq} style={st.slogan}><Letter seq={q.seq} letter={q.letter} size={30} /><Text style={{ marginLeft: 10, flex: 1 }}>{q.question_text}</Text></Row>
        ))}
      </Card>
    </Screen>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.navy, borderRadius: 18, padding: 18, marginBottom: 14 },
  eb: { color: C.gold, fontWeight: '700', fontSize: 11, letterSpacing: 1.4 },
  title: { color: '#fff', fontSize: 22, fontWeight: '800', marginTop: 6 },
  lead: { color: 'rgba(255,255,255,.85)', fontSize: 15, lineHeight: 22, marginVertical: 14 },
  logo: { width: 72, height: 72, backgroundColor: '#fff', borderRadius: 16 },
  slogan: { borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 10, marginTop: 8 },
});
