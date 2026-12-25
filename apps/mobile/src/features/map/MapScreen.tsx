import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MAP_CENTER, Place, SAMPLE_PLACES, SAMPLE_ROUTE } from '../../data/sample';
import { mapsAvailable } from '../../lib/maps';
import { useLayout } from '../../lib/responsive';
import { useAuth } from '../../state/auth';
import { useTheme } from '../../theme/ThemeProvider';
import { Icon } from '../../ui/Icon';
import { Chips, T } from '../../ui/kit';
import { TAB_BAR_SPACE } from '../../ui/Screen';

const REGION = { latitude: MAP_CENTER.lat, longitude: MAP_CENTER.lng, latitudeDelta: 0.09, longitudeDelta: 0.09 };

export function searchPlaces(places: Place[], q: string): Place[] {
  const s = q.trim().toLowerCase();
  if (!s) return places;
  return places.filter((p) => [p.name, p.kind, p.area, ...p.services].some((f) => f.toLowerCase().includes(s)));
}

/** Visit pins mark beneficiaries' homes: only the assigned field worker sees them, as codes. */
export function canSeeVisits(role: string | undefined): boolean {
  return role === 'field_worker';
}

function PlaceCard({ place, onPress, width }: { place: Place; onPress: () => void; width: number }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${place.name}, ${place.kind}, ${place.distanceKm} kilometres`} onPress={onPress} style={[styles.card, { width }]}>
      <View style={styles.cardIcon}><Icon name="drop" size={26} color="#fff" /></View>
      <View style={{ flex: 1, gap: 4 }}>
        <T v="title" weight="700" color="#fff" numberOfLines={1}>{place.name}</T>
        <T v="caption" color="#fff" numberOfLines={2}>{place.kind} · {place.distanceKm} km · {place.openNow ? `open, ${place.hours}` : 'closed now'}</T>
      </View>
    </Pressable>
  );
}

export function MapScreen() {
  const { c } = useTheme();
  const { workspace } = useAuth();
  const insets = useSafeAreaInsets();
  const layout = useLayout();
  const mapRef = useRef<MapView>(null);
  const [query, setQuery] = useState('');
  const [layer, setLayer] = useState<'services' | 'visits'>('services');
  const visitsAllowed = canSeeVisits(workspace?.role);
  const places = useMemo(() => searchPlaces(SAMPLE_PLACES, query), [query]);
  const showVisits = visitsAllowed && layer === 'visits';
  const cardWidth = Math.min(320, layout.width - 72);

  const openPlace = (p: Place) => router.push({ pathname: '/place/[id]', params: { id: p.id } });
  const recenter = () => mapRef.current?.animateToRegion(REGION, 400);

  const hasMap = mapsAvailable();
  const map = !hasMap ? (
    <View style={[StyleSheet.absoluteFill, styles.noMap, { backgroundColor: c.surfaceMuted }]} testID="map-unavailable">
      <View style={[styles.round, { backgroundColor: c.surface }]}><Icon name="map" size={22} color={c.textMuted} /></View>
      <T weight="700" style={{ textAlign: 'center' }}>Map view coming soon</T>
      <T v="small" color={c.textMuted} style={{ textAlign: 'center', maxWidth: 300 }}>
        Search and browse services below. The map appears once this app is built with a Google Maps key.
      </T>
    </View>
  ) : (
    <MapView ref={mapRef} style={StyleSheet.absoluteFill} initialRegion={REGION} accessibilityLabel="Map of visits and services">
      {!showVisits && places.map((p) => (
        <Marker key={p.id} coordinate={{ latitude: p.lat, longitude: p.lng }} title={p.name} description={p.kind} pinColor={c.amber} onCalloutPress={() => openPlace(p)} />
      ))}
      {showVisits && SAMPLE_ROUTE.map((s) => (
        <Marker key={s.id} coordinate={{ latitude: s.lat, longitude: s.lng }} title={`Stop ${s.order} · ${s.time}`} description={`${s.title} · ${s.caseCode}`}>
          <View style={[styles.stop, { backgroundColor: s.done ? c.mint : c.ink }]}>
            {s.done ? <Icon name="check" size={14} color="#fff" strokeWidth={3.4} /> : <T v="caption" weight="800" color="#fff">{String(s.order)}</T>}
          </View>
        </Marker>
      ))}
    </MapView>
  );

  const controls = (
    <View style={[styles.top, { top: insets.top + 12, left: layout.useRail ? 380 : layout.gutter, right: layout.gutter }]} pointerEvents="box-none">
      {visitsAllowed ? (
        <View style={[styles.layerPill, { backgroundColor: c.surface }]}>
          <Chips label="Map layer" value={layer} onChange={setLayer} options={[{ value: 'services', label: 'Services' }, { value: 'visits', label: 'My visits' }]} />
        </View>
      ) : <View />}
      {hasMap ? <Pressable accessibilityRole="button" accessibilityLabel="Recenter map" onPress={recenter} style={[styles.round, { backgroundColor: c.surface }]}>
        <Icon name="locate" size={20} color={c.text} />
      </Pressable> : null}
    </View>
  );

  const searchBox = (
    <View style={[styles.search, { backgroundColor: c.surfaceMuted }]}>
      <Icon name="search" size={20} color={c.textMuted} />
      <TextInput accessibilityLabel="Search services and places" value={query} onChangeText={setQuery} placeholder="Search services, NGOs, places…" placeholderTextColor={c.textMuted} style={{ flex: 1, minHeight: 48, fontSize: 15, color: c.text }} />
    </View>
  );

  if (layout.useRail) {
    return (
      <View style={{ flex: 1, flexDirection: 'row' }} testID="map">
        <View style={[styles.side, { backgroundColor: c.surface, paddingTop: insets.top + 20 }]}>
          <T v="heading" weight="700" role="header">Map</T>
          {searchBox}
          <ScrollView contentContainerStyle={{ gap: 10 }}>
            {places.map((p) => <PlaceCard key={p.id} place={p} onPress={() => openPlace(p)} width={330} />)}
          </ScrollView>
        </View>
        <View style={{ flex: 1 }}>{map}{controls}</View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }} testID="map">
      {map}
      {controls}
      <View style={[styles.bottom, { bottom: TAB_BAR_SPACE + insets.bottom - 8 }]} pointerEvents="box-none">
        {!showVisits ? (
          <ScrollView horizontal snapToInterval={cardWidth + 12} decelerationRate="fast" showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: layout.gutter }}>
            {places.length ? places.map((p) => <PlaceCard key={p.id} place={p} onPress={() => openPlace(p)} width={cardWidth} />) : (
              <View style={[styles.card, { width: cardWidth }]}><T color="#fff">No services match “{query}”.</T></View>
            )}
          </ScrollView>
        ) : null}
        <View style={[styles.sheet, { backgroundColor: c.surface, marginHorizontal: layout.gutter }]}>{searchBox}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  layerPill: { padding: 6, borderRadius: 24 },
  round: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', elevation: 3 },
  stop: { width: 32, height: 32, borderRadius: 16, borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  bottom: { position: 'absolute', left: 0, right: 0, gap: 12 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 22, backgroundColor: 'rgba(12,36,110,0.78)' },
  cardIcon: { width: 64, height: 64, borderRadius: 16, backgroundColor: '#F5A524', alignItems: 'center', justifyContent: 'center' },
  sheet: { padding: 10, borderRadius: 22, elevation: 4 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderRadius: 16 },
  noMap: { alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24, paddingBottom: 220 },
  side: { width: 360, paddingHorizontal: 16, gap: 14 },
});
