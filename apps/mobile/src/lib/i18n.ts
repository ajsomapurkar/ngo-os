export type Lang = 'en' | 'kn' | 'hi';

export const LANG_LABEL: Record<Lang, string> = { en: 'English', kn: 'ಕನ್ನಡ', hi: 'हिंदी' };

const en = {
  'nav.home': 'Home',
  'nav.community': 'Community',
  'nav.map': 'Map',
  'nav.profile': 'Profile',
  'common.seeAll': 'See all',
  'common.retry': 'Try again',
  'common.sample': 'Sample data',
  'home.greeting': 'Hi {name},',
  'home.field.title': 'Ready for today’s visits?',
  'home.supervisor.title': 'Your team today',
  'home.manager.title': 'How programs are doing',
  'home.admin.title': 'Your organization',
  'home.myCases': 'My open cases',
  'home.newIntake': 'New intake',
  'settings.title': 'Settings',
  'settings.signOut': 'Sign out',
};

type Key = keyof typeof en;

const kn: Partial<Record<Key, string>> = {
  'nav.home': 'ಮುಖಪುಟ',
  'nav.community': 'ಸಮುದಾಯ',
  'nav.map': 'ನಕ್ಷೆ',
  'nav.profile': 'ಪ್ರೊಫೈಲ್',
  'common.seeAll': 'ಎಲ್ಲಾ ನೋಡಿ',
  'common.retry': 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ',
  'home.greeting': 'ನಮಸ್ಕಾರ {name},',
  'home.field.title': 'ಇಂದಿನ ಭೇಟಿಗಳಿಗೆ ಸಿದ್ಧವೇ?',
  'home.myCases': 'ನನ್ನ ತೆರೆದ ಪ್ರಕರಣಗಳು',
  'home.newIntake': 'ಹೊಸ ನೋಂದಣಿ',
  'settings.title': 'ಸೆಟ್ಟಿಂಗ್‌ಗಳು',
  'settings.signOut': 'ಸೈನ್ ಔಟ್',
};

const hi: Partial<Record<Key, string>> = {
  'nav.home': 'होम',
  'nav.community': 'समुदाय',
  'nav.map': 'नक्शा',
  'nav.profile': 'प्रोफ़ाइल',
  'common.seeAll': 'सभी देखें',
  'common.retry': 'फिर से कोशिश करें',
  'home.greeting': 'नमस्ते {name},',
  'home.field.title': 'आज की विज़िट के लिए तैयार?',
  'home.myCases': 'मेरे खुले केस',
  'home.newIntake': 'नया पंजीकरण',
  'settings.title': 'सेटिंग्स',
  'settings.signOut': 'साइन आउट',
};

const DICTS: Record<Lang, Partial<Record<Key, string>>> = { en, kn, hi };

/** Missing translations fall back to English, never to a raw key. */
export function translate(lang: Lang, key: Key, vars: Record<string, string> = {}): string {
  const raw = DICTS[lang][key] ?? en[key];
  return raw.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? '');
}

export type TKey = Key;
