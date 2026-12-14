import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { Link, Redirect, router } from 'expo-router';
import { useAuth } from '../lib/auth';
import { Alert, Button, C, Card, Field, LETTERS, Letter, Screen } from '../components/ui';
import LangSwitch from '../components/LangSwitch';
import { t } from '../lib/i18n';

export default function Login() {
  const { user, ready, login } = useAuth();
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [show, setShow] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (ready && user) return <Redirect href="/" />;

  async function submit() {
    setErr('');
    if (!id || !pw) return setErr(t('Username/email dan password wajib diisi'));
    setBusy(true);
    try {
      await login(id.trim(), pw);
      router.replace('/');
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen edges={['top', 'bottom']} style={{ paddingTop: 0 }}>
      <View style={st.hero}>
        <View style={{ alignSelf: 'stretch', paddingHorizontal: 16, marginTop: -16, marginBottom: 6 }}><LangSwitch light /></View>
        <Image source={require('../../assets/logo.png')} style={st.logo} resizeMode="contain" />
        <Text style={st.eb}>{t('BIMBINGAN DAN KONSELING ISLAMI')}</Text>
        <Text style={st.title}>SDBHSM</Text>
        <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
          {LETTERS.map((l, i) => <Letter key={i} seq={i + 1} size={26} />)}
        </View>
      </View>
      <Card style={{ marginTop: -28 }}>
        <Text style={st.h}>{t('Silakan Masuk')}</Text>
        <Text style={st.sub}>{t('Masuk untuk memulai permainan kartu SDBHSM.')}</Text>
        {err ? <Alert>{err}</Alert> : null}
        <Field label={t('Username atau Email')} icon="person-outline" value={id} onChangeText={setId} autoCapitalize="none" autoCorrect={false} placeholder={t('mis. aisyah')} />
        <Field label={t('Password')} icon="lock-closed-outline" value={pw} onChangeText={setPw} secureTextEntry={!show} placeholder="••••••" onSubmitEditing={submit} />
        <Text onPress={() => setShow(!show)} style={st.toggle}>{t(show ? 'Sembunyikan password' : 'Tampilkan password')}</Text>
        <Button title={t('Masuk')} icon="log-in-outline" onPress={submit} loading={busy} />
      </Card>
      <Card style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: C.muted, flex: 1, marginRight: 10 }}>{t('Belum memiliki akun?')}</Text>
        <Link href="/register" asChild><Button title={t('Daftar')} variant="outline" small /></Link>
      </Card>
      <Text style={st.foot}>{t('SDBHSM © 2018–')}{new Date().getFullYear()}</Text>
    </Screen>
  );
}

const st = StyleSheet.create({
  hero: { backgroundColor: C.navy, marginHorizontal: -16, paddingTop: 36, paddingBottom: 52, alignItems: 'center' },
  logo: { width: 120, height: 120, backgroundColor: '#fff', borderRadius: 24 },
  eb: { color: C.gold, fontWeight: '700', letterSpacing: 1.6, fontSize: 11, marginTop: 16 },
  title: { color: '#fff', fontSize: 34, fontWeight: '800', letterSpacing: 5 },
  h: { fontSize: 22, fontWeight: '800', color: C.navy },
  sub: { color: C.muted, marginBottom: 16, marginTop: 2 },
  toggle: { color: C.navy2, marginTop: -6, marginBottom: 16, fontSize: 13, alignSelf: 'flex-end' },
  foot: { textAlign: 'center', color: C.muted, fontSize: 12, marginTop: 8 },
});
