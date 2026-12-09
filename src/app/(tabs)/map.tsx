import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import BusinessCard from '@/components/business-card';
import { COLORS } from '@/constants/theme';
import { errorMessage } from '@/lib/api';
import { useBusinesses } from '@/lib/queries';
import type { BusinessSummary } from '@/lib/types';

type Pin = BusinessSummary & { latitude: number; longitude: number };

// Choose a center point and zoom level that fits every pin on screen.
function regionFor(pins: Pin[]) {
  const lats = pins.map((b) => b.latitude);
  const lngs = pins.map((b) => b.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.6, 0.02),
    longitudeDelta: Math.max((maxLng - minLng) * 1.6, 0.02),
  };
}

export default function MapScreen() {
  const { data, isLoading, isError, error } = useBusinesses();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const pins = useMemo(
    () => (data ?? []).filter((b): b is Pin => b.latitude !== null && b.longitude !== null),
    [data],
  );
  const region = useMemo(() => (pins.length ? regionFor(pins) : null), [pins]);
  const selected = pins.find((b) => b.id === selectedId);

  if (isLoading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color={COLORS.accent} />
      </View>
    );
  }
  if (isError || !region) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.message}>{isError ? errorMessage(error) : 'No businesses on the map yet.'}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView style={styles.map} initialRegion={region} onPress={() => setSelectedId(null)}>
        {pins.map((b) => (
          <Marker
            key={b.id}
            coordinate={{ latitude: b.latitude, longitude: b.longitude }}
            pinColor={b.id === selectedId ? COLORS.accent : '#e5484d'}
            onPress={(e) => {
              e.stopPropagation(); // don't let this tap also count as a tap on the empty map
              setSelectedId(b.id);
            }}
          />
        ))}
      </MapView>

      {selected && (
        <View style={styles.cardWrap}>
          <BusinessCard business={selected} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  map: { flex: 1 },
  cardWrap: { position: 'absolute', left: 16, right: 16, bottom: 16 },
  message: { color: COLORS.muted, fontSize: 15, textAlign: 'center' },
});
