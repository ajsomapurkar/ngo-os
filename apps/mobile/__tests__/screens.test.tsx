import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { filterFeed, CommunityScreen } from '../src/features/community/CommunityScreen';
import { NewPostScreen } from '../src/features/community/NewPostScreen';
import { LoginScreen, validateLogin } from '../src/features/auth/LoginScreen';
import { HomeScreen } from '../src/features/home/HomeScreen';
import { canSeeVisits, MapScreen, searchPlaces } from '../src/features/map/MapScreen';
import { directionsUrl, PlaceScreen } from '../src/features/map/PlaceScreen';
import { SettingsScreen } from '../src/features/settings/SettingsScreen';
import { SAMPLE_PLACES, SAMPLE_POSTS } from '../src/data/sample';
import { ApiError } from '../src/lib/api';
import { SETTINGS_KEY } from '../src/state/settings';
import { mockApi, renderApp } from './helpers';

jest.mock('../src/lib/supabase', () => ({ getSupabase: () => null }));

const isDisabled = (testID: string) => Boolean(screen.getByTestId(testID).props.accessibilityState?.disabled);

describe('Login', () => {
  it('validates input before calling the server', () => {
    expect(validateLogin('not-an-email', 'secret123')).toMatch(/valid email/);
    expect(validateLogin('a@b.org', '123')).toMatch(/password/);
    expect(validateLogin(' a@b.org ', 'secret123')).toBeNull();
  });

  it('signs in with the typed details and shows server errors', async () => {
    const signIn = jest.fn(async () => 'Email or password is incorrect.');
    await renderApp(<LoginScreen />, { signIn });
    await fireEvent.changeText(screen.getByTestId('login-email'), 'asha@example.org');
    await fireEvent.changeText(screen.getByTestId('login-password'), 'wrongpass');
    await fireEvent.press(screen.getByTestId('login-submit'));
    expect(signIn).toHaveBeenCalledWith('asha@example.org', 'wrongpass');
    expect(await screen.findByText('Email or password is incorrect.')).toBeTruthy();
  });

  it('shows a validation message for a bad email and does not call the server', async () => {
    const signIn = jest.fn(async () => null);
    await renderApp(<LoginScreen />, { signIn });
    await fireEvent.changeText(screen.getByTestId('login-email'), 'asha');
    await fireEvent.changeText(screen.getByTestId('login-password'), 'secret123');
    await fireEvent.press(screen.getByTestId('login-submit'));
    expect(signIn).not.toHaveBeenCalled();
    expect(screen.getByText('Enter a valid email address.')).toBeTruthy();
  });
});

describe('Home by role', () => {
  it.each([
    ['field_worker', 'home-field'],
    ['supervisor', 'home-supervisor'],
    ['program_manager', 'home-manager'],
    ['org_admin', 'home-admin'],
  ] as const)('%s sees %s', async (role, testID) => {
    await renderApp(<HomeScreen />, { role });
    expect(await screen.findByTestId(testID)).toBeTruthy();
  });

  it('field worker sees live cases from the API, filtered to open', async () => {
    const api = mockApi();
    await renderApp(<HomeScreen />, { role: 'field_worker', api });
    expect(await screen.findByText('health.followup')).toBeTruthy();
    expect(screen.getByText('education.scholarship')).toBeTruthy();
    expect(screen.queryByText('livelihoods')).toBeNull();
    expect(api.cases).toHaveBeenCalled();
  });

  it('field worker can search cases', async () => {
    await renderApp(<HomeScreen />, { role: 'field_worker' });
    await screen.findByText('health.followup');
    await fireEvent.changeText(screen.getByLabelText('Search your cases'), 'educ');
    expect(screen.queryByText('health.followup')).toBeNull();
    expect(screen.getByText('education.scholarship')).toBeTruthy();
  });

  it('shows a friendly error with retry when cases fail to load', async () => {
    const cases = jest.fn().mockRejectedValueOnce(new ApiError(0, 'x', 'network')).mockResolvedValueOnce([]);
    await renderApp(<HomeScreen />, { role: 'field_worker', api: mockApi({ cases }) });
    expect(await screen.findByText(/Could not reach the server/)).toBeTruthy();
    await fireEvent.press(screen.getAllByText('Try again')[0]!);
    await waitFor(() => expect(cases).toHaveBeenCalledTimes(2));
  });

  it('marks sample sections so nobody mistakes them for real data', async () => {
    await renderApp(<HomeScreen />, { role: 'supervisor' });
    expect((await screen.findAllByText('Sample data')).length).toBeGreaterThan(0);
  });
});

describe('Community', () => {
  it('filters the feed', () => {
    expect(filterFeed(SAMPLE_POSTS, 'grants').every((p) => p.type === 'Opportunity')).toBe(true);
    expect(filterFeed(SAMPLE_POSTS, 'following').every((p) => p.following)).toBe(true);
    expect(filterFeed(SAMPLE_POSTS, 'discover')).toHaveLength(SAMPLE_POSTS.length);
  });

  it('likes and unlikes a post', async () => {
    await renderApp(<CommunityScreen />);
    await fireEvent.press(screen.getByLabelText('Like, 128 likes'));
    expect(screen.getByLabelText('Unlike, 129 likes')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('Unlike, 129 likes'));
    expect(screen.getByLabelText('Like, 128 likes')).toBeTruthy();
  });

  it('switches to the Grants feed', async () => {
    await renderApp(<CommunityScreen />);
    await fireEvent.press(screen.getByText('Grants'));
    expect(screen.queryByText('Sahaya Learning Trust')).toBeNull();
    expect(screen.getByText('Belagavi Seva Network')).toBeTruthy();
  });
});

describe('New post', () => {
  it('blocks posts that identify a beneficiary', async () => {
    const onDone = jest.fn();
    await renderApp(<NewPostScreen onDone={onDone} />);
    expect(isDisabled('post-submit')).toBe(true);
    await fireEvent.changeText(screen.getByTestId('post-text'), 'Visited DS-0014, call 9876543210');
    expect(screen.getByTestId('privacy-issues')).toBeTruthy();
    expect(isDisabled('post-submit')).toBe(true);
    await fireEvent.press(screen.getByTestId('post-submit'));
    expect(onDone).not.toHaveBeenCalled();
  });

  it('publishes a clean post', async () => {
    const onDone = jest.fn();
    await renderApp(<NewPostScreen onDone={onDone} />);
    await fireEvent.press(screen.getByText('Event'));
    await fireEvent.changeText(screen.getByTestId('post-text'), 'Health camp this Sunday, volunteers welcome.');
    expect(screen.queryByTestId('privacy-issues')).toBeNull();
    expect(isDisabled('post-submit')).toBe(false);
    await fireEvent.press(screen.getByTestId('post-submit'));
    expect(onDone).toHaveBeenCalled();
  });
});

describe('Settings', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('saves switches to the phone', async () => {
    await renderApp(<SettingsScreen />);
    await fireEvent(screen.getByLabelText('Weekly email summary'), 'valueChange', true);
    await waitFor(async () => {
      const saved = JSON.parse((await AsyncStorage.getItem(SETTINGS_KEY)) ?? '{}');
      expect(saved.weeklyEmail).toBe(true);
    });
  });

  it('switches language', async () => {
    await renderApp(<SettingsScreen />);
    await fireEvent.press(screen.getByText('ಕನ್ನಡ'));
    expect(screen.getByText('ಸೆಟ್ಟಿಂಗ್‌ಗಳು')).toBeTruthy();
  });

  it('asks before signing out', async () => {
    const spy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
    const signOut = jest.fn(async () => undefined);
    await renderApp(<SettingsScreen />, { signOut });
    await fireEvent.press(screen.getByText('Sign out'));
    expect(spy).toHaveBeenCalledWith('Sign out?', expect.any(String), expect.any(Array));
    expect(signOut).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe('Map', () => {
  it('only field workers can see visit pins', () => {
    expect(canSeeVisits('field_worker')).toBe(true);
    expect(canSeeVisits('supervisor')).toBe(false);
    expect(canSeeVisits('org_admin')).toBe(false);
  });

  it('shows the visits layer switch to field workers only', async () => {
    const field = await renderApp(<MapScreen />, { role: 'field_worker' });
    expect(screen.queryByText('My visits')).toBeTruthy();
    await field.unmount();
    await renderApp(<MapScreen />, { role: 'supervisor' });
    expect(screen.queryByText('My visits')).toBeNull();
  });

  it('searches services by name, kind and service', () => {
    expect(searchPlaces(SAMPLE_PLACES, 'water').map((p) => p.id)).toEqual(['nirmal-water']);
    expect(searchPlaces(SAMPLE_PLACES, 'vaccination').map((p) => p.id)).toEqual(['phc-hindalga']);
    expect(searchPlaces(SAMPLE_PLACES, '  ')).toHaveLength(SAMPLE_PLACES.length);
  });

  it('builds a directions link', () => {
    expect(directionsUrl(15.88, 74.51)).toBe('https://www.google.com/maps/dir/?api=1&destination=15.88,74.51');
  });

  it('handles an unknown place', async () => {
    await renderApp(<PlaceScreen id="missing" />);
    expect(screen.getByText('Place not found')).toBeTruthy();
  });

  it('shows a place and switches tabs', async () => {
    await renderApp(<PlaceScreen id="nirmal-water" />);
    expect(screen.getByText('Nirmal Water Trust')).toBeTruthy();
    await fireEvent.press(screen.getByText('Services'));
    expect(screen.getByText('Hygiene kits')).toBeTruthy();
  });
});

