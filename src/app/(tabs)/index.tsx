import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';

import BusinessCard from '@/components/business-card';
import Chip from '@/components/chip';
import PrimaryButton from '@/components/primary-button';
import { COLORS } from '@/constants/theme';
import { errorMessage } from '@/lib/api';
import { useBusinesses } from '@/lib/queries';

export default function Index() {
  const { data, isLoading, isError, error, refetch, isRefetching } = useBusinesses();
  const [cuisine, setCuisine] = useState('All');

  const cuisines = useMemo(() => ['All', ...Array.from(new Set((data ?? []).map((b) => b.cuisine)))], [data]);
  const visible = useMemo(
    () => (data ?? []).filter((b) => cuisine === 'All' || b.cuisine === cuisine),
    [data, cuisine],
  );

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
        <Text style={styles.message}>{errorMessage(error)}</Text>
        <PrimaryButton label="Try again" onPress={() => refetch()} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={visible}
        keyExtractor={(b) => b.id}
        renderItem={({ item }) => <BusinessCard business={item} />}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => {
          refetch();
        }} tintColor={COLORS.accent} />}
        ListEmptyComponent={<Text style={styles.message}>No businesses here yet. Check back soon.</Text>}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.heading}>Order ahead from local favorites</Text>
            <Text style={styles.sub}>Pick a spot, choose a pickup time, and skip the wait.</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {cuisines.map((c) => (
                <Chip key={c} label={c} active={c === cuisine} onPress={() => setCuisine(c)} />
              ))}
            </ScrollView>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 },
  list: { padding: 16, gap: 16 },
  header: { gap: 8, marginBottom: 4 },
  heading: { color: COLORS.text, fontSize: 24, fontWeight: '700' },
  sub: { color: COLORS.muted, fontSize: 14 },
  chips: { gap: 8, paddingTop: 8 },
  message: { color: COLORS.muted, fontSize: 15, textAlign: 'center' },
});
