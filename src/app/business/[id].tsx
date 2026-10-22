import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';

import QtyStepper from '@/components/qty-stepper';
import { COLORS } from '@/constants/theme';
import { useCart } from '@/context/cart-context';
import { BUSINESSES, MenuItem } from '@/data/businesses';
import { formatHour, formatPrice } from '@/utils/helpers';

export default function BusinessScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { lines, businessId, count, subtotal, addItem, decrement } = useCart();

  const business = BUSINESSES.find((b) => b.id === id);
  if (!business) {
    return (
      <View style={styles.container}>
        <Text style={styles.name}>Business not found</Text>
      </View>
    );
  }

  const grouped: Record<string, MenuItem[]> = {};
  for (const item of business.menu) {
    if (!grouped[item.category]) grouped[item.category] = [];
    grouped[item.category].push(item);
  }
  const sections = Object.entries(grouped).map(([title, data]) => ({ title, data }));

  const qtyOf = (itemId: string) => lines.find((l) => l.item.id === itemId)?.qty ?? 0;
  const showBar = businessId === business.id && count > 0;

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: business.name }} />
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingBottom: showBar ? 96 : 24 }}
        ListHeaderComponent={
          <View>
            <Image source={{ uri: business.image }} style={styles.hero} contentFit="cover" />
            <View style={styles.info}>
              <Text style={styles.name}>{business.name}</Text>
              <Text style={styles.muted}>
                {business.cuisine}, ★ {business.rating.toFixed(1)}
              </Text>
              <Text style={styles.muted}>
                Pickup {formatHour(business.hours.open)} to {formatHour(business.hours.close)}
              </Text>
            </View>
          </View>
        }
        renderSectionHeader={({ section }) => <Text style={styles.section}>{section.title}</Text>}
        renderItem={({ item }) => {
          const qty = qtyOf(item.id);
          return (
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.muted}>{item.description}</Text>
                <Text style={styles.price}>{formatPrice(item.price)}</Text>
              </View>
              {qty === 0 ? (
                <Pressable style={styles.addBtn} onPress={() => addItem(business.id, item)}>
                  <Text style={styles.addText}>Add</Text>
                </Pressable>
              ) : (
                <QtyStepper qty={qty} onAdd={() => addItem(business.id, item)} onRemove={() => decrement(item.id)} />
              )}
            </View>
          );
        }}
      />

      {showBar && (
        <Pressable style={styles.cartBar} onPress={() => router.push('/cart')}>
          <Text style={styles.cartBarText}>View cart ({count})</Text>
          <Text style={styles.cartBarText}>{formatPrice(subtotal)}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  hero: { width: '100%', height: 200 },
  info: { padding: 16, gap: 4 },
  name: { color: COLORS.text, fontSize: 24, fontWeight: '700' },
  muted: { color: COLORS.muted, fontSize: 13 },
  section: { color: COLORS.text, fontSize: 18, fontWeight: '700', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.surface },
  rowText: { flex: 1, gap: 4 },
  itemName: { color: COLORS.text, fontSize: 16, fontWeight: '600' },
  price: { color: COLORS.text, fontSize: 14 },
  addBtn: { backgroundColor: COLORS.accent, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 8 },
  addText: { color: COLORS.onAccent, fontWeight: '700' },
  cartBar: { position: 'absolute', left: 16, right: 16, bottom: 24, backgroundColor: COLORS.accent, borderRadius: 14, padding: 16, flexDirection: 'row', justifyContent: 'space-between' },
  cartBarText: { color: COLORS.onAccent, fontSize: 16, fontWeight: '700' },
});
