import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View, RefreshControl, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { t } from '../lib/i18n';

export const C = {
  navy: '#1f3a68', navy2: '#2c4f8a', aku: '#4472c4', paper: '#f6f4ee', ink: '#1d2433', muted: '#667085',
  line: '#e4e0d6', gold: '#c9962b', white: '#fff', danger: '#c0392b', success: '#1f7a44',
  letters: { 1: '#ED7D31', 2: '#8C8C8C', 3: '#E0A800', 4: '#5B9BD5', 5: '#70AD47', 6: '#D9622B' },
};
export const LETTERS = ['S', 'D', 'B', 'H', 'S', 'M'];

export function Screen({ children, scroll = true, refreshing, onRefresh, edges = ['bottom'], style }) {
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[s.screenPad, style]}
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} /> : undefined}
    >{children}</ScrollView>
  ) : <View style={[s.screenPad, { flex: 1 }, style]}>{children}</View>;
  return (
    <SafeAreaView style={s.screen} edges={edges}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>{body}</KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function Card({ children, style }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Eyebrow({ children, style }) {
  return <Text style={[s.eyebrow, style]}>{children}</Text>;
}

export function H1({ children, style }) { return <Text style={[s.h1, style]}>{children}</Text>; }
export function H2({ children, style }) { return <Text style={[s.h2, style]}>{children}</Text>; }
export function P({ children, style, muted }) { return <Text style={[s.p, muted && { color: C.muted }, style]}>{children}</Text>; }

export function Button({ title, onPress, variant = 'primary', icon, loading, disabled, style, small }) {
  const v = {
    primary: { bg: C.navy, fg: C.white, bd: C.navy },
    gold: { bg: '#ffc107', fg: '#1d2433', bd: '#ffc107' },
    outline: { bg: 'transparent', fg: C.navy, bd: C.navy },
    danger: { bg: 'transparent', fg: C.danger, bd: C.danger },
    success: { bg: C.success, fg: C.white, bd: C.success },
  }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [s.btn, small && s.btnSmall, { backgroundColor: v.bg, borderColor: v.bd, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }, style]}
    >
      {loading ? <ActivityIndicator color={v.fg} /> : (
        <View style={s.btnRow}>
          {icon ? <Ionicons name={icon} size={small ? 16 : 18} color={v.fg} style={{ marginRight: 8 }} /> : null}
          <Text style={[s.btnText, small && { fontSize: 14 }, { color: v.fg }]}>{typeof title === 'string' ? t(title) : title}</Text>
        </View>
      )}
    </Pressable>
  );
}

export function Field({ label, error, icon, style, ...props }) {
  return (
    <View style={[{ marginBottom: 14 }, style]}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <View style={[s.inputWrap, error && { borderColor: C.danger }]}>
        {icon ? <Ionicons name={icon} size={18} color={C.muted} style={{ marginRight: 8 }} /> : null}
        <TextInput placeholderTextColor="#98a2b3" style={[s.input, props.multiline && { minHeight: 110, textAlignVertical: 'top' }]} {...props} />
      </View>
      {error ? <Text style={s.err}>{error}</Text> : null}
    </View>
  );
}

export function Choice({ label, options, value, onChange }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {options.map((o) => (
          <Pressable key={o.value} onPress={() => onChange(o.value)} style={[s.chip, value === o.value && s.chipOn]}>
            <Ionicons name={value === o.value ? 'radio-button-on' : 'radio-button-off'} size={16} color={value === o.value ? C.white : C.muted} />
            <Text style={[s.chipText, value === o.value && { color: C.white }]}>{o.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function Letter({ seq, letter, size = 36 }) {
  return (
    <View style={[s.letter, { width: size, height: size, borderRadius: size / 2, backgroundColor: C.letters[seq] || C.aku }]}>
      <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.45 }}>{letter || LETTERS[seq - 1]}</Text>
    </View>
  );
}

export function Steps({ current, done }) {
  return (
    <View style={s.steps}>
      {LETTERS.map((l, i) => {
        const n = i + 1;
        const isDone = n <= done;
        return (
          <View key={n} style={[s.step, isDone && { backgroundColor: C.letters[n], borderColor: C.letters[n] }, n === current && !isDone && { borderColor: C.navy }]}>
            <Text style={{ fontWeight: '700', fontSize: 13, color: isDone ? '#fff' : n === current ? C.navy : C.muted }}>{l}</Text>
          </View>
        );
      })}
    </View>
  );
}

export function SideTag({ side, text }) {
  const a = side === 'A';
  return <View style={[s.tag, { backgroundColor: a ? '#fdecdf' : '#e3ecf8' }]}><Text style={[s.tagText, { color: a ? '#a24a12' : '#1f4f8f' }]}>{text || `SIDE ${side}`}</Text></View>;
}

export function Alert({ type = 'danger', children }) {
  const m = { danger: ['#fdecea', '#a3241b', 'alert-circle'], success: ['#e5f6ec', C.success, 'checkmark-circle'], info: ['#e8f0fb', '#1f4f8f', 'information-circle'] }[type];
  return (
    <View style={[s.alert, { backgroundColor: m[0] }]}>
      <Ionicons name={m[2]} size={18} color={m[1]} style={{ marginRight: 8 }} />
      <Text style={{ color: m[1], flex: 1 }}>{typeof children === 'string' ? t(children) : children}</Text>
    </View>
  );
}

export function Loading() {
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, backgroundColor: C.paper }}><ActivityIndicator size="large" color={C.navy} /></View>;
}

export function Progress({ value }) {
  return <View style={s.track}><View style={[s.bar, { width: `${Math.round(value * 100)}%` }]} /></View>;
}

export function Row({ children, style }) { return <View style={[{ flexDirection: 'row', alignItems: 'center' }, style]}>{children}</View>; }

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.paper },
  screenPad: { padding: 16, paddingBottom: 32 },
  card: { backgroundColor: C.white, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 18, marginBottom: 14 },
  eyebrow: { color: C.gold, fontWeight: '700', letterSpacing: 1.6, fontSize: 11, textTransform: 'uppercase', marginBottom: 4 },
  h1: { fontSize: 24, fontWeight: '800', color: C.navy, marginBottom: 6 },
  h2: { fontSize: 18, fontWeight: '700', color: C.navy, marginBottom: 8 },
  p: { fontSize: 15, lineHeight: 23, color: C.ink, marginBottom: 10 },
  btn: { borderRadius: 12, paddingVertical: 14, paddingHorizontal: 18, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  btnSmall: { paddingVertical: 9, paddingHorizontal: 12 },
  btnRow: { flexDirection: 'row', alignItems: 'center' },
  btnText: { fontSize: 16, fontWeight: '700' },
  label: { fontSize: 14, fontWeight: '600', color: C.ink, marginBottom: 6 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.white, borderWidth: 1, borderColor: '#d0d5dd', borderRadius: 12, paddingHorizontal: 12 },
  input: { flex: 1, fontSize: 16, paddingVertical: 12, color: C.ink },
  err: { color: C.danger, fontSize: 13, marginTop: 4 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: '#d0d5dd', borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: C.white },
  chipOn: { backgroundColor: C.navy, borderColor: C.navy },
  chipText: { color: C.ink, fontWeight: '500' },
  letter: { alignItems: 'center', justifyContent: 'center' },
  steps: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 16 },
  step: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center', backgroundColor: C.white },
  tag: { alignSelf: 'flex-start', borderRadius: 999, paddingVertical: 4, paddingHorizontal: 10 },
  tagText: { fontSize: 11, fontWeight: '700', letterSpacing: 1.2 },
  alert: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, padding: 12, marginBottom: 14 },
  track: { height: 10, borderRadius: 99, backgroundColor: '#ece8de', overflow: 'hidden' },
  bar: { height: 10, backgroundColor: C.gold, borderRadius: 99 },
});
