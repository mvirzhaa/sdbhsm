import React, { useEffect, useState } from 'react';
import { Image, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { api, mediaUrl } from '../../lib/api';
import { Alert, Button, C, Card, Letter, Loading, P, Row, Screen, SideTag, Steps } from '../../components/ui';
import AnswerInput from '../../components/AnswerInput';
import { t } from '../../lib/i18n';

export default function SideB() {
  const seq = Number(useLocalSearchParams().seq);
  const { width } = useWindowDimensions();
  const [q, setQ] = useState(null);
  const [done, setDone] = useState(0);
  const [fb, setFb] = useState(null);
  const [answer, setAnswer] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setQ(null); setFb(null); setAnswer(''); setErr('');
    Promise.all([api.getSideB(seq), api.progress()]).then(([d, p]) => {
      if (!p.sideAComplete) return router.replace(`/side-a/${p.nextASeq || 1}`);
      setQ(d); setDone(p.sideBDone);
      if (p.nextBSeq && seq > p.nextBSeq) router.replace(`/side-b/${p.nextBSeq}`);
    }).catch((e) => setErr(e.message));
  }, [seq]);

  async function submit() {
    setBusy(true); setErr('');
    try {
      const r = await api.answerSideB(seq, answer);
      setFb({ answer: r.answer, matched: r.matched, text: r.feedbackText, media: r.media });
      setDone((d) => Math.max(d, seq));
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  if (!q) return err ? <Screen><Alert>{err}</Alert></Screen> : <Loading />;
  const imgW = Math.min(width - 68, 640);
  return (
    <Screen>
      <Stack.Screen options={{ title: t(`Side B · ${seq}/6`) }} />
      <Steps current={seq} done={done} />
      <Card>
        <SideTag side="B" text={t(`SIDE B · PERTANYAAN ${seq} DARI 6`)} />
        <Row style={{ marginVertical: 18 }}>
          <Letter seq={seq} letter={q.letter} size={60} />
          <Text style={{ fontSize: 22, fontWeight: '800', color: C.navy, marginLeft: 14, flex: 1 }}>{q.title}</Text>
        </Row>
        {err ? <Alert>{err}</Alert> : null}
        {fb ? (
          <>
            <Text style={{ color: C.muted }}>{t('Jawaban Anda')}</Text>
            <Row style={{ marginVertical: 6, flexWrap: 'wrap' }}>
              <Text style={{ fontSize: 18, fontWeight: '800', marginRight: 8 }}>{fb.answer}</Text>
              <View style={{ backgroundColor: fb.matched ? '#e5f6ec' : '#fff3dc', borderRadius: 99, paddingHorizontal: 10, paddingVertical: 3, flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name={fb.matched ? 'checkmark-circle-outline' : 'bulb-outline'} size={14} color={fb.matched ? C.success : '#8a5a00'} />
                <Text style={{ marginLeft: 4, color: fb.matched ? C.success : '#8a5a00', fontWeight: '700', fontSize: 12 }}>{t(fb.matched ? 'Sadar' : 'Mari renungkan')}</Text>
              </View>
            </Row>
            <View style={{ borderLeftWidth: 4, borderLeftColor: fb.matched ? '#2e9e5b' : C.aku, backgroundColor: fb.matched ? '#effaf3' : '#f4f7fc', padding: 14, borderRadius: 8, marginVertical: 10 }}>
              <P style={{ marginBottom: 0 }}>{fb.text}</P>
            </View>
            {fb.media?.type === 'image' && <Image source={{ uri: mediaUrl(fb.media.url) }} style={{ width: imgW, height: imgW * 0.5, borderRadius: 8 }} resizeMode="contain" />}
            {fb.media?.type === 'youtube' && <Pressable onPress={() => WebBrowser.openBrowserAsync(`https://www.youtube.com/watch?v=${fb.media.url}`)}><Text style={{ color: C.navy2 }}>{t('▶ Putar video pendukung')}</Text></Pressable>}
            <View style={{ marginTop: 16, gap: 10 }}>
              {seq < 6
                ? <Button title={t('Selanjutnya')} icon="arrow-forward" onPress={() => router.replace(`/side-b/${seq + 1}`)} />
                : <Button title={t('Selesai & Lihat Hasil')} icon="flag" variant="success" onPress={() => router.replace('/konseling')} />}
              <Button title={t('Ubah jawaban')} icon="create-outline" variant="outline" onPress={() => { setAnswer(fb.answer); setFb(null); }} />
            </View>
          </>
        ) : (
          <>
            <AnswerInput value={answer} onChangeText={setAnswer} onSubmit={submit} />
            <Text style={{ color: C.muted, fontSize: 13, marginBottom: 16 }}>{t('Setelah merenungkan evaluasi Side A, jawablah kembali pertanyaan ini.')}</Text>
            <Button title={t('Jawab')} icon="send" onPress={submit} loading={busy} disabled={!answer.trim()} />
          </>
        )}
      </Card>
      <Button title={t('Baca lagi Evaluasi Side A')} variant="outline" icon="document-text-outline" small onPress={() => router.push('/evaluasi')} />
    </Screen>
  );
}
