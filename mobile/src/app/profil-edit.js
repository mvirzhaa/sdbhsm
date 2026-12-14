import React, { useState } from 'react';
import { router } from 'expo-router';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Alert, Button, Card, Choice, Field, Loading, Screen } from '../components/ui';

export default function ProfilEdit() {
  const { user } = useAuth();
  if (!user) return <Loading />;
  return <ProfilForm user={user} />;
}

function ProfilForm({ user }) {
  const { setUser } = useAuth();
  const [f, setF] = useState({
    firstname: user.firstname || '', lastname: user.lastname || '', username: user.username || '', email: user.email || '',
    contact: user.contact || '', gender: user.gender || '', father: user.father || '', mother: user.mother || '', address: user.address || '', password: '',
  });
  const [errs, setErrs] = useState({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setF({ ...f, [k]: v });

  async function save() {
    setBusy(true); setErr(''); setErrs({});
    try {
      const u = await api.updateProfile(f);
      setUser(u);
      router.back();
    } catch (e) { setErr(e.message); setErrs(e.details || {}); } finally { setBusy(false); }
  }
  return (
    <Screen>
      <Card>
        {err ? <Alert>{err}</Alert> : null}
        <Field label="Nama depan *" value={f.firstname} onChangeText={set('firstname')} error={errs.firstname} />
        <Field label="Nama belakang" value={f.lastname} onChangeText={set('lastname')} />
        <Field label="Username *" value={f.username} onChangeText={set('username')} autoCapitalize="none" error={errs.username} />
        <Field label="Email *" value={f.email} onChangeText={set('email')} autoCapitalize="none" keyboardType="email-address" error={errs.email} />
        <Field label="Kontak" value={f.contact} onChangeText={set('contact')} keyboardType="phone-pad" />
        <Choice label="Jenis kelamin" value={f.gender} onChange={set('gender')} options={[{ value: 'L', label: 'Laki-laki' }, { value: 'P', label: 'Perempuan' }]} />
        <Field label="Nama ayah" value={f.father} onChangeText={set('father')} />
        <Field label="Nama ibu" value={f.mother} onChangeText={set('mother')} />
        <Field label="Alamat" value={f.address} onChangeText={set('address')} multiline />
        <Field label="Password baru (kosongkan jika tidak diganti)" value={f.password} onChangeText={set('password')} secureTextEntry error={errs.password} />
        <Button title="Simpan" icon="save-outline" onPress={save} loading={busy} />
      </Card>
    </Screen>
  );
}
