import React, { useCallback, useState } from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../lib/api';
import { Alert, Button, C, Card, H2, Letter, P, Row, Screen, SideTag } from '../../components/ui';
import { confirm, fmtDate } from '../../lib/format';
import { t } from '../../lib/i18n';

export default function Hasil() {
  const [d, setD] = useState(null);
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    try { setD(await api.result()); } catch {} finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function reset(mode) {
    const ok = await confirm(mode === 'semua' ? 'Mulai ulang seluruh permainan? Semua jawaban akan dihapus.' : 'Ulangi Side B? Jawaban Side B sebelumnya akan dihapus.');
    if (!ok) return;
    await api.reset(mode);
    router.push(mode === 'semua' ? '/side-a/1' : '/side-b/1');
  }

  if (d && !d.answers.length) {
    return (
      <Screen><Card style={{ alignItems: 'center' }}>
        <Ionicons name="file-tray-outline" size={48} color={C.muted} />
        <P style={{ textAlign: 'center', marginTop: 8 }}>{t('Anda belum mengikuti permainan kartu SDBHSM.')}</P>
        <Button title={t('Mulai sekarang')} icon="play-circle-outline" onPress={() => router.push('/side-a/1')} />
      </Card></Screen>
    );
  }

  return (
    <Screen refreshing={loading} onRefresh={load}>
      {d && (
        <>
          {d.answers.map((a) => (
            <Card key={a.seq} style={{ padding: 14 }}>
              <Row style={{ marginBottom: 10 }}><Letter seq={a.seq} letter={a.letter} size={30} /><Text style={st.q}>{a.question_text}</Text></Row>
              <Row style={{ alignItems: 'flex-start' }}>
                <View style={{ flex: 1, paddingRight: 8 }}><SideTag side="A" /><Text style={st.ans}>{a.side_a}</Text><Text style={st.date}>{fmtDate(a.date_a)}</Text></View>
                <View style={{ flex: 1 }}><SideTag side="B" />
                  {a.side_b ? <><Text style={st.ans}>{a.side_b} {a.matched ? <Ionicons name="checkmark-circle-outline" size={16} color={C.success} /> : null}</Text><Text style={st.date}>{fmtDate(a.date_b)}</Text></> : <Text style={[st.date, { marginTop: 6 }]}>{t('Belum dijawab')}</Text>}
                </View>
              </Row>
            </Card>
          ))}
          {!d.progress.sideAComplete && <Button title={t('Lanjutkan Side A')} onPress={() => router.push(`/side-a/${d.progress.nextASeq}`)} style={{ marginBottom: 14 }} />}
          {d.progress.sideAComplete && !d.progress.sideBComplete && (
            <>
              <Alert type="info">{t('Side B belum selesai.')}</Alert>
              <Button title={d.progress.sideBDone ? 'Lanjutkan Side B' : 'Baca Evaluasi & Mulai Side B'} onPress={() => router.push(d.progress.sideBDone ? `/side-b/${d.progress.nextBSeq}` : '/evaluasi')} style={{ marginBottom: 14 }} />
            </>
          )}
          {d.progress.sideBComplete && (
            <>
              <Card>{d.compare.map((c, i) => <P key={i} style={i === 0 ? { fontWeight: '700' } : null}>{c}</P>)}</Card>
              <Card style={{ backgroundColor: '#fbf7ec', borderColor: '#eadfbf' }}>
                <Text style={st.muh}>MUHASABAH</Text>
                {d.muhasabah.map((m, i) => <P key={i}>{m}</P>)}
                <Text style={{ textAlign: 'center', fontWeight: '700', marginTop: 6 }}>{d.author}</Text>
              </Card>
              <Button title={t('Tulis Testimoni')} icon="chatbubble-ellipses-outline" onPress={() => router.push('/testimoni')} style={{ marginBottom: 10 }} />
              <Button title={t('Ulangi Side B')} icon="refresh" variant="outline" onPress={() => reset('b')} style={{ marginBottom: 10 }} />
              <Button title={t('Main dari Awal')} icon="trash-outline" variant="danger" onPress={() => reset('semua')} />
            </>
          )}
          {d.progress.sideAComplete && <Button title={t('Lihat Evaluasi Side A')} icon="document-text-outline" variant="outline" onPress={() => router.push('/evaluasi')} style={{ marginTop: 10 }} />}
        </>
      )}
    </Screen>
  );
}
const st = StyleSheet.create({
  q: { marginLeft: 10, fontWeight: '600', color: C.navy, flex: 1 },
  ans: { fontWeight: '700', fontSize: 15, marginTop: 6, color: C.ink },
  date: { color: C.muted, fontSize: 12, marginTop: 2 },
  muh: { color: C.gold, fontWeight: '800', letterSpacing: 3, textAlign: 'center', fontSize: 20, marginBottom: 10 },
});
