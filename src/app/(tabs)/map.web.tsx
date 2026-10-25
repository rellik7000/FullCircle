import { StyleSheet, Text, View } from 'react-native';

import { COLORS } from '@/constants/theme';

export default function MapScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>
        The map works in the iOS and Android app. Open the project in Expo Go on your phone to see it.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, alignItems: 'center', justifyContent: 'center', padding: 24 },
  text: { color: COLORS.text, fontSize: 16, textAlign: 'center' },
});
