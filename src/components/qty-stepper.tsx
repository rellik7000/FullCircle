import { Pressable, StyleSheet, Text, View } from 'react-native';

import { COLORS } from '@/constants/theme';

type Props = { qty: number; onAdd: () => void; onRemove: () => void };

export default function QtyStepper({ qty, onAdd, onRemove }: Props) {
  return (
    <View style={styles.wrap}>
      <Pressable onPress={onRemove} hitSlop={8} style={styles.btn}>
        <Text style={styles.btnText}>−</Text>
      </Pressable>
      <Text style={styles.qty}>{qty}</Text>
      <Pressable onPress={onAdd} hitSlop={8} style={styles.btn}>
        <Text style={styles.btnText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  btn: { width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.accent, alignItems: 'center', justifyContent: 'center' },
  btnText: { color: COLORS.onAccent, fontSize: 18, fontWeight: '700' },
  qty: { color: COLORS.text, fontSize: 16, minWidth: 16, textAlign: 'center' },
});
