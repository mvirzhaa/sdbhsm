import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../lib/api';
import { C, Field, s } from '../../components/ui';
import { t } from '../../lib/i18n';

export default function AdminKonseli() {
  const [q, setQ] = useState('');
  const [d, setD] = useState(null);
  const load = useCallback(async (kw) => { try { setD(await api.admin.users(kw)); } catch {} }, []);
  useEffect(() => { const tm = setTimeout(() => load(q), 300); return () => clearTimeout(tm); }, [q, load]);
  return (
    <View style={s.screen}>
      <View style={{ padding: 16, paddingBottom: 0 }}>
        <Field icon="search" value={q} onChangeText={setQ} placeholder={t('Cari nama, email, kontak…')} autoCapitalize="none" />
        <Text style={{ color: C.muted, marginBottom: 8 }}>{d ? t('{n} data', { n: d.total }) : t('Memuat…')}</Text>
      </View>
      <FlatList
        contentContainerStyle={{ padding: 16, paddingTop: 0 }}
        data={d?.rows || []}
        keyExtractor={(r) => String(r.member_id)}
        renderItem={({ item: r }) => (
          <Pressable onPress={() => router.push({ pathname: '/admin/konseli-detail', params: { id: r.member_id } })} style={[s.card, { flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 10 }]}>
            <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: r.role === 'admin' ? C.gold : C.aku, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#fff', fontWeight: '800' }}>{r.firstname.charAt(0).toUpperCase()}</Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={{ fontWeight: '700', color: C.ink }}>{r.firstname} {r.lastname}{r.role === 'admin' ? '  · Admin' : ''}</Text>
              <Text style={{ color: C.muted, fontSize: 13 }}>{r.email}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={C.muted} />
          </Pressable>
        )}
      />
    </View>
  );
}
