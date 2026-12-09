import { Image } from 'expo-image';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, Pressable, SectionList, StyleSheet, Text, View } from 'react-native';

import QtyStepper from '@/components/qty-stepper';
import { COLORS } from '@/constants/theme';
import { useCart } from '@/context/cart-context';
import { errorMessage } from '@/lib/api';
import { businessImage } from '@/lib/images';
import { useBusiness } from '@/lib/queries';
import type { MenuItem } from '@/lib/types';
import { formatPrice, hoursLabel } from '@/utils/helpers';

export default function BusinessScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { lines, businessId, count, subtotalCents, addItem, decrement } = useCart();
  const { data: business, isLoading, isError, error } = useBusiness(id);

  // Group the menu by category, keeping the order the business chose.
  const sections = useMemo(() => {
    const items = [...(business?.menu ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
    const order: string[] = [];
    const byCategory: Record<string, MenuItem[]> = {};
    for (const item of items) {
      if (!byCategory[item.category]) {
        byCategory[item.category] = [];
        order.push(item.category);
      }
      byCategory[item.category].push(item);
    }
    return order.map((title) => ({ title, data: byCategory[title] }));
  }, [business]);

  if (isLoading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color={COLORS.accent} />
      </View>
    );
  }
  if (isError || !business) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.message}>{isError ? errorMessage(error) : 'This business could not be found.'}</Text>
      </View>
    );
  }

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
        ListEmptyComponent={<Text style={styles.message}>This business has not added a menu yet.</Text>}
        ListHeaderComponent={
          <View>
            <Image source={businessImage(business)} style={styles.hero} contentFit="cover" />
            <View style={styles.info}>
              <Text style={styles.name}>{business.name}</Text>
              <Text style={styles.muted}>{business.cuisine}</Text>
              {business.description ? <Text style={styles.muted}>{business.description}</Text> : null}
              {business.address ? <Text style={styles.muted}>{business.address}</Text> : null}
              <Text style={styles.muted}>
                {hoursLabel(business.hours)}. Ready in about {business.prepMinutes} min.
              </Text>
              {!business.acceptingOrders && (
                <Text style={styles.paused}>This business is not taking orders right now.</Text>
              )}
            </View>
          </View>
        }
        renderSectionHeader={({ section }) => <Text style={styles.section}>{section.title}</Text>}
        renderItem={({ item }) => {
          const qty = qtyOf(item.id);
          const canAdd = business.acceptingOrders && item.isAvailable;
          return (
            <View style={styles.row}>
              <View style={styles.rowText}>
                <Text style={styles.itemName}>{item.name}</Text>
                {item.description ? <Text style={styles.muted}>{item.description}</Text> : null}
                <Text style={styles.price}>{formatPrice(item.priceCents)}</Text>
              </View>
              {qty === 0 ? (
                <Pressable
                  style={[styles.addBtn, !canAdd && styles.addBtnOff]}
                  disabled={!canAdd}
                  onPress={() => addItem(business.id, item)}>
                  <Text style={styles.addText}>{item.isAvailable ? 'Add' : 'Sold out'}</Text>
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
          <Text style={styles.cartBarText}>{formatPrice(subtotalCents)}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  message: { color: COLORS.muted, fontSize: 15, textAlign: 'center', padding: 24 },
  hero: { width: '100%', height: 200, backgroundColor: COLORS.surface },
  info: { padding: 16, gap: 4 },
  name: { color: COLORS.text, fontSize: 24, fontWeight: '700' },
  muted: { color: COLORS.muted, fontSize: 13 },
  paused: { color: COLORS.danger, fontSize: 14, fontWeight: '600', marginTop: 4 },
  section: { color: COLORS.text, fontSize: 18, fontWeight: '700', paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: COLORS.surface },
  rowText: { flex: 1, gap: 4 },
  itemName: { color: COLORS.text, fontSize: 16, fontWeight: '600' },
  price: { color: COLORS.text, fontSize: 14 },
  addBtn: { backgroundColor: COLORS.accent, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 8 },
  addBtnOff: { opacity: 0.4 },
  addText: { color: COLORS.onAccent, fontWeight: '700' },
  cartBar: { position: 'absolute', left: 16, right: 16, bottom: 24, backgroundColor: COLORS.accent, borderRadius: 14, padding: 16, flexDirection: 'row', justifyContent: 'space-between' },
  cartBarText: { color: COLORS.onAccent, fontSize: 16, fontWeight: '700' },
});
