import { Pressable, StyleSheet, Text } from 'react-native';

import { COLORS } from '@/constants/theme';

type Props = { label: string; active: boolean; onPress: () => void };

export default function Chip({ label, active, onPress }: Props) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.text, active && styles.textActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: COLORS.surface },
  chipActive: { backgroundColor: COLORS.accent },
  text: { color: COLORS.text, fontSize: 14 },
  textActive: { color: COLORS.onAccent, fontWeight: '600' },
});
