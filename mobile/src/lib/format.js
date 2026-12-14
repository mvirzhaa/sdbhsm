import { Alert, Platform } from 'react-native';
import { getLang, t } from './i18n';

export function fmtDate(d) {
  if (!d) return '-';
  try {
    return new Date(d).toLocaleString(getLang() === 'en' ? 'en-GB' : 'id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch { return String(d); }
}

/** Dialog konfirmasi lintas platform (web memakai window.confirm). */
export function confirm(message, title = 'Konfirmasi') {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(t(message)));
  return new Promise((resolve) => {
    Alert.alert(t(title), t(message), [
      { text: t('Batal'), style: 'cancel', onPress: () => resolve(false) },
      { text: t('Ya'), style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}

export function notify(message, title = 'Informasi') {
  if (Platform.OS === 'web') { window.alert(t(message)); return; }
  Alert.alert(t(title), t(message));
}
