import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../lib/auth';
import { LangProvider, t } from '../lib/i18n';
import { C } from '../components/ui';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <LangProvider>
      <AuthProvider>
        <StatusBar style="light" />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: C.navy },
            headerTintColor: '#fff',
            headerTitleStyle: { fontWeight: '700' },
            contentStyle: { backgroundColor: C.paper },
            headerBackTitle: 'Kembali',
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="login" options={{ headerShown: false }} />
          <Stack.Screen name="register" options={{ title: t('Daftar Akun') }} />
          <Stack.Screen name="side-a/[seq]" options={{ title: t('Side A') }} />
          <Stack.Screen name="evaluasi" options={{ title: t('Evaluasi Side A') }} />
          <Stack.Screen name="side-b/[seq]" options={{ title: t('Side B') }} />
          <Stack.Screen name="profil-edit" options={{ title: t('Ubah Profil') }} />
          <Stack.Screen name="admin/index" options={{ title: t('Panel Admin') }} />
          <Stack.Screen name="admin/konseli" options={{ title: t('Data Konseli') }} />
          <Stack.Screen name="admin/konseli-detail" options={{ title: t('Detail Konseli') }} />
          <Stack.Screen name="admin/konseling" options={{ title: t('Data Konseling') }} />
          <Stack.Screen name="admin/testimoni" options={{ title: t('Testimoni') }} />
          <Stack.Screen name="admin/alternatif" options={{ title: t('Jawaban Alternatif') }} />
          <Stack.Screen name="admin/sebaran" options={{ title: t('Sebaran Lokasi') }} />
        </Stack>
      </AuthProvider>
      </LangProvider>
    </SafeAreaProvider>
  );
}
