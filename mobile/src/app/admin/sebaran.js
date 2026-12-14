import React, { useEffect, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { api, API_ORIGIN } from '../../lib/api';
import { Button, C, Card, H2, Loading, Progress, Row, Screen } from '../../components/ui';
import { t } from '../../lib/i18n';

export default function AdminSebaran() {
  const [d, setD] = useState(null);
  useEffect(() => { api.admin.locations().then(setD).catch(() => setD({ points: [], byRegion: [], bySource: [], consent: {} })); }, []);
  if (!d) return <Loading />;
  const total = d.points.length || 1;
  const stats = [[d.points.length, 'Pengguna di peta'], [d.consent.setuju || 0, 'Konseli mengizinkan lokasi'], [d.consent.menolak || 0, 'Konseli menolak'], [d.consent.belum || 0, 'Belum memilih']];
  return (
    <Screen>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
        {stats.map(([n, l]) => (
          <View key={l} style={{ width: '48%', flexGrow: 1, backgroundColor: '#fff', borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14 }}>
            <Text style={{ fontSize: 24, fontWeight: '800', color: C.navy }}>{n}</Text>
            <Text style={{ color: C.muted, fontSize: 13 }}>{t(l)}</Text>
          </View>
        ))}
      </View>
      <Card>
        <H2>{t('Sebaran per wilayah')}</H2>
        {!d.byRegion.length && <Text style={{ color: C.muted }}>{t('Belum ada data lokasi')}</Text>}
        {d.byRegion.map((r, i) => (
          <Row key={i} style={{ paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderTopColor: '#e8f1ec' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontWeight: '600' }}>{r.city === '(belum diketahui)' ? t('(belum diketahui)') : r.city}</Text>
              <Text style={{ color: C.muted, fontSize: 12 }}>{r.region === '(belum diketahui)' ? t('(belum diketahui)') : r.region}</Text>
            </View>
            <Text style={{ fontWeight: '800', color: C.navy, fontSize: 16 }}>{r.total}</Text>
          </Row>
        ))}
      </Card>
      <Card>
        <H2>{t('Per platform')}</H2>
        {d.bySource.map((r) => (
          <View key={r.source} style={{ marginBottom: 10 }}>
            <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}><Text>{r.source === 'ios' ? 'iOS' : r.source.charAt(0).toUpperCase() + r.source.slice(1)}</Text><Text style={{ fontWeight: '700' }}>{r.total}</Text></Row>
            <Progress value={r.total / total} />
          </View>
        ))}
      </Card>
      <Button title={t('Buka peta sebaran di web')} icon="map-outline" variant="outline" onPress={() => Linking.openURL(`${API_ORIGIN}/admin/sebaran`)} />
    </Screen>
  );
}
