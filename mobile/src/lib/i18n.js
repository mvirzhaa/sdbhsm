// Dwibahasa aplikasi mobile (Indonesia / Inggris).
// Teks Indonesia menjadi kunci; terjemahan Inggris ada di ./en.js.
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import en from './en';

const KEY = 'sdbhsm_lang';
let current = 'id';

export function getLang() { return current; }

/** Terjemahkan teks; isian {nama} diganti dari vars. */
export function t(s, vars) {
  let out = s;
  if (current === 'en') {
    if (Object.prototype.hasOwnProperty.call(en.dict, s)) out = en.dict[s];
    else {
      for (const [re, rep] of en.patterns) {
        if (re.test(s)) { out = s.replace(re, rep); break; }
      }
    }
  }
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return out;
}

async function load() {
  try {
    if (Platform.OS === 'web') return window.localStorage.getItem(KEY);
    return await SecureStore.getItemAsync(KEY);
  } catch { return null; }
}
async function save(v) {
  try {
    if (Platform.OS === 'web') window.localStorage.setItem(KEY, v);
    else await SecureStore.setItemAsync(KEY, v);
  } catch { /* abaikan */ }
}

const LangContext = createContext({ lang: 'id', setLang: () => {} });

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(current);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    load().then((v) => {
      if (v === 'en' || v === 'id') { current = v; setLangState(v); }
      setReady(true);
    });
  }, []);
  const setLang = useCallback((v) => {
    current = v;
    setLangState(v);
    save(v);
  }, []);
  if (!ready) return null;
  // key={lang} memaksa seluruh layar dirender ulang dengan bahasa baru
  return <LangContext.Provider value={{ lang, setLang }}><React.Fragment key={lang}>{children}</React.Fragment></LangContext.Provider>;
}

export function useLang() { return useContext(LangContext); }
