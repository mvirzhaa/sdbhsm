import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../lib/auth';
import { C, Loading } from '../../components/ui';
import { t } from '../../lib/i18n';

export default function TabsLayout() {
  const { user, ready } = useAuth();
  if (!ready) return <Loading />;
  if (!user) return <Redirect href="/login" />;
  const icon = (name) => ({ color, size }) => <Ionicons name={name} size={size} color={color} />;
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: C.navy },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '700' },
        tabBarActiveTintColor: C.navy,
        tabBarInactiveTintColor: '#98a2b3',
        tabBarStyle: { borderTopColor: C.line },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('Beranda'), headerTitle: 'SDBHSM', tabBarIcon: icon('home-outline') }} />
      <Tabs.Screen name="konseling" options={{ title: t('Konseling'), headerTitle: t('Hasil Konseling'), tabBarIcon: icon('journal-outline') }} />
      <Tabs.Screen name="testimoni" options={{ title: t('Testimoni'), tabBarIcon: icon('chatbubble-ellipses-outline') }} />
      <Tabs.Screen name="akun" options={{ title: t('Akun'), headerTitle: t('Akun Saya'), tabBarIcon: icon('person-circle-outline') }} />
    </Tabs>
  );
}
