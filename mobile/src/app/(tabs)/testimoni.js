import React, { useCallback, useState } from 'react';
import { Text } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../lib/api';
import { Alert, Button, C, Card, Eyebrow, Field, H2, P, Screen } from '../../components/ui';
import { fmtDate } from '../../lib/format';
import { t } from '../../lib/i18n';

export default function Testimoni() {
  const [testi, setTesti] = useState(null);
  const [text, setText] = useState('');
  const [edit, setEdit] = useState(false);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  useFocusEffect(useCallback(() => {
    api.testimonial().then((r) => { setTesti(r); setText(r ? r.testimoni : ''); setEdit(!r); }).catch(() => {});
  }, []));

  async function save() {
    setBusy(true); setMsg(null);
    try {
      const r = await api.saveTestimonial(text);
      setTesti(r); setEdit(false); setMsg({ type: 'success', text: 'Terima kasih, testimoni Anda tersimpan.' });
    } catch (e) { setMsg({ type: 'danger', text: e.message }); } finally { setBusy(false); }
  }

  return (
    <Screen>
      <Card>
        <Eyebrow>{t('Testimoni')}</Eyebrow>
        <H2>{t('Kesan Anda tentang SDBHSM')}</H2>
        <P muted>{t('Bagikan pengalaman Anda setelah mengikuti permainan kartu. Satu testimoni per konseli, dapat diperbarui kapan saja.')}</P>
        {msg ? <Alert type={msg.type}>{msg.text}</Alert> : null}
        {!edit && testi ? (
          <>
            <Card style={{ backgroundColor: '#effaf3', borderColor: '#cfead9' }}>
              <Ionicons name="chatbox-ellipses-outline" size={22} color={C.success} />
              <Text style={{ fontSize: 16, lineHeight: 24, marginTop: 6 }}>{testi.testimoni}</Text>
              <Text style={{ color: C.muted, fontSize: 12, marginTop: 8 }}>{t('Diperbarui')} {fmtDate(testi.updated_at)}</Text>
            </Card>
            <Button title={t('Ubah Testimoni')} icon="create-outline" onPress={() => setEdit(true)} />
          </>
        ) : (
          <>
            <Field label={t('Testimoni')} value={text} onChangeText={setText} multiline placeholder={t('Silakan isi testimoni Anda di sini')} maxLength={2000} />
            <Button title={t(testi ? 'Perbarui' : 'Simpan')} icon="save-outline" onPress={save} loading={busy} disabled={!text.trim()} />
          </>
        )}
      </Card>
    </Screen>
  );
}
