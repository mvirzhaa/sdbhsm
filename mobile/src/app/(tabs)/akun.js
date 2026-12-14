import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '../../lib/auth';
import { Button, C, Card, Row, Screen } from '../../components/ui';
import { confirm, fmtDate } from '../../lib/format';

export default function Akun() {
  const { user, logout } = useAuth();
  if (!user) return null;
  const rows = [
    ['Jenis kelamin', user.gender === 'L' ? 'Laki-laki' : user.gender === 'P' ? 'Perempuan' : '-'],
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
            <Text style={st.role}>{user.role === 'admin' ? 'ADMIN / KONSELOR' : 'KONSELI'}</Text>
            <Text style={st.name}>{user.firstname} {user.lastname}</Text>
            <Text style={{ color: C.muted }}>@{user.username}</Text>
          </View>
        </Row>
        {rows.map(([k, v]) => (
          <View key={k} style={st.row}><Text style={st.k}>{k}</Text><Text style={st.v}>{v}</Text></View>
        ))}
      </Card>
      <Button title="Ubah Profil" icon="create-outline" onPress={() => router.push('/profil-edit')} style={{ marginBottom: 10 }} />
      {user.role === 'admin' && <Button title="Panel Admin" icon="speedometer-outline" variant="gold" onPress={() => router.push('/admin')} style={{ marginBottom: 10 }} />}
      <Button title="Keluar" icon="log-out-outline" variant="danger" onPress={out} />
    </Screen>
  );
}
const st = StyleSheet.create({
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: C.aku, alignItems: 'center', justifyContent: 'center' },
  avatarT: { color: '#fff', fontSize: 26, fontWeight: '800' },
  role: { color: C.gold, fontWeight: '700', fontSize: 11, letterSpacing: 1.4 },
  name: { fontSize: 20, fontWeight: '800', color: C.navy },
  row: { flexDirection: 'row', paddingVertical: 10, borderTopWidth: 1, borderTopColor: '#f0ede5' },
  k: { width: 120, color: C.muted },
  v: { flex: 1, color: C.ink, fontWeight: '500' },
});
