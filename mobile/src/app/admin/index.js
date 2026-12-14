import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Redirect, router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { C, Card, H2, Letter, Loading, Row, Screen } from '../../components/ui';
import { t } from '../../lib/i18n';

export default function AdminHome() {
  const { user, ready } = useAuth();
  const [s, setS] = useState(null);
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => { setLoading(true); try { setS(await api.admin.stats()); } catch {} finally { setLoading(false); } }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  if (!ready) return <Loading />;
  if (!user || user.role !== 'admin') return <Redirect href="/" />;
  if (!s) return <Loading />;
  const stats = [
    ['people-outline', '#d7f3e6', '#047857', s.konseli, 'Konseli terdaftar'],
    ['journal-outline', '#fdecdf', '#a24a12', s.peserta, 'Ikut konseling'],
    ['flag-outline', '#d9f0f2', '#0f766e', s.selesai_b, 'Selesai A & B'],
    ['chatbubbles-outline', '#fbf3dc', '#8a5a00', s.testimoni, 'Testimoni'],
  ];
  const menu = [
    ['people', 'Data Konseli', '/admin/konseli'], ['journal', 'Data Konseling', '/admin/konseling'],
    ['chatbubble-ellipses', 'Testimoni', '/admin/testimoni'], ['checkbox', 'Jawaban Alternatif', '/admin/alternatif'], ['location', 'Sebaran Lokasi', '/admin/sebaran'],
  ];
  const max = Math.max(1, ...s.perQuestion.map((q) => q.side_a));
  return (
    <Screen refreshing={loading} onRefresh={load}>
      <View style={st.grid}>
        {stats.map((x) => (
          <View key={x[4]} style={st.stat}>
            <View style={[st.ico, { backgroundColor: x[1] }]}><Ionicons name={x[0]} size={20} color={x[2]} /></View>
            <Text style={st.num}>{x[3]}</Text><Text style={st.lbl}>{t(x[4])}</Text>
          </View>
        ))}
      </View>
      <Card>
        <H2>{t('Jawaban per pertanyaan')}</H2>
        {s.perQuestion.map((q) => (
          <Row key={q.seq} style={{ marginBottom: 10 }}>
            <Letter seq={q.seq} letter={q.letter} size={26} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <View style={[st.bar, { width: `${(q.side_a / max) * 100}%`, backgroundColor: '#ed7d31' }]} />
              <View style={[st.bar, { width: `${(q.side_b / max) * 100}%`, backgroundColor: '#10b981' }]} />
              <View style={[st.bar, { width: `${(q.sadar / max) * 100}%`, backgroundColor: '#70ad47' }]} />
            </View>
            <Text style={{ width: 70, textAlign: 'right', fontSize: 12, color: C.muted }}>{q.side_a}/{q.side_b}/{q.sadar}</Text>
          </Row>
        ))}
        <Text style={{ fontSize: 12, color: C.muted }}>{t('■ Side A  ■ Side B  ■ Jawaban "sadar"')}</Text>
      </Card>
      {menu.map((m) => (
        <Pressable key={m[2]} onPress={() => router.push(m[2])} style={st.menu}>
          <Ionicons name={m[0]} size={22} color={C.navy} /><Text style={st.menuT}>{t(m[1])}</Text><Ionicons name="chevron-forward" size={20} color={C.muted} />
        </Pressable>
      ))}
    </Screen>
  );
}
const st = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  stat: { width: '48%', flexGrow: 1, backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14 },
  ico: { width: 38, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  num: { fontSize: 26, fontWeight: '800', color: C.navy },
  lbl: { color: C.muted, fontSize: 13 },
  bar: { height: 6, borderRadius: 3, marginVertical: 1.5, minWidth: 2 },
  menu: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 16, marginBottom: 10 },
  menuT: { flex: 1, marginLeft: 12, fontSize: 16, fontWeight: '600', color: C.ink },
});
