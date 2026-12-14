import React, { useEffect, useState } from 'react';
import { Image, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Ionicons } from '@expo/vector-icons';
import { api, mediaUrl } from '../lib/api';
import { Button, C, Card, H1, Letter, Loading, P, Row, Screen, SideTag } from '../components/ui';
import { t } from '../lib/i18n';

function Rich({ text }) {
  // tebalkan jawaban konseli: blok teks dari API sudah polos; tampilkan apa adanya
  return <P>{text}</P>;
}

export default function Evaluasi() {
  const [d, setD] = useState(null);
  const [p, setP] = useState(null);
  const { width } = useWindowDimensions();
  useEffect(() => { Promise.all([api.evaluation(), api.progress()]).then(([e, pr]) => { setD(e); setP(pr); }); }, []);
  if (!d) return <Loading />;
  const imgW = Math.min(width - 68, 640);
  return (
    <Screen>
      <Card>
        <SideTag side="A" text="EVALUASI SIDE A" />
        <H1 style={{ marginTop: 10, fontSize: 20 }}>{t('Berikut hasil jawaban Anda')}</H1>
        {d.answers.map((a) => (
          <Row key={a.seq} style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: '#f0ede5' }}>
            <Letter seq={a.seq} letter={a.letter} size={26} />
            <Text style={{ flex: 1, marginLeft: 10, color: C.muted, fontSize: 13 }}>{a.question_text}</Text>
            <Text style={{ flex: 1, fontWeight: '700' }}>{a.answer}</Text>
          </Row>
        ))}
      </Card>
      <Card>
        {d.blocks.map((b, i) => {
          if (b.type === 'heading') return <Row key={i} style={{ marginTop: 14, marginBottom: 8 }}><Letter seq={b.seq} letter={b.letter} size={28} /><Text style={{ marginLeft: 10, fontSize: 17, fontWeight: '800', color: C.navy }}>{b.text}</Text></Row>;
          if (b.type === 'text') return <Rich key={i} text={b.text} />;
          if (b.type === 'image') return <Image key={i} source={{ uri: mediaUrl(b.url) }} style={{ width: imgW, height: imgW * 0.6, marginVertical: 8, borderRadius: 10 }} resizeMode="contain" accessibilityLabel={b.caption} />;
          if (b.type === 'youtube') return (
            <Pressable key={i} onPress={() => WebBrowser.openBrowserAsync(`https://www.youtube.com/watch?v=${b.id}`)} style={{ backgroundColor: '#111', borderRadius: 12, height: imgW * 0.5, alignItems: 'center', justifyContent: 'center', marginVertical: 8 }}>
              <Ionicons name="logo-youtube" size={44} color="#ff3b30" />
              <Text style={{ color: '#fff', marginTop: 6 }}>{b.caption}</Text>
              <Text style={{ color: '#bbb', fontSize: 12 }}>{t('Ketuk untuk memutar video')}</Text>
            </Pressable>
          );
          return null;
        })}
      </Card>
      <Button title={p && p.sideBDone ? 'Lanjutkan Side B' : 'Lanjut ke Side B'} icon="arrow-forward" onPress={() => router.push(`/side-b/${(p && p.nextBSeq) || 1}`)} />
    </Screen>
  );
}
