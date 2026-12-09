import { ScrollView, StyleSheet, Text, View } from 'react-native';

import Chip from '@/components/chip';
import { COLORS } from '@/constants/theme';
import { formatDay, formatTime } from '@/utils/helpers';

type Props = {
  days: Date[];
  dayIndex: number;
  onDayChange: (index: number) => void;
  slots: Date[];
  selected: Date | null;
  onSelect: (slot: Date) => void;
};

export default function TimeSlotPicker({ days, dayIndex, onDayChange, slots, selected, onSelect }: Props) {
  return (
    <View style={styles.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.days}>
        {days.map((d, i) => (
          <Chip key={d.getTime()} label={formatDay(d, i)} active={i === dayIndex} onPress={() => onDayChange(i)} />
        ))}
      </ScrollView>

      {slots.length === 0 ? (
        <Text style={styles.empty}>Closed, or no pickup times left on this day. Choose another date.</Text>
      ) : (
        <View style={styles.grid}>
          {slots.map((s) => (
            <Chip
              key={s.getTime()}
              label={formatTime(s)}
              active={selected?.getTime() === s.getTime()}
              onPress={() => onSelect(s)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 16 },
  days: { gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  empty: { color: COLORS.muted, fontSize: 14 },
});
