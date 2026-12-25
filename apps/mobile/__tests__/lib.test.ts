import { readConfig } from '../src/lib/config';
import { translate } from '../src/lib/i18n';
import { findPrivacyIssues } from '../src/lib/privacy';
import { layoutFor } from '../src/lib/responsive';
import { atLeast, homeFor, isRole } from '../src/lib/roles';
import { parseStoredWorkspace } from '../src/state/auth';
import { DEFAULT_SETTINGS, parseSettings } from '../src/state/settings';

describe('privacy checker', () => {
  it('passes ordinary NGO updates', () => {
    expect(findPrivacyIssues('Our reading circles now run in 6 villages. Volunteers welcome on Saturdays!')).toEqual([]);
  });
  it('flags case codes', () => {
    expect(findPrivacyIssues('Visited DS-0014 today').map((i) => i.kind)).toEqual(['case_code']);
  });
  it.each(['9876543210', '+91 98765 43210', '+91-9876543210', '098765 43210'])('flags phone number %s', (phone) => {
    expect(findPrivacyIssues(`Call ${phone} for help`).map((i) => i.kind)).toContain('phone');
  });
  it('flags emails', () => {
    expect(findPrivacyIssues('write to asha@example.org').map((i) => i.kind)).toEqual(['email']);
  });
  it('reports a 12-digit ID number once, not also as a phone number', () => {
    const issues = findPrivacyIssues('ID 2345 6789 0123');
    expect(issues).toHaveLength(1);
    expect(issues[0]?.kind).toBe('id_number');
  });
  it('does not flag years, counts or short numbers', () => {
    expect(findPrivacyIssues('In 2026 we reached 1,284 people across 12 villages')).toEqual([]);
  });
});

describe('roles', () => {
  it('ranks roles', () => {
    expect(atLeast('org_admin', 'supervisor')).toBe(true);
    expect(atLeast('field_worker', 'supervisor')).toBe(false);
    expect(atLeast('hacker', 'field_worker')).toBe(false);
    expect(atLeast(undefined, 'field_worker')).toBe(false);
  });
  it('maps each role to its Home', () => {
    expect(homeFor('field_worker')).toBe('field');
    expect(homeFor('supervisor')).toBe('supervisor');
    expect(homeFor('program_manager')).toBe('manager');
    expect(homeFor('org_admin')).toBe('admin');
  });
  it('validates role strings', () => {
    expect(isRole('supervisor')).toBe(true);
    expect(isRole('superuser')).toBe(false);
  });
});

describe('responsive layout', () => {
  it('uses one column and the pill bar on phones', () => {
    const l = layoutFor(390);
    expect([l.size, l.columns, l.useRail]).toEqual(['compact', 1, false]);
  });
  it('uses two columns on small tablets and foldables', () => {
    const l = layoutFor(700);
    expect([l.size, l.columns, l.useRail, l.contentMaxWidth]).toEqual(['medium', 2, false, 720]);
  });
  it('uses three columns and a side rail on large tablets', () => {
    const l = layoutFor(1024);
    expect([l.size, l.columns, l.useRail]).toEqual(['expanded', 3, true]);
  });
  it('tightens padding on very small phones', () => {
    expect(layoutFor(320).gutter).toBeLessThan(layoutFor(390).gutter);
  });
});

describe('translations', () => {
  it('translates and fills variables', () => {
    expect(translate('kn', 'nav.home')).toBe('ಮುಖಪುಟ');
    expect(translate('hi', 'home.greeting', { name: 'Asha' })).toBe('नमस्ते Asha,');
  });
  it('falls back to English for missing strings', () => {
    expect(translate('kn', 'common.sample')).toBe('Sample data');
  });
});

describe('config', () => {
  it('reports missing values by name', () => {
    const { config, missing } = readConfig({ EXPO_PUBLIC_SUPABASE_URL: 'https://x.supabase.co', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '', EXPO_PUBLIC_API_URL: undefined });
    expect(config).toBeNull();
    expect(missing).toEqual(['EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY']);
  });
  it('strips trailing slashes', () => {
    const { config } = readConfig({ EXPO_PUBLIC_SUPABASE_URL: 'https://x.supabase.co/', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'k', EXPO_PUBLIC_API_URL: 'http://192.168.1.2:4000//' });
    expect(config?.supabaseUrl).toBe('https://x.supabase.co');
    expect(config?.apiUrl).toBe('http://192.168.1.2:4000');
  });
});

describe('stored settings', () => {
  it('falls back to defaults for missing or corrupt data', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('{not json')).toEqual(DEFAULT_SETTINGS);
  });
  it('keeps valid values and ignores wrong types or unknown values', () => {
    const s = parseSettings(JSON.stringify({ language: 'kn', weeklyEmail: true, appLock: 'yes', appearance: 'neon', extra: 1 }));
    expect(s.language).toBe('kn');
    expect(s.weeklyEmail).toBe(true);
    expect(s.appLock).toBe(DEFAULT_SETTINGS.appLock);
    expect(s.appearance).toBe('light');
    expect(s).not.toHaveProperty('extra');
  });
});

describe('stored workspace', () => {
  it('rejects tampered or invalid data', () => {
    expect(parseStoredWorkspace('{"org_id":"o","org_name":"N","role":"god"}')).toBeNull();
    expect(parseStoredWorkspace('nope')).toBeNull();
    expect(parseStoredWorkspace('{"org_id":"o","org_name":"N","role":"supervisor"}')?.role).toBe('supervisor');
  });
});

describe('optional API address', () => {
  it('uses direct Supabase mode when no API address is set', () => {
    const { config, missing } = readConfig({ EXPO_PUBLIC_SUPABASE_URL: 'https://x.supabase.co', EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'k', EXPO_PUBLIC_API_URL: '  ' });
    expect(missing).toEqual([]);
    expect(config?.apiUrl).toBeNull();
  });
});

describe('maps availability', () => {
  const { mapsAvailable } = require('../src/lib/maps');
  it('needs a Google key only in Android builds', () => {
    expect(mapsAvailable('ios', {})).toBe(true);
    expect(mapsAvailable('android', { executionEnvironment: 'storeClient' })).toBe(true);
    expect(mapsAvailable('android', { executionEnvironment: 'standalone', hasGoogleMapsKey: true })).toBe(true);
    expect(mapsAvailable('android', { executionEnvironment: 'standalone', hasGoogleMapsKey: false })).toBe(false);
    expect(mapsAvailable('android', { executionEnvironment: 'bare' })).toBe(false);
  });
});
