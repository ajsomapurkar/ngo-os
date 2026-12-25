import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SAMPLE_PLACES } from '../../data/sample';
import { useLayout } from '../../lib/responsive';
import { useTheme } from '../../theme/ThemeProvider';
import { Icon } from '../../ui/Icon';
import { Avatar, Button, Chips, IconButton, SampleTag, T } from '../../ui/kit';
import { Screen } from '../../ui/Screen';

export function directionsUrl(lat: number, lng: number) {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

export function PlaceScreen({ id: idProp }: { id?: string }) {
  const params = useLocalSearchParams<{ id: string }>();
  const id = idProp ?? params.id;
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const [tab, setTab] = useState<'overview' | 'services' | 'hours'>('overview');
  const place = SAMPLE_PLACES.find((p) => p.id === id);

  if (!place) {
    return (
      <Screen>
        <IconButton icon="back" label="Back" onPress={() => router.back()} />
        <T v="heading" weight="700">Place not found</T>
        <T color={c.textMuted}>It may have been removed. Go back to the map and pick another place.</T>
      </Screen>
    );
  }

  const openDirections = async () => {
    const url = directionsUrl(place.lat, place.lng);
    if (await Linking.canOpenURL(url)) await Linking.openURL(url);
    else Alert.alert('Directions', 'No maps app is available on this phone.');
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.surface }} testID="place">
      <View style={[styles.hero, { backgroundColor: c.mapBlue, height: layout.size === 'compact' ? 300 : 360 }]}>
        <View style={[styles.land, { backgroundColor: '#fff' }]} />
        <View style={styles.pin}><Icon name="drop" size={22} color="#fff" /></View>
        <View style={[styles.heroBtns, { top: insets.top + 12, paddingHorizontal: layout.gutter }]}>
          <IconButton icon="back" label="Back to map" tone="glass" onPress={() => router.back()} />
          <IconButton icon="heart" label="Save place" tone="glass" onPress={() => Alert.alert('Saved', `${place.name} saved to your places.`)} />
        </View>
      </View>
      <View style={[styles.sheet, { backgroundColor: c.surface }]}>
        <Screen gradient={false}>
          <View style={styles.titleRow}>
            <T v="heading" weight="700" style={{ flex: 1 }} role="header">{place.name}</T>
            <T v="title" weight="700" color={c.mapBlue}>{place.free ? 'Free' : 'Paid'}</T>
          </View>
          <View style={styles.meta}>
            <Icon name="pin" size={16} color={c.mapBlue} />
            <T v="small" color={c.textMuted}>{place.area} · {place.distanceKm} km</T>
          </View>
          <View style={styles.meta}>
            <View style={{ flexDirection: 'row' }}>
              {['SL', 'BS', 'AK'].map((x, i) => (
                <View key={x} style={{ marginLeft: i ? -8 : 0, borderWidth: 2, borderColor: c.surface, borderRadius: 17 }}>
                  <Avatar initials={x} bg={['#D4F36B', '#FFC86B', '#B9A7FF'][i] ?? '#ccc'} size={30} />
                </View>
              ))}
            </View>
            <T v="caption" color={c.textMuted} style={{ flex: 1 }}>{place.referrals} referrals from partner NGOs</T>
            <Icon name="shield" size={16} color={c.verified} strokeWidth={2.2} />
            <T v="small" weight="700" color={c.verified}>Verified</T>
          </View>
          <SampleTag />
          <Chips label="Details" value={tab} onChange={setTab} options={[{ value: 'overview', label: 'Overview' }, { value: 'services', label: 'Services' }, { value: 'hours', label: 'Hours' }]} />
          {tab === 'overview' ? <T color={c.textMuted} style={{ lineHeight: 22 }}>{place.description}</T> : null}
          {tab === 'services' ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {place.services.map((s) => (
                <View key={s} style={{ backgroundColor: c.mintSoft, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 }}>
                  <T v="small" weight="600" color={c.mintInk}>{s}</T>
                </View>
              ))}
            </View>
          ) : null}
          {tab === 'hours' ? <T color={c.textMuted}>{place.hours} · {place.openNow ? 'Open now' : 'Closed now'}</T> : null}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Directions" kind="secondary" icon="navigate" onPress={openDirections} style={{ flex: 1 }} />
            <Button
              label="Refer someone"
              kind="ink"
              onPress={() => Alert.alert('Refer someone', 'Referrals need the person’s recorded consent. The consent flow ships in Phase 3; for now, refer through your supervisor.')}
              style={{ flex: 1.3 }}
            />
          </View>
          <T v="caption" color={c.textMuted} style={{ textAlign: 'center' }}>A referral shares only what you choose, with the person’s recorded consent.</T>
        </Screen>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { overflow: 'hidden' },
  land: { position: 'absolute', left: '30%', right: -40, bottom: -60, height: 220, borderTopLeftRadius: 200, transform: [{ rotate: '-12deg' }] },
  pin: { position: 'absolute', right: '22%', top: '48%', width: 52, height: 52, borderRadius: 26, backgroundColor: '#F5A524', borderWidth: 5, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  heroBtns: { position: 'absolute', left: 0, right: 0, flexDirection: 'row', justifyContent: 'space-between' },
  sheet: { flex: 1, marginTop: -36, borderTopLeftRadius: 32, borderTopRightRadius: 32, overflow: 'hidden' },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
