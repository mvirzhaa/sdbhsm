import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { api } from '../../lib/api';
import { Alert, Button, C, Card, Letter, Loading, Row, Screen, SideTag, Steps } from '../../components/ui';
import AnswerInput from '../../components/AnswerInput';
import { t } from '../../lib/i18n';

export default function SideA() {
  const seq = Number(useLocalSearchParams().seq);
  const [q, setQ] = useState(null);
  const [done, setDone] = useState(0);
  const [answer, setAnswer] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setQ(null); setErr('');
    Promise.all([api.getSideA(seq), api.progress()]).then(([d, p]) => {
      setQ(d); setAnswer(d.answer || ''); setDone(p.sideADone);
      if (p.nextASeq && seq > p.nextASeq) router.replace(`/side-a/${p.nextASeq}`);
    }).catch((e) => setErr(e.message));
  }, [seq]);

  async function submit() {
    setBusy(true); setErr('');
    try {
      const r = await api.answerSideA(seq, answer);
      if (r.nextSeq) router.replace(`/side-a/${r.nextSeq}`);
      else router.replace('/evaluasi');
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  }

  if (!q) return err ? <Screen><Alert>{err}</Alert></Screen> : <Loading />;
  return (
    <Screen>
      <Stack.Screen options={{ title: t(`Side A · ${seq}/6`) }} />
      <Steps current={seq} done={done} />
      <Card>
        <SideTag side="A" text={t(`SIDE A · PERTANYAAN ${seq} DARI 6`)} />
        <Row style={{ marginVertical: 18 }}>
          <Letter seq={seq} letter={q.letter} size={60} />
          <Text style={{ fontSize: 22, fontWeight: '800', color: C.navy, marginLeft: 14, flex: 1 }}>{q.title}</Text>
        </Row>
        {err ? <Alert>{err}</Alert> : null}
        <AnswerInput value={answer} onChangeText={setAnswer} onSubmit={submit} />
        <Text style={{ color: C.muted, fontSize: 13, marginBottom: 16 }}>{t('Jawablah dengan spontan, sesuai yang terlintas di pikiran Anda saat ini.')}</Text>
        <Button title={seq < 6 ? 'Jawab & Lanjut' : 'Jawab & Lihat Evaluasi'} icon="arrow-forward" onPress={submit} loading={busy} disabled={!answer.trim()} />
      </Card>
      {seq > 1 && <Button title={t('Pertanyaan sebelumnya')} variant="outline" icon="arrow-back" small onPress={() => router.replace(`/side-a/${seq - 1}`)} />}
    </Screen>
  );
}
