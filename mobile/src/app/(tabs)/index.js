import React, { useCallback, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { Button, C, Card, Eyebrow, H2, Letter, P, Progress, Row, Screen, SideTag } from '../../components/ui';

export default function Beranda() {
  const { user } = useAuth();
  const [p, setP] = useState(null);
  const [qs, setQs] = useState([]);
  const [about, setAbout] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pr, q, ab] = await Promise.all([api.progress(), api.questions(), api.about()]);
      setP(pr); setQs(q); setAbout(ab.paragraphs);
    } catch {} finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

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
      <View style={st.hero}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={st.eb}>ASSALAMU'ALAIKUM, {String(user?.firstname || '').toUpperCase()}</Text>
            <Text style={st.title}>Bimbingan dan Konseling Islami</Text>
          </View>
          <Image source={require('../../../assets/logo.png')} style={st.logo} resizeMode="contain" />
        </Row>
        <Text style={st.lead}>Jawab enam pertanyaan kartu SDBHSM pada Side A, renungkan evaluasinya, lalu jawab kembali pada Side B.</Text>
        <Button title={label} icon="play-circle" variant="gold" onPress={start} disabled={!p} />
      </View>

      {p && (
        <Card>
          <Eyebrow>Kemajuan Anda</Eyebrow>
          <H2>Progres Konseling</H2>
          <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}><SideTag side="A" /><Text>{p.sideADone}/6</Text></Row>
          <Progress value={p.sideADone / 6} />
          <Row style={{ justifyContent: 'space-between', marginTop: 14, marginBottom: 6 }}><SideTag side="B" /><Text>{p.sideBDone}/6</Text></Row>
          <Progress value={p.sideBDone / 6} />
        </Card>
      )}

      <Card>
        <Eyebrow>Tentang</Eyebrow>
        <H2>Apa itu SDBHSM?</H2>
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
