import { useRouter } from 'expo-router';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';

import PrimaryButton from '@/components/primary-button';
import { COLORS } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { errorMessage } from '@/lib/api';
import { isActive, STATUS_LABEL } from '@/lib/order-status';
import { useCancelOrder, useMyOrders } from '@/lib/queries';
import type { Order, OrderStatus } from '@/lib/types';
import { formatFullDay, formatPrice, formatTime } from '@/utils/helpers';

function statusColor(status: OrderStatus) {
  if (status === 'ready') return COLORS.success;
  if (status === 'cancelled') return COLORS.danger;
  if (status === 'picked_up') return COLORS.muted;
  return COLORS.accent;
}

export default function OrdersScreen() {
  const router = useRouter();
  const { signedIn, loading } = useAuth();
  const { data, isLoading, isError, error, refetch, isRefetching } = useMyOrders();
  const cancel = useCancelOrder();

  const confirmCancel = (order: Order) =>
    Alert.alert('Cancel this order?', `Order #${order.orderNumber} from ${order.businessName}`, [
      { text: 'Keep order', style: 'cancel' },
      {
        text: 'Cancel order',
        style: 'destructive',
        onPress: () =>
          cancel.mutate(order.id, { onError: (e) => Alert.alert('Could not cancel', errorMessage(e)) }),
      },
    ]);

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color={COLORS.accent} />
      </View>
    );
  }

  if (!signedIn) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.title}>Sign in to see your orders</Text>
        <PrimaryButton label="Sign in or create account" onPress={() => router.push('/sign-in')} />
      </View>
    );
  }

  if (isLoading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color={COLORS.accent} />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.muted}>{errorMessage(error)}</Text>
        <PrimaryButton label="Try again" onPress={() => refetch()} />
      </View>
    );
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.list}
      data={data}
      keyExtractor={(o) => o.id}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => {
          refetch();
        }} tintColor={COLORS.accent} />}
      ListEmptyComponent={<Text style={[styles.muted, styles.centerText]}>No orders yet. Your orders will show up here.</Text>}
      renderItem={({ item: o }) => (
        <View style={styles.card}>
          <View style={styles.cardTop}>
            <Text style={styles.cardTitle}>
              #{o.orderNumber} {o.businessName}
            </Text>
            <Text style={[styles.status, { color: statusColor(o.status) }]}>{STATUS_LABEL[o.status]}</Text>
          </View>
          <Text style={styles.muted}>
            Pickup {formatFullDay(o.pickupAt)} at {formatTime(o.pickupAt)}
          </Text>
          <Text style={styles.body}>{o.items.map((i) => `${i.quantity} x ${i.name}`).join(', ')}</Text>
          {o.note ? <Text style={styles.muted}>Note: {o.note}</Text> : null}
          <Text style={styles.body}>Total {formatPrice(o.subtotalCents)} (pay at pickup)</Text>
          {o.status === 'pending' && (
            <PrimaryButton label="Cancel order" variant="secondary" onPress={() => confirmCancel(o)} />
          )}
          {isActive(o.status) && o.status !== 'pending' && (
            <Text style={styles.muted}>To change or cancel this order, please contact the business.</Text>
          )}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  centerText: { textAlign: 'center', paddingTop: 40 },
  list: { padding: 16, gap: 12 },
  title: { color: COLORS.text, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  card: { backgroundColor: COLORS.surface, borderRadius: 16, padding: 14, gap: 6 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  cardTitle: { color: COLORS.text, fontSize: 16, fontWeight: '700', flex: 1 },
  status: { fontSize: 13, fontWeight: '700' },
  body: { color: COLORS.text, fontSize: 14 },
  muted: { color: COLORS.muted, fontSize: 13 },
});
