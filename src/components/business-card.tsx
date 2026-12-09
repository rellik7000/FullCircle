import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS } from '@/constants/theme';
import { businessImage } from '@/lib/images';
import type { BusinessSummary } from '@/lib/types';
import { hoursLabel } from '@/utils/helpers';

export default function BusinessCard({ business }: { business: BusinessSummary }) {
  return (
    <Link href={{ pathname: '/business/[id]', params: { id: business.id } }} asChild>
      <Pressable style={styles.card}>
        <Image source={businessImage(business)} style={styles.image} contentFit="cover" />
        <View style={styles.info}>
          <Text style={styles.name}>{business.name}</Text>
          <Text style={styles.meta}>{business.cuisine}</Text>
          <Text style={styles.meta}>
            Ready in about {business.prepMinutes} min. {hoursLabel(business.hours)}
          </Text>
          {!business.acceptingOrders && <Text style={styles.paused}>Not taking orders right now</Text>}
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: COLORS.surface, borderRadius: 16, overflow: 'hidden' },
  image: { width: '100%', height: 160, backgroundColor: COLORS.bg },
  info: { padding: 14, gap: 4 },
  name: { color: COLORS.text, fontSize: 18, fontWeight: '700' },
  meta: { color: COLORS.muted, fontSize: 13 },
  paused: { color: COLORS.danger, fontSize: 13, fontWeight: '600' },
});
