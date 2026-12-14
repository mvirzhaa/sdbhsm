// Kolom jawaban + tombol mikrofon (jawab dengan suara)
import React, { useRef } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useVoice } from '../lib/voice';
import { t } from '../lib/i18n';
import { C } from './ui';

export default function AnswerInput({ value, onChangeText, onSubmit }) {
  const base = useRef('');
  const voice = useVoice((txt) => onChangeText((base.current ? base.current + ' ' : '') + txt));
  function toggle() {
    if (voice.listening) return voice.stop();
    base.current = (value || '').trim();
    voice.start();
  }
  return (
    <View style={{ marginBottom: 6 }}>
      <View style={st.row}>
        <View style={[st.wrap, voice.listening && { borderColor: C.danger }]}>
          <TextInput
            style={st.input}
            value={value}
            onChangeText={onChangeText}
            placeholder={t('Tulis jawaban Anda…')}
            placeholderTextColor="#98a2b3"
            maxLength={500}
            autoFocus
            returnKeyType="send"
            onSubmitEditing={onSubmit}
          />
        </View>
        {voice.available ? (
          <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel={t('Jawab dengan suara')}
            style={[st.mic, voice.listening && { backgroundColor: C.danger, borderColor: C.danger }]}>
            <Ionicons name={voice.listening ? 'stop' : 'mic'} size={24} color={voice.listening ? '#fff' : C.navy} />
          </Pressable>
        ) : null}
      </View>
      {voice.listening ? <Text style={[st.note, { color: C.danger }]}>{t('Mendengarkan… silakan bicara')}</Text> : null}
      {voice.error ? <Text style={[st.note, { color: C.danger }]}>{t(voice.error)}</Text> : null}
      <Text style={st.note}>{voice.available ? t('Ketik jawaban atau tekan ikon mikrofon untuk menjawab dengan suara.') : t('Ketik jawaban, atau gunakan tombol mikrofon pada keyboard HP untuk mendikte.')}</Text>
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flex: 1, backgroundColor: '#fff', borderWidth: 1, borderColor: '#d0d5dd', borderRadius: 12, paddingHorizontal: 12 },
  input: { fontSize: 17, paddingVertical: 13, color: C.ink },
  mic: { width: 52, height: 52, borderRadius: 26, borderWidth: 1.5, borderColor: C.navy, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  note: { color: C.muted, fontSize: 13, marginTop: 6 },
});
