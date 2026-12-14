import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { api } from '../../lib/api';
import { Button, C, Card, H2, Letter, Loading, Row, Screen } from '../../components/ui';
import { confirm, fmtDate, notify } from '../../lib/format';
import { t } from '../../lib/i18n';

export default function KonseliDetail() {
  const { id } = useLocalSearchParams();
  const [d, setD] = useState(null);
  useEffect(() => { api.admin.user(id).then(setD).catch((e) => notify(e.message)); }, [id]);
  if (!d) return <Loading />;
  const u = d.user;
  async function del() {
    if (!(await confirm(`Hapus ${u.firstname}? Semua jawaban & testimoninya ikut terhapus.`))) return;
    try { await api.admin.deleteUser(u.member_id); router.back(); } catch (e) { notify(e.message); }
  }
  const rows = [['Username', '@' + u.username], ['Email', u.email], ['Kontak', u.contact || '-'], ['Jenis kelamin', t(u.gender === 'L' ? 'Laki-laki' : u.gender === 'P' ? 'Perempuan' : '-')], ['Alamat', u.address || '-'], ['Terdaftar', fmtDate(u.created_at)]];
  return (
    <Screen>
      <Card>
        <H2>{u.firstname} {u.lastname}</H2>
        {rows.map(([k, v]) => <Row key={k} style={{ paddingVertical: 6 }}><Text style={{ width: 110, color: C.muted }}>{t(k)}</Text><Text style={{ flex: 1 }}>{v}</Text></Row>)}
      </Card>
      <Card>
        <H2>{t('Jawaban Konseling')}</H2>
        {!d.answers.length && <Text style={{ color: C.muted }}>{t('Belum mengikuti konseling.')}</Text>}
        {d.answers.map((a) => (
          <Row key={a.id} style={{ alignItems: 'flex-start', paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#f0ede5' }}>
            <Letter seq={a.seq} letter={a.letter} size={26} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={{ color: C.muted, fontSize: 12 }}>{a.question_text}</Text>
              <Text><Text style={{ fontWeight: '700' }}>A:</Text> {a.answer_side_a}</Text>
              <Text><Text style={{ fontWeight: '700' }}>B:</Text> {a.answer_side_b || '-'}{a.side_b_matched ? ' ✓' : ''}</Text>
            </View>
          </Row>
        ))}
      </Card>
      <Card><H2>{t('Testimoni')}</H2><Text>{d.testimonial ? d.testimonial.testimoni : 'Belum menulis testimoni.'}</Text></Card>
      <Button title={t('Hapus Konseli')} icon="trash-outline" variant="danger" onPress={del} />
    </Screen>
  );
}
