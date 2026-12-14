import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { api } from '../../lib/api';
import { C, Field, Letter, s } from '../../components/ui';
import { fmtDate } from '../../lib/format';
import { t } from '../../lib/i18n';

export default function AdminKonseling() {
  const [q, setQ] = useState('');
  const [d, setD] = useState(null);
  const load = useCallback(async (kw) => { try { setD(await api.admin.answers(kw)); } catch {} }, []);
  useEffect(() => { const tm = setTimeout(() => load(q), 300); return () => clearTimeout(tm); }, [q, load]);
  return (
    <View style={s.screen}>
      <View style={{ padding: 16, paddingBottom: 0 }}>
        <Field icon="search" value={q} onChangeText={setQ} placeholder={t('Cari nama atau jawaban…')} />
        <Text style={{ color: C.muted, marginBottom: 8 }}>{d ? t('{n} jawaban', { n: d.total }) : t('Memuat…')}</Text>
      </View>
      <FlatList
        contentContainerStyle={{ padding: 16, paddingTop: 0 }}
        data={d?.rows || []}
        keyExtractor={(r) => String(r.id)}
        renderItem={({ item: r }) => (
          <View style={[s.card, { padding: 12, marginBottom: 8, flexDirection: 'row' }]}>
            <Letter seq={r.seq} letter={r.letter} size={28} />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={{ fontWeight: '700' }}>{r.firstname} {r.lastname}</Text>
              <Text style={{ color: C.muted, fontSize: 12 }}>{r.question_text} · {fmtDate(r.date_side_a)}</Text>
              <Text style={{ marginTop: 4 }}><Text style={{ fontWeight: '700' }}>A:</Text> {r.answer_side_a}</Text>
              <Text><Text style={{ fontWeight: '700' }}>B:</Text> {r.answer_side_b || '-'}{r.side_b_matched ? ' ✓' : ''}</Text>
            </View>
          </View>
        )}
      />
    </View>
  );
}
