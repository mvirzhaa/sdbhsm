import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { api } from '../../lib/api';
import { sendLocationOnce } from '../../lib/location';
import LangSwitch from '../../components/LangSwitch';
import { useAuth } from '../../lib/auth';
import { Button, C, Card, H2, P, Row, Screen } from '../../components/ui';
import { confirm, fmtDate } from '../../lib/format';
import { t } from '../../lib/i18n';

export default function Akun() {
  const { user, logout } = useAuth();
  const [loc, setLoc] = useState(null);
  useFocusEffect(useCallback(() => { api.locationConsent().then(setLoc).catch(() => {}); }, []));
  if (!user) return null;
  async function setConsent(v) {
    if (!v && !(await confirm('Cabut izin lokasi? Seluruh riwayat lokasi Anda akan dihapus.'))) return;
    await api.setLocationConsent(v);
    if (v) await sendLocationOnce();
    setLoc(await api.locationConsent());
  }
  const rows = [
    ['Jenis kelamin', t(user.gender === 'L' ? 'Laki-laki' : user.gender === 'P' ? 'Perempuan' : '-')],
    ['Email', user.email], ['Kontak', user.contact || '-'], ['Alamat', user.address || '-'],
    ['Nama ayah', user.father || '-'], ['Nama ibu', user.mother || '-'], ['Terdaftar', fmtDate(user.created_at)],
  ];
  async function out() { if (await confirm('Keluar dari aplikasi?')) { await logout(); router.replace('/login'); } }
  return (
    <Screen>
      <Card>
        <Row style={{ marginBottom: 16 }}>
          <View style={st.avatar}><Text style={st.avatarT}>{(user.firstname || '?').charAt(0).toUpperCase()}</Text></View>
          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={st.role}>{t(user.role === 'admin' ? 'ADMIN / KONSELOR' : 'KONSELI')}</Text>
            <Text style={st.name}>{user.firstname} {user.lastname}</Text>
            <Text style={{ color: C.muted }}>@{user.username}</Text>
          </View>
        </Row>
        {rows.map(([k, v]) => (
          <View key={k} style={st.row}><Text style={st.k}>{t(k)}</Text><Text style={st.v}>{v}</Text></View>
        ))}
      </Card>
      <Card>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={{ fontWeight: '700', color: C.navy, fontSize: 16 }}>{t('Bahasa / Language')}</Text>
          <LangSwitch />
        </Row>
      </Card>
      {user.role === 'konseli' && loc && (
        <Card>
          <H2>{t('Lokasi untuk peta sebaran')}</H2>
          {loc.consent === true ? (
            <>
              <P>{t('Lokasi perkiraan Anda (dibulatkan ± 1 km) dicatat paling sering setiap 6 jam saat Anda membuka SDBHSM.')}</P>
              {loc.last ? <Text style={{ color: C.muted, marginBottom: 10 }}>{t('Terakhir tercatat:')} {[loc.last.city, loc.last.region].filter(Boolean).join(', ') || '-'} · {fmtDate(loc.last.created_at)}</Text> : null}
              <Button title={t('Cabut izin & hapus riwayat lokasi')} icon="close-circle-outline" variant="danger" small onPress={() => setConsent(false)} />
            </>
          ) : (
            <>
              <P>{t('Lokasi Anda tidak dicatat.')}</P>
              <Button title={t('Izinkan lokasi')} icon="location-outline" variant="outline" small onPress={() => setConsent(true)} />
            </>
          )}
        </Card>
      )}
      <Button title={t('Ubah Profil')} icon="create-outline" onPress={() => router.push('/profil-edit')} style={{ marginBottom: 10 }} />
      {user.role === 'admin' && <Button title={t('Panel Admin')} icon="speedometer-outline" variant="gold" onPress={() => router.push('/admin')} style={{ marginBottom: 10 }} />}
      <Button title={t('Keluar')} icon="log-out-outline" variant="danger" onPress={out} />
    </Screen>
  );
}
const st = StyleSheet.create({
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: C.aku, alignItems: 'center', justifyContent: 'center' },
  avatarT: { color: '#fff', fontSize: 26, fontWeight: '800' },
  role: { color: C.gold, fontWeight: '700', fontSize: 11, letterSpacing: 1.4 },
  name: { fontSize: 20, fontWeight: '800', color: C.navy },
  row: { flexDirection: 'row', paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#e8f1ec' },
  k: { width: 120, color: C.muted },
  v: { flex: 1, color: C.ink, fontWeight: '500' },
});
