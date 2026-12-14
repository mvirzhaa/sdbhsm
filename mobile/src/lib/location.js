// Pencatatan lokasi perkiraan konseli (hanya setelah konseli menyetujui).
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { api } from './api';

let sentThisSession = false;

/** Minta izin lokasi HP lalu kirim posisi perkiraan ke server. Mengembalikan true bila terkirim. */
export async function sendLocationOnce() {
  if (sentThisSession) return false;
  try {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return false;
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    let city = null; let region = null; let country = null;
    if (Platform.OS !== 'web') {
      try {
        const [g] = await Location.reverseGeocodeAsync({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
        if (g) { city = g.city || g.subregion || g.district || null; region = g.region || null; country = g.country || null; }
      } catch { /* geocoder HP tidak tersedia */ }
    }
    await api.sendLocation({
      latitude: pos.coords.latitude, longitude: pos.coords.longitude, accuracy: pos.coords.accuracy,
      source: Platform.OS === 'ios' ? 'ios' : 'android', city, region, country,
    });
    sentThisSession = true;
    return true;
  } catch {
    return false;
  }
}
