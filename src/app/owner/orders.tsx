import { useMemo } from 'react';
import { ActivityIndicator, Alert, RefreshControl, SectionList, StyleSheet, Switch, Text, View } from 'react-native';

import PrimaryButton from '@/components/primary-button';
import { COLORS } from '@/constants/theme';
import { errorMessage } from '@/lib/api';
import { isActive, NEXT_STEP, STATUS_LABEL } from '@/lib/order-status';
import { useMyBusiness, useOwnerOrders, useSetAcceptingOrders, useUpdateOrderStatus } from '@/lib/queries';
import type { Order } from '@/lib/types';
import { formatFullDay, formatPrice, formatTime } from '@/utils/helpers';

export default function OwnerOrdersScreen() {
  const { data: business, isLoading: businessLoading } = useMyBusiness();
  const { data: orders, isLoading, isError, error, refetch, isRefetching } = useOwnerOrders(business?.id);
  const update = useUpdateOrderStatus();
  const pause = useSetAcceptingOrders();
  const busyId = update.isPending ? update.variables?.orderId : null;

  const sections = useMemo(() => {
    const list = orders ?? [];
    const active = list.filter((o) => isActive(o.status)).sort((a, b) => a.pickupAt.getTime() - b.pickupAt.getTime());
    const finished = list.filter((o) => !isActive(o.status));
    return [
      { title: `Active orders (${active.length})`, data: active },
      { title: 'Completed and cancelled', data: finished },
    ];
  }, [orders]);

  const report = (e: unknown) => Alert.alert('Could not update', errorMessage(e));

  const confirmCancel = (o: Order) =>
    Alert.alert('Cancel this order?', `Order #${o.orderNumber} for ${o.customerName}. The customer will see it as cancelled.`, [
      { text: 'Keep order', style: 'cancel' },
      {
        text: 'Cancel order',
        style: 'destructive',
        onPress: () => update.mutate({ orderId: o.id, status: 'cancelled' }, { onError: report }),
      },
    ]);

  if (businessLoading || (!!business && isLoading)) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color={COLORS.accent} />
      </View>
    );
  }

  if (!business) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.title}>No business linked to this account</Text>
        <Text style={styles.muted}>Contact support to get your business set up.</Text>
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
    <SectionList
      style={styles.container}
      contentContainerStyle={styles.list}
      sections={sections}
      keyExtractor={(o) => o.id}
      stickySectionHeadersEnabled={false}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => {
          refetch();
        }} tintColor={COLORS.accent} />}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={styles.title}>{business.name}</Text>
          <View style={styles.switchRow}>
            <View style={styles.switchText}>
              <Text style={styles.body}>Accepting new orders</Text>
              <Text style={styles.muted}>Turn off to pause. Customers will see that you are not taking orders.</Text>
            </View>
            <Switch
              value={business.acceptingOrders}
              onValueChange={(value) => pause.mutate({ businessId: business.id, value }, { onError: report })}
              trackColor={{ true: COLORS.accent, false: COLORS.surface }}
            />
          </View>
          <Text style={styles.muted}>This screen refreshes every few seconds while it is open.</Text>
        </View>
      }
      renderSectionHeader={({ section }) => <Text style={styles.section}>{section.title}</Text>}
      renderSectionFooter={({ section }) =>
        section.data.length === 0 ? <Text style={styles.empty}>Nothing here yet.</Text> : null
      }
      renderItem={({ item: o }) => {
        const next = NEXT_STEP[o.status];
        return (
          <View style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.cardTitle}>
                #{o.orderNumber} {o.customerName}
              </Text>
              <Text style={styles.status}>{STATUS_LABEL[o.status]}</Text>
            </View>
            <Text style={styles.body}>
              Pickup {formatFullDay(o.pickupAt)} at {formatTime(o.pickupAt)}
            </Text>
            {o.items.map((i, idx) => (
              <Text key={idx} style={styles.body}>
                {i.quantity} x {i.name}
              </Text>
            ))}
            {o.note ? <Text style={styles.note}>Note: {o.note}</Text> : null}
            <Text style={styles.body}>Total {formatPrice(o.subtotalCents)} (collect at pickup)</Text>
            {next && (
              <PrimaryButton
                label={next.label}
                loading={busyId === o.id}
                onPress={() => update.mutate({ orderId: o.id, status: next.to }, { onError: report })}
              />
            )}
            {isActive(o.status) && (
              <PrimaryButton label="Cancel order" variant="secondary" disabled={busyId === o.id} onPress={() => confirmCancel(o)} />
            )}
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  list: { padding: 16, gap: 12 },
  header: { gap: 10, marginBottom: 8 },
  title: { color: COLORS.text, fontSize: 22, fontWeight: '700' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: COLORS.surface, borderRadius: 14, padding: 14 },
  switchText: { flex: 1, gap: 2 },
  section: { color: COLORS.text, fontSize: 17, fontWeight: '700', paddingTop: 12, paddingBottom: 4 },
  empty: { color: COLORS.muted, fontSize: 14, paddingBottom: 8 },
  card: { backgroundColor: COLORS.surface, borderRadius: 16, padding: 14, gap: 6, marginBottom: 12 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  cardTitle: { color: COLORS.text, fontSize: 16, fontWeight: '700', flex: 1 },
  status: { color: COLORS.accent, fontSize: 13, fontWeight: '700' },
  body: { color: COLORS.text, fontSize: 14 },
  note: { color: COLORS.accent, fontSize: 14 },
  muted: { color: COLORS.muted, fontSize: 13 },
});
