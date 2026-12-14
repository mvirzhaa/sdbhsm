import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../lib/auth';
import { C } from '../components/ui';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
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
          <Stack.Screen name="register" options={{ title: 'Daftar Akun' }} />
          <Stack.Screen name="side-a/[seq]" options={{ title: 'Side A' }} />
          <Stack.Screen name="evaluasi" options={{ title: 'Evaluasi Side A' }} />
          <Stack.Screen name="side-b/[seq]" options={{ title: 'Side B' }} />
          <Stack.Screen name="profil-edit" options={{ title: 'Ubah Profil' }} />
          <Stack.Screen name="admin/index" options={{ title: 'Panel Admin' }} />
          <Stack.Screen name="admin/konseli" options={{ title: 'Data Konseli' }} />
          <Stack.Screen name="admin/konseli-detail" options={{ title: 'Detail Konseli' }} />
          <Stack.Screen name="admin/konseling" options={{ title: 'Data Konseling' }} />
          <Stack.Screen name="admin/testimoni" options={{ title: 'Testimoni' }} />
          <Stack.Screen name="admin/alternatif" options={{ title: 'Jawaban Alternatif' }} />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
