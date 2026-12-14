import { Alert, Platform } from 'react-native';

export function fmtDate(d) {
  if (!d) return '-';
  try {
    return new Date(d).toLocaleString('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch { return String(d); }
}

/** Dialog konfirmasi lintas platform (web memakai window.confirm). */
export function confirm(message, title = 'Konfirmasi') {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(message));
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Batal', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Ya', style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}

export function notify(message, title = 'Informasi') {
  if (Platform.OS === 'web') { window.alert(message); return; }
  Alert.alert(title, message);
}
