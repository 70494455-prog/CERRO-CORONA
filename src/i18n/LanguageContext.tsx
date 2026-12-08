import React, { createContext, useContext, useState } from 'react';

export type AppLang = 'es' | 'qu';

const TRANSLATIONS: Record<string, { es: string; qu: string }> = {
  app_title: { es: 'Comunidad Conectada', qu: 'Ayllu T’inkisqa' },
  app_subtitle: { es: 'Mina Cerro Corona · Gestión de Q&R', qu: 'Cerro Corona Qhuya · Mañakuykuna Kamachiy' },
  nav_flowchart: { es: 'Flujograma SSYMA', qu: 'Puriy Ñan (Flujograma)' },
  nav_search_case: { es: 'Consultar Expediente', qu: 'Qillqasqa Maskhay' },
  nav_login: { es: 'Ingresar', qu: 'Yaykuy' },
  nav_logout: { es: 'Salir', qu: 'Lluqsiy' },
  hero_badge: { es: 'Mina Cerro Corona · Plataforma Multiplataforma (PWA)', qu: 'Mina Cerro Corona · Llapa Llaqtapaq (PWA)' },
  hero_desc: {
    es: 'Canal oficial y transparente para presentar, gestionar y dar seguimiento a solicitudes, quejas, consultas, reportes, sugerencias y reclamos con control de plazos y flujograma en tiempo real.',
    qu: 'Sut’i ñan mañakuykunata, llakikuykunata, tapukuykunata, willakuykunata, yuyaychaykunata ima churanapaq, qatipanapaqpas allin p’unchawkunapi.',
  },
  anon_title: { es: 'Acceso sin registro (Modalidad Anónima)', qu: 'Mana sutiyuq yaykuy (Pakasqa sutiyuq)' },
  anon_desc: {
    es: 'Presente un caso sin crear cuenta y reciba un código único con credencial privada para seguimiento seguro.',
    qu: 'Mana yupayta kichaspa mañakuyta churay; sapaq yupayta chaskinki qatipanaykipaq.',
  },
  anon_btn_new: { es: 'Presentar Caso Anónimo', qu: 'Pakasqa Mañakuyta Churay' },
  anon_btn_check: { es: 'Consultar con Código', qu: 'Yupaywan Maskhay' },
  tab_login: { es: 'Iniciar Sesión', qu: 'Yaykuy' },
  tab_register: { es: 'Crear Cuenta', qu: 'Yupayta Kichay' },
  btn_submit_login: { es: 'Ingresar a la Plataforma', qu: 'Plataformaman Yaykuy' },
  btn_admin_helper: { es: 'Soy Administrador (ingresar clave)', qu: 'Kamachiqmi kani (yaykuna simi)' },
  forgot_password: { es: '¿Olvidaste tu contraseña?', qu: '¿Yaykuna simiykita qunqankichu?' },
  // Grupos de interés
  group_COMUNIDAD: { es: 'Comunidad y pobladores', qu: 'Ayllukuna, llaqta runakuna' },
  group_TRABAJADORES: { es: 'Trabajadores', qu: 'Llamk’aqkuna' },
  group_CONTRATISTAS: { es: 'Contratistas', qu: 'Contratista llamk’aqkuna' },
  group_PROVEEDORES: { es: 'Proveedores', qu: 'Rantikuy quqkuna' },
  group_AUTORIDADES: { es: 'Organizaciones y autoridades', qu: 'Umalliqkuna, tantanakuykuna' },
  group_OTROS: { es: 'Otros grupos de interés', qu: 'Huk munaq ayllukuna' },
  // Formulario guiado
  form_step_1: { es: '1. Modalidad y Grupo de Interés', qu: '1. Imayna churay, mayqin ayllu' },
  form_step_2: { es: '2. ¿Qué necesitas hacer?', qu: '2. ¿Imatataq ruwayta munanki?' },
  form_step_3: { es: '3. ¿De qué trata tu solicitud?', qu: '3. ¿Imamantataq mañakuyniyki?' },
  form_step_4: { es: '4. Más preguntas sobre tu caso', qu: '4. Astawan tapukuykuna' },
  form_step_territory: { es: '¿Dónde ocurrió el hecho?', qu: '¿Maypitaq kayqa karqan?' },
  voice_dictate: { es: 'Dictar por voz', qu: 'Rimaywan qillqay' },
  voice_stop: { es: 'Detener dictado', qu: 'Rimayta sayachiy' },
  voice_listen: { es: 'Escuchar indicaciones', qu: 'Kamachikuyta uyariy' },
  submit_case: { es: 'Registrar Expediente', qu: 'Mañakuyta Qillqachiy' },
  // Tipos de caso
  case_QUEJA: { es: 'Queja · Algo me preocupa', qu: 'Llakikuy · Imapas llakichiwan' },
  case_RECLAMO: { es: 'Reclamo · Necesito una solución', qu: 'Mañakuy · Allichayta munani' },
  case_CONSULTA: { es: 'Consulta · Quiero información', qu: 'Tapukuy · Yachayta munani' },
  case_REPORTE: { es: 'Reporte · Quiero avisar de algo', qu: 'Willakuy · Rikusqayta willani' },
  case_SUGERENCIAS: { es: 'Sugerencia · Tengo una idea', qu: 'Yuyaychay · Allin yuyayniy kan' },
  case_SOLICITUD: { es: 'Solicitud / No estoy seguro', qu: 'Mañakuy / Manam yachanichu' },
  // Portal usuario
  user_welcome: { es: 'Bienvenido(a)', qu: 'Allin hamusqayki' },
  user_new_case: { es: 'Presentar Caso', qu: 'Mañakuyta Churay' },
  user_my_cases: { es: 'Mis Expedientes', qu: 'Qillqasqaykuna' },
  user_my_profiles: { es: 'Mis Perfiles', qu: 'Sutiypa Rikch’aynin' },
  user_notifications: { es: 'Notificaciones', qu: 'Willakuykuna' },
  // Flujograma
  flow_title: {
    es: 'Gold Fields · Cerro Corona · SSYMA-P03.11 versión 14',
    qu: 'Gold Fields · Cerro Corona · SSYMA-P03.11 (14 kaq)',
  },
  flow_subtitle: {
    es: 'Flujograma de atención y resolución de quejas y reclamos',
    qu: 'Mañakuykuna, llakikuykuna qhaway puriy ñan',
  },
  flow_hint: {
    es: 'Toca cualquier cuadro del flujograma para ver qué pasa en ese paso.',
    qu: 'Mayqin t’aqatapas ñit’iy imachus chaypi ruwakun qhawanaykipaq.',
  },
};

function decodeHtmlEntities(text: string): string {
  const txt = document.createElement('textarea');
  txt.innerHTML = text;
  return txt.value;
}

const translationCache = new Map<string, string>();

export async function translateTextViaMyMemory(
  text: string,
  from: AppLang,
  to: AppLang
): Promise<{ ok: boolean; translatedText?: string; error?: string }> {
  const trimmed = text.trim();
  if (!trimmed) return { ok: false, error: 'No hay texto para traducir.' };
  if (from === to) return { ok: true, translatedText: trimmed };

  const cacheKey = `${from}|${to}|${trimmed}`;
  const cached = translationCache.get(cacheKey);
  if (cached) return { ok: true, translatedText: cached };

  try {
    // MyMemory acepta hasta ~500 chars por segmento de manera óptima; dividimos si es largo
    const chunks: string[] = [];
    for (let i = 0; i < trimmed.length; i += 450) {
      chunks.push(trimmed.slice(i, i + 450));
    }

    const translatedParts: string[] = [];
    for (const part of chunks) {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
        part
      )}&langpair=${from}|${to}`;
      const res = await fetch(url);
      if (!res.ok) {
        return { ok: false, error: 'No se pudo conectar con el servicio de traducción MyMemory.' };
      }
      const data = (await res.json()) as {
        responseStatus?: number;
        responseData?: { translatedText?: string };
      };
      const rawTranslated = data?.responseData?.translatedText;
      if (!rawTranslated) {
        return { ok: false, error: 'La API no devolvió traducción.' };
      }
      translatedParts.push(decodeHtmlEntities(rawTranslated));
    }

    const full = translatedParts.join(' ').trim();
    translationCache.set(cacheKey, full);
    return { ok: true, translatedText: full };
  } catch {
    return { ok: false, error: 'Error de red al traducir con MyMemory.' };
  }
}

interface LanguageContextValue {
  lang: AppLang;
  setLang: (lang: AppLang) => void;
  t: (key: string, fallback?: string) => string;
  translateViaApi: (
    text: string,
    from: AppLang,
    to: AppLang
  ) => Promise<{ ok: boolean; translatedText?: string; error?: string }>;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<AppLang>(() => {
    const saved = localStorage.getItem('cc_lang');
    return saved === 'qu' ? 'qu' : 'es';
  });

  const setLang = (next: AppLang) => {
    setLangState(next);
    localStorage.setItem('cc_lang', next);
  };

  const t = (key: string, fallback?: string): string => {
    const entry = TRANSLATIONS[key];
    if (!entry) return fallback ?? key;
    return entry[lang] ?? entry.es;
  };

  return (
    <LanguageContext.Provider
      value={{
        lang,
        setLang,
        t,
        translateViaApi: translateTextViaMyMemory,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage debe usarse dentro de LanguageProvider');
  return ctx;
}
