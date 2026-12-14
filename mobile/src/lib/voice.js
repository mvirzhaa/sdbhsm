// Jawaban lewat suara (speech-to-text) memakai expo-speech-recognition.
// Modul native ini TIDAK ada di Expo Go; di Expo Go tombol mikrofon disembunyikan dan
// pengguna tetap bisa memakai tombol mikrofon bawaan keyboard (dikte).
import { useEffect, useRef, useState } from 'react';
import { getLang } from './i18n';

let Speech = null;
try {
  // eslint-disable-next-line global-require
  Speech = require('expo-speech-recognition').ExpoSpeechRecognitionModule;
} catch {
  Speech = null;
}

export function voiceAvailable() {
  try { return !!Speech && Speech.isRecognitionAvailable(); } catch { return false; }
}

/**
 * @param {(text:string)=>void} onText dipanggil dengan teks terbaru (sementara & final)
 * @returns {{ listening:boolean, error:string, start:()=>void, stop:()=>void, available:boolean }}
 */
export function useVoice(onText) {
  const [listening, setListening] = useState(false);
  const [error, setError] = useState('');
  const cb = useRef(onText);
  cb.current = onText;
  const available = voiceAvailable();

  useEffect(() => {
    if (!Speech) return undefined;
    const subs = [
      Speech.addListener('start', () => { setListening(true); setError(''); }),
      Speech.addListener('end', () => setListening(false)),
      Speech.addListener('result', (e) => {
        const txt = e.results && e.results[0] ? e.results[0].transcript : '';
        if (txt) cb.current(txt.trim(), e.isFinal);
      }),
      Speech.addListener('error', (e) => {
        setListening(false);
        setError(e.error === 'not-allowed' ? 'Izin mikrofon ditolak. Aktifkan di pengaturan HP.' : e.error === 'no-speech' ? 'Suara tidak terdengar. Coba lagi.' : 'Pengenalan suara gagal. Coba lagi.');
      }),
    ];
    return () => subs.forEach((s) => s && s.remove && s.remove());
  }, []);

  async function start() {
    if (!Speech) return;
    setError('');
    const perm = await Speech.requestPermissionsAsync();
    if (!perm.granted) { setError('Izin mikrofon ditolak. Aktifkan di pengaturan HP.'); return; }
    Speech.start({ lang: getLang() === 'en' ? 'en-US' : 'id-ID', interimResults: true, continuous: false, addsPunctuation: false });
  }
  function stop() { if (Speech) Speech.stop(); }

  return { listening, error, start, stop, available };
}
