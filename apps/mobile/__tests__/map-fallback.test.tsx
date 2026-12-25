import { screen } from '@testing-library/react-native';
import { MapScreen } from '../src/features/map/MapScreen';
import { renderApp } from './helpers';

// An APK built without a Google Maps key: rendering a Google map there would crash the app.
jest.mock('../src/lib/maps', () => ({ mapsAvailable: () => false }));

describe('map without a Google key', () => {
  it('shows the services list instead of a map', async () => {
    await renderApp(<MapScreen />);
    expect(screen.getByTestId('map-unavailable')).toBeTruthy();
    expect(screen.getByText('Map view coming soon')).toBeTruthy();
    expect(screen.getByLabelText('Search services and places')).toBeTruthy();
    expect(screen.queryByLabelText('Recenter map')).toBeNull();
  });
});
