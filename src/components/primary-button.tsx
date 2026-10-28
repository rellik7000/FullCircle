import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { COLORS } from '@/constants/theme';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'secondary';
};

export default function PrimaryButton({ label, onPress, disabled, loading, variant = 'primary' }: Props) {
  const off = disabled || loading;
  const secondary = variant === 'secondary';
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      style={[styles.btn, secondary && styles.secondary, off && styles.off]}>
      {loading ? (
        <ActivityIndicator color={secondary ? COLORS.text : COLORS.onAccent} />
      ) : (
        <Text style={[styles.label, secondary && styles.labelSecondary]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: { backgroundColor: COLORS.accent, borderRadius: 14, padding: 16, alignItems: 'center' },
  secondary: { backgroundColor: 'transparent', borderWidth: 1, borderColor: COLORS.muted },
  off: { opacity: 0.4 },
  label: { color: COLORS.onAccent, fontSize: 16, fontWeight: '700' },
  labelSecondary: { color: COLORS.text },
});
