import React, { useCallback, useState } from 'react';
import { Text } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../lib/api';
import { Alert, Button, C, Card, Eyebrow, Field, H2, P, Screen } from '../../components/ui';
import { fmtDate } from '../../lib/format';

export default function Testimoni() {
  const [t, setT] = useState(null);
  const [text, setText] = useState('');
  const [edit, setEdit] = useState(false);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  useFocusEffect(useCallback(() => {
    api.testimonial().then((r) => { setT(r); setText(r ? r.testimoni : ''); setEdit(!r); }).catch(() => {});
  }, []));

  async function save() {
    setBusy(true); setMsg(null);
    try {
      const r = await api.saveTestimonial(text);
      setT(r); setEdit(false); setMsg({ type: 'success', text: 'Terima kasih, testimoni Anda tersimpan.' });
    } catch (e) { setMsg({ type: 'danger', text: e.message }); } finally { setBusy(false); }
  }

  return (
    <Screen>
      <Card>
        <Eyebrow>Testimoni</Eyebrow>
        <H2>Kesan Anda tentang SDBHSM</H2>
        <P muted>Bagikan pengalaman Anda setelah mengikuti permainan kartu. Satu testimoni per konseli, dapat diperbarui kapan saja.</P>
        {msg ? <Alert type={msg.type}>{msg.text}</Alert> : null}
        {!edit && t ? (
          <>
            <Card style={{ backgroundColor: '#effaf3', borderColor: '#cfead9' }}>
              <Ionicons name="chatbox-ellipses-outline" size={22} color={C.success} />
              <Text style={{ fontSize: 16, lineHeight: 24, marginTop: 6 }}>{t.testimoni}</Text>
              <Text style={{ color: C.muted, fontSize: 12, marginTop: 8 }}>Diperbarui {fmtDate(t.updated_at)}</Text>
            </Card>
            <Button title="Ubah Testimoni" icon="create-outline" onPress={() => setEdit(true)} />
          </>
        ) : (
          <>
            <Field label="Testimoni" value={text} onChangeText={setText} multiline placeholder="Silakan isi testimoni Anda di sini" maxLength={2000} />
            <Button title={t ? 'Perbarui' : 'Simpan'} icon="save-outline" onPress={save} loading={busy} disabled={!text.trim()} />
          </>
        )}
      </Card>
    </Screen>
  );
}
