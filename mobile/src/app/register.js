import React, { useState } from 'react';
import { router } from 'expo-router';
import { Alert, Button, Card, Choice, Field, H1, P, Screen } from '../components/ui';
import { useAuth } from '../lib/auth';
import { t } from '../lib/i18n';

export default function Register() {
  const { register } = useAuth();
  const [f, setF] = useState({ firstname: '', lastname: '', username: '', contact: '', email: '', password: '', gender: '' });
  const [errs, setErrs] = useState({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF({ ...f, [k]: v });

  async function submit() {
    setBusy(true); setErr(''); setErrs({});
    try {
      await register(f);
      router.replace('/');
    } catch (e) {
      setErr(e.message); setErrs(e.details || {});
    } finally { setBusy(false); }
  }

  return (
    <Screen>
      <Card>
        <H1>{t('Buat Akun Konseli')}</H1>
        <P muted>{t('Silakan isi lengkap formulir berikut. Tanda * wajib diisi.')}</P>
        {err ? <Alert>{err}</Alert> : null}
        <Field label={t('Nama depan *')} value={f.firstname} onChangeText={set('firstname')} error={errs.firstname} />
        <Field label={t('Nama belakang *')} value={f.lastname} onChangeText={set('lastname')} error={errs.lastname} />
        <Field label={t('Username *')} value={f.username} onChangeText={set('username')} autoCapitalize="none" error={errs.username} />
        <Field label={t('Kontak (HP/WA)')} value={f.contact} onChangeText={set('contact')} keyboardType="phone-pad" />
        <Field label={t('Email *')} value={f.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" error={errs.email} />
        <Field label={t('Password * (min. 6 karakter)')} value={f.password} onChangeText={set('password')} secureTextEntry error={errs.password} />
        <Choice label={t('Jenis kelamin')} value={f.gender} onChange={set('gender')} options={[{ value: 'L', label: t('Laki-laki') }, { value: 'P', label: t('Perempuan') }]} />
        <Button title={t('Daftar')} icon="person-add-outline" onPress={submit} loading={busy} style={{ marginTop: 6 }} />
      </Card>
    </Screen>
  );
}
