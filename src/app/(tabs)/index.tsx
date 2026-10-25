import { useMemo, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, View } from 'react-native';

import BusinessCard from '@/components/business-card';
import Chip from '@/components/chip';
import { COLORS } from '@/constants/theme';
import { BUSINESSES } from '@/data/businesses';

const CUISINES = ['All', ...Array.from(new Set(BUSINESSES.map((b) => b.cuisine)))];

export default function Index() {
  const [cuisine, setCuisine] = useState('All');
  const data = useMemo(
    () => (cuisine === 'All' ? BUSINESSES : BUSINESSES.filter((b) => b.cuisine === cuisine)),
    [cuisine],
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={data}
        keyExtractor={(b) => b.id}
        renderItem={({ item }) => <BusinessCard business={item} />}
        contentContainerStyle={styles.list}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.heading}>Order ahead from local favorites</Text>
            <Text style={styles.sub}>Pick a spot, choose a pickup time, and skip the wait.</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
              {CUISINES.map((c) => (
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
  list: { padding: 16, gap: 16 },
  header: { gap: 8, marginBottom: 4 },
  heading: { color: COLORS.text, fontSize: 24, fontWeight: '700' },
  sub: { color: COLORS.muted, fontSize: 14 },
  chips: { gap: 8, paddingTop: 8 },
});
