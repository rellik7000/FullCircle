import { Link, useRouter } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import QtyStepper from '@/components/qty-stepper';
import { COLORS } from '@/constants/theme';
import { useCart } from '@/context/cart-context';
import { BUSINESSES } from '@/data/businesses';
import { formatPrice } from '@/utils/helpers';

export default function CartScreen() {
  const router = useRouter();
  const { lines, businessId, subtotal, addItem, decrement } = useCart();
  const business = BUSINESSES.find((b) => b.id === businessId);

  if (!business || lines.length === 0) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.title}>Your cart is empty</Text>
        <Link href="/" style={styles.link}>
          Browse local businesses
        </Link>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Order from {business.name}</Text>
      <FlatList
        data={lines}
        keyExtractor={(l) => l.item.id}
        renderItem={({ item: line }) => (
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.name}>{line.item.name}</Text>
              <Text style={styles.muted}>{formatPrice(line.item.price * line.qty)}</Text>
            </View>
            <QtyStepper
              qty={line.qty}
              onAdd={() => addItem(business.id, line.item)}
              onRemove={() => decrement(line.item.id)}
            />
          </View>
        )}
      />
      <View style={styles.footer}>
        <View style={styles.totalRow}>
          <Text style={styles.name}>Subtotal</Text>
          <Text style={styles.name}>{formatPrice(subtotal)}</Text>
        </View>
        <Pressable style={styles.cta} onPress={() => router.push('/checkout')}>
          <Text style={styles.ctaText}>Choose pickup time</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, padding: 16 },
  center: { alignItems: 'center', justifyContent: 'center', gap: 12 },
  title: { color: COLORS.text, fontSize: 22, fontWeight: '700', marginBottom: 8 },
  link: { color: COLORS.accent, fontSize: 16, textDecorationLine: 'underline' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.surface },
  rowText: { flex: 1, gap: 2 },
  name: { color: COLORS.text, fontSize: 16, fontWeight: '600' },
  muted: { color: COLORS.muted, fontSize: 14 },
  footer: { gap: 12, paddingTop: 12 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  cta: { backgroundColor: COLORS.accent, borderRadius: 14, padding: 16, alignItems: 'center' },
  ctaText: { color: COLORS.onAccent, fontSize: 16, fontWeight: '700' },
});
