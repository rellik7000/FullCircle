import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import BusinessCard from '@/components/business-card';
import { COLORS } from '@/constants/theme';
import { BUSINESSES } from '@/data/businesses';

// Choose a center point and zoom level that fits every business on screen.
function startingRegion() {
  const lats = BUSINESSES.map((b) => b.latitude);
  const lngs = BUSINESSES.map((b) => b.longitude);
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

const START = startingRegion();

export default function MapScreen() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = BUSINESSES.find((b) => b.id === selectedId);

  return (
    <View style={styles.container}>
      <MapView style={styles.map} initialRegion={START} onPress={() => setSelectedId(null)}>
        {BUSINESSES.map((b) => (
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
  map: { flex: 1 },
  cardWrap: { position: 'absolute', left: 16, right: 16, bottom: 16 },
});
