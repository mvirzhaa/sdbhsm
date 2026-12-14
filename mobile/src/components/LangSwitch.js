import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useLang } from '../lib/i18n';
import { C } from './ui';

/** Tombol pilih bahasa ID / EN */
export default function LangSwitch({ light }) {
  const { lang, setLang } = useLang();
  const fg = light ? '#fff' : C.navy;
  return (
    <View style={{ flexDirection: 'row', borderWidth: 1.5, borderColor: fg, borderRadius: 8, overflow: 'hidden', alignSelf: 'flex-end' }} accessibilityRole="radiogroup">
      {['id', 'en'].map((l) => (
        <Pressable key={l} onPress={() => setLang(l)} accessibilityRole="radio" accessibilityState={{ selected: lang === l }}
          style={{ paddingVertical: 5, paddingHorizontal: 12, backgroundColor: lang === l ? fg : 'transparent' }}>
          <Text style={{ fontWeight: '800', fontSize: 12, color: lang === l ? (light ? C.navy : '#fff') : fg }}>{l.toUpperCase()}</Text>
        </Pressable>
      ))}
    </View>
  );
}
