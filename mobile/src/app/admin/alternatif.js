import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../lib/api';
import { Alert, Button, C, Card, Field, H2, LETTERS, Letter, Row, Screen } from '../../components/ui';
import { confirm, notify } from '../../lib/format';
import { t } from '../../lib/i18n';

export default function AdminAlternatif() {
  const [rows, setRows] = useState([]);
  const [qid, setQid] = useState(1);
  const [text, setText] = useState('');
  const [msg, setMsg] = useState(null);
  const load = useCallback(async () => { try { setRows((await api.admin.alternatives()).rows); } catch {} }, []);
  useEffect(() => { load(); }, [load]);
  async function add() {
    setMsg(null);
    try { await api.admin.addAlternative(`qu${qid}`, text); setText(''); setMsg({ type: 'success', t: 'Jawaban alternatif ditambahkan.' }); load(); }
    catch (e) { setMsg({ type: 'danger', t: e.message }); }
  }
  async function del(r) {
    if (!(await confirm(`Hapus "${r.answer_text}"?`))) return;
    try { await api.admin.deleteAlternative(r.id); load(); } catch (e) { notify(e.message); }
  }
  return (
    <Screen>
      <Card>
        <H2>{t('Tambah jawaban alternatif')}</H2>
        {msg ? <Alert type={msg.type}>{msg.t}</Alert> : null}
        <Row style={{ gap: 8, marginBottom: 12 }}>
          {LETTERS.map((l, i) => (
            <Pressable key={i} onPress={() => setQid(i + 1)} style={{ opacity: qid === i + 1 ? 1 : 0.35 }}><Letter seq={i + 1} size={38} /></Pressable>
          ))}
        </Row>
        <Field value={text} onChangeText={setText} placeholder={t('mis. Hamba Allah')} />
        <Button title={t('Tambah')} icon="add" onPress={add} disabled={!text.trim()} />
      </Card>
      {[1, 2, 3, 4, 5, 6].map((n) => {
        const list = rows.filter((r) => r.seq === n);
        if (!list.length) return null;
        return (
          <Card key={n}>
            <Row style={{ marginBottom: 8 }}><Letter seq={n} size={28} /><Text style={{ marginLeft: 10, fontWeight: '700', color: C.navy, flex: 1 }}>{list[0].question_text}</Text></Row>
            {list.map((r) => (
              <Row key={r.id} style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#e8f1ec' }}>
                <Text style={{ flex: 1 }}>{r.answer_text}</Text>
                <Pressable onPress={() => del(r)} hitSlop={10}><Ionicons name="trash-outline" size={18} color={C.danger} /></Pressable>
              </Row>
            ))}
          </Card>
        );
      })}
      <View style={{ height: 10 }} />
    </Screen>
  );
}
