import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import TimeSlotPicker from '@/components/time-slot-picker';
import { COLORS } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useCart } from '@/context/cart-context';
import { BUSINESSES } from '@/data/businesses';
import { formatFullDay, formatPrice, formatTime, nextDays, pickupSlots } from '@/utils/helpers';

type PlacedOrder = { businessName: string; name: string; when: Date; total: number };

export default function CheckoutScreen() {
  const router = useRouter();
  const { lines, businessId, subtotal, clear } = useCart();
  const { signedIn, loading: authLoading } = useAuth();
  const business = BUSINESSES.find((b) => b.id === businessId);

  const days = useMemo(() => nextDays(7), []);
  const [dayIndex, setDayIndex] = useState(0);
  const [slot, setSlot] = useState<Date | null>(null);
  const [name, setName] = useState('');
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);

  const slots = useMemo(
    () =>
      business
        ? pickupSlots(days[dayIndex], business.hours.open, business.hours.close, business.prepMinutes)
        : [],
    [business, days, dayIndex],
  );

  if (placed) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.title}>Order placed</Text>
        <Text style={styles.body}>
          {placed.name}, your order from {placed.businessName} will be ready for pickup on{' '}
          {formatFullDay(placed.when)} at {formatTime(placed.when)}.
        </Text>
        <Text style={styles.body}>Total to pay at pickup: {formatPrice(placed.total)}</Text>
        <Pressable style={styles.cta} onPress={() => router.replace('/')}>
          <Text style={styles.ctaText}>Back to home</Text>
        </Pressable>
      </View>
    );
  }

  if (authLoading) return <View style={styles.container} />;

  if (!signedIn) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.title}>Sign in to place your order</Text>
        <Text style={styles.body}>Your cart will be waiting for you.</Text>
        <Pressable style={styles.cta} onPress={() => router.push('/sign-in')}>
          <Text style={styles.ctaText}>Sign in</Text>
        </Pressable>
      </View>
    );
  }

  if (!business || lines.length === 0) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.title}>Nothing to check out</Text>
        <Pressable style={styles.cta} onPress={() => router.replace('/')}>
          <Text style={styles.ctaText}>Browse local businesses</Text>
        </Pressable>
      </View>
    );
  }

  const canPlace = slot !== null && name.trim().length > 0;
  const placeOrder = () => {
    if (!slot || !canPlace) return;
    setPlaced({ businessName: business.name, name: name.trim(), when: slot, total: subtotal });
    clear();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Pickup at {business.name}</Text>

      <Text style={styles.section}>Pickup date and time</Text>
      <TimeSlotPicker
        days={days}
        dayIndex={dayIndex}
        onDayChange={(i) => {
          setDayIndex(i);
          setSlot(null);
        }}
        slots={slots}
        selected={slot}
        onSelect={setSlot}
      />

      <Text style={styles.section}>Name for the order</Text>
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Your name"
        placeholderTextColor={COLORS.muted}
        style={styles.input}
      />

      <Text style={styles.section}>Order summary</Text>
      {lines.map((l) => (
        <View key={l.item.id} style={styles.summaryRow}>
          <Text style={styles.body}>
            {l.qty} x {l.item.name}
          </Text>
          <Text style={styles.body}>{formatPrice(l.item.price * l.qty)}</Text>
        </View>
      ))}
      <View style={styles.summaryRow}>
        <Text style={styles.total}>Subtotal</Text>
        <Text style={styles.total}>{formatPrice(subtotal)}</Text>
      </View>

      <Pressable style={[styles.cta, !canPlace && styles.ctaDisabled]} disabled={!canPlace} onPress={placeOrder}>
        <Text style={styles.ctaText}>Place pickup order</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  center: { alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  title: { color: COLORS.text, fontSize: 22, fontWeight: '700' },
  section: { color: COLORS.text, fontSize: 16, fontWeight: '700', marginTop: 12 },
  body: { color: COLORS.text, fontSize: 15, textAlign: 'left' },
  total: { color: COLORS.text, fontSize: 16, fontWeight: '700' },
  input: { backgroundColor: COLORS.surface, color: COLORS.text, borderRadius: 12, padding: 14, fontSize: 16 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
  cta: { backgroundColor: COLORS.accent, borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 16, alignSelf: 'stretch' },
  ctaDisabled: { opacity: 0.4 },
  ctaText: { color: COLORS.onAccent, fontSize: 16, fontWeight: '700' },
});
