import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS } from '@/constants/theme';
import { Business } from '@/data/businesses';
import { formatHour } from '@/utils/helpers';

export default function BusinessCard({ business }: { business: Business }) {
  return (
    <Link href={{ pathname: '/business/[id]', params: { id: business.id } }} asChild>
      <Pressable style={styles.card}>
        <Image source={{ uri: business.image }} style={styles.image} contentFit="cover" />
        <View style={styles.info}>
          <View style={styles.titleRow}>
            <Text style={styles.name}>{business.name}</Text>
            <Text style={styles.rating}>★ {business.rating.toFixed(1)}</Text>
          </View>
          <Text style={styles.meta}>{business.cuisine}</Text>
          <Text style={styles.meta}>
            Ready in about {business.prepMinutes} min. Open {formatHour(business.hours.open)} to{' '}
            {formatHour(business.hours.close)}
          </Text>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: COLORS.surface, borderRadius: 16, overflow: 'hidden' },
  image: { width: '100%', height: 160 },
  info: { padding: 14, gap: 4 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between' },
  name: { color: COLORS.text, fontSize: 18, fontWeight: '700' },
  rating: { color: COLORS.accent, fontSize: 14, fontWeight: '600' },
  meta: { color: COLORS.muted, fontSize: 13 },
});
