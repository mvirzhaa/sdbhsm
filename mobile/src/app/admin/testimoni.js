import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../lib/api';
import { t } from '../../lib/i18n';
import { C, s } from '../../components/ui';
import { confirm, fmtDate, notify } from '../../lib/format';

export default function AdminTestimoni() {
  const [d, setD] = useState(null);
  const load = useCallback(async () => { try { setD(await api.admin.testimonials()); } catch {} }, []);
  useEffect(() => { load(); }, [load]);
  async function del(r) {
    if (!(await confirm(`Hapus testimoni dari ${r.firstname}?`))) return;
    try { await api.admin.deleteTestimonial(r.member_id); load(); } catch (e) { notify(e.message); }
  }
  return (
    <FlatList
      style={s.screen}
      contentContainerStyle={{ padding: 16 }}
      data={d?.rows || []}
      keyExtractor={(r) => String(r.id)}
      ListHeaderComponent={<Text style={{ color: C.muted, marginBottom: 8 }}>{d ? t('{n} testimoni', { n: d.total }) : t('Memuat…')}</Text>}
      renderItem={({ item: r }) => (
        <View style={[s.card, { padding: 14, marginBottom: 10 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={{ fontWeight: '700', flex: 1 }}>{r.firstname} {r.lastname}</Text>
            <Pressable onPress={() => del(r)} hitSlop={10}><Ionicons name="trash-outline" size={18} color={C.danger} /></Pressable>
          </View>
          <Text style={{ marginTop: 6, lineHeight: 21 }}>{r.testimoni}</Text>
          <Text style={{ color: C.muted, fontSize: 12, marginTop: 6 }}>{fmtDate(r.updated_at)}</Text>
        </View>
      )}
    />
  );
}
