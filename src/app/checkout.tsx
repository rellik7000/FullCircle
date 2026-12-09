import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import PrimaryButton from '@/components/primary-button';
import TimeSlotPicker from '@/components/time-slot-picker';
import { COLORS } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useCart } from '@/context/cart-context';
import { errorMessage } from '@/lib/api';
import { useBusiness, usePlaceOrder } from '@/lib/queries';
import { formatFullDay, formatPrice, formatTime, nextDays, pickupSlots } from '@/utils/helpers';

type Confirmation = { orderNumber: number; businessName: string; pickupAt: Date; totalCents: number; name: string };

export default function CheckoutScreen() {
  const router = useRouter();
  const { lines, businessId, subtotalCents, clear } = useCart();
  const { signedIn, loading: authLoading } = useAuth();
  const { data: business, isLoading: businessLoading } = useBusiness(businessId);
  const placeOrder = usePlaceOrder();

  const days = useMemo(() => nextDays(7), []);
  const [dayIndex, setDayIndex] = useState(0);
  const [slot, setSlot] = useState<Date | null>(null);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0); // bump to recompute time slots after an error
  const [done, setDone] = useState<Confirmation | null>(null);

  const slots = useMemo(
    () => (business ? pickupSlots(days[dayIndex], business.hours, business.prepMinutes) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [business, days, dayIndex, refresh],
  );

  // ---- Confirmation (shown after the order is saved) ----
  if (done) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.title}>Order #{done.orderNumber} placed</Text>
        <Text style={styles.body}>
          {done.name}, your order from {done.businessName} will be ready for pickup on {formatFullDay(done.pickupAt)} at{' '}
          {formatTime(done.pickupAt)}.
        </Text>
        <Text style={styles.body}>Pay at pickup: {formatPrice(done.totalCents)}</Text>
        <PrimaryButton label="View my orders" onPress={() => router.replace('/orders')} />
        <PrimaryButton label="Back to home" variant="secondary" onPress={() => router.replace('/')} />
      </View>
    );
  }

  if (authLoading || (!!businessId && businessLoading)) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color={COLORS.accent} />
      </View>
    );
  }

  if (!signedIn) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.title}>Sign in to place your order</Text>
        <Text style={styles.body}>Your cart will be waiting for you.</Text>
        <PrimaryButton label="Sign in" onPress={() => router.push('/sign-in')} />
      </View>
    );
  }

  if (!business || lines.length === 0) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.title}>Nothing to check out</Text>
        <PrimaryButton label="Browse local businesses" onPress={() => router.replace('/')} />
      </View>
    );
  }

  const canPlace = slot !== null && name.trim().length > 0 && business.acceptingOrders && !placeOrder.isPending;

  const submit = async () => {
    if (!slot || !canPlace) return;
    setError(null);
    try {
      const order = await placeOrder.mutateAsync({
        businessId: business.id,
        pickupAt: slot,
        customerName: name.trim(),
        note: note.trim() || null,
        items: lines.map((l) => ({ menuItemId: l.item.id, quantity: l.qty })),
      });
      // Save what the confirmation needs BEFORE clearing the cart.
      setDone({
        orderNumber: order.orderNumber,
        businessName: business.name,
        pickupAt: order.pickupAt,
        totalCents: order.subtotalCents,
        name: name.trim(),
      });
      clear();
    } catch (e) {
      setError(errorMessage(e));
      setSlot(null);
      setRefresh((n) => n + 1);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Pickup at {business.name}</Text>
      {!business.acceptingOrders && (
        <Text style={styles.error}>This business is not taking orders right now. Please try again later.</Text>
      )}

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
        maxLength={80}
        style={styles.input}
      />

      <Text style={styles.section}>Note for the kitchen (optional)</Text>
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder="Allergies or special requests"
        placeholderTextColor={COLORS.muted}
        maxLength={300}
        multiline
        style={[styles.input, styles.noteInput]}
      />

      <Text style={styles.section}>Order summary</Text>
      {lines.map((l) => (
        <View key={l.item.id} style={styles.summaryRow}>
          <Text style={styles.body}>
            {l.qty} x {l.item.name}
          </Text>
          <Text style={styles.body}>{formatPrice(l.item.priceCents * l.qty)}</Text>
        </View>
      ))}
      <View style={styles.summaryRow}>
        <Text style={styles.total}>Subtotal</Text>
        <Text style={styles.total}>{formatPrice(subtotalCents)}</Text>
      </View>
      <Text style={styles.muted}>You pay at the counter when you pick up. The business confirms the final total.</Text>

      {error && <Text style={styles.error}>{error}</Text>}
      <PrimaryButton label="Place pickup order" onPress={submit} loading={placeOrder.isPending} disabled={!canPlace} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, gap: 12, paddingBottom: 40 },
  center: { alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  title: { color: COLORS.text, fontSize: 22, fontWeight: '700' },
  section: { color: COLORS.text, fontSize: 16, fontWeight: '700', marginTop: 12 },
  body: { color: COLORS.text, fontSize: 15 },
  muted: { color: COLORS.muted, fontSize: 13 },
  total: { color: COLORS.text, fontSize: 16, fontWeight: '700' },
  error: { color: COLORS.danger, fontSize: 14 },
  input: { backgroundColor: COLORS.surface, color: COLORS.text, borderRadius: 12, padding: 14, fontSize: 16 },
  noteInput: { minHeight: 70, textAlignVertical: 'top' },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between' },
});
