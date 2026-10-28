import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import PrimaryButton from '@/components/primary-button';
import { COLORS } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { continueAsGuest } = useAuth();

  return (
    <View style={styles.container}>
      <Image source={{ uri: 'https://picsum.photos/seed/welcome/900/700' }} style={styles.hero} contentFit="cover" />

      <View style={[styles.body, { paddingBottom: insets.bottom + 20 }]}>
        <Text style={styles.title}>Order ahead from local favorites</Text>
        <Text style={styles.sub}>Pick a spot, choose a pickup time, and skip the wait.</Text>

        <View style={styles.actions}>
          <PrimaryButton label="Sign in" onPress={() => router.push('/sign-in')} />
          <PrimaryButton
            label="Create account"
            variant="secondary"
            onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'sign-up' } })}
          />
          <Pressable onPress={continueAsGuest} hitSlop={8}>
            <Text style={styles.guest}>Browse as a guest</Text>
          </Pressable>
        </View>

        <Text style={styles.note}>
          Sign in with your email. You can add an authenticator app (like Google Authenticator) for 2-step
          verification in your account settings.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  hero: { width: '100%', height: '42%', backgroundColor: COLORS.surface },
  body: { flex: 1, padding: 20, gap: 10, justifyContent: 'space-between' },
  title: { color: COLORS.text, fontSize: 28, fontWeight: '700' },
  sub: { color: COLORS.muted, fontSize: 16 },
  actions: { gap: 12, marginTop: 8 },
  guest: { color: COLORS.accent, fontSize: 16, textAlign: 'center', textDecorationLine: 'underline', paddingVertical: 4 },
  note: { color: COLORS.muted, fontSize: 12, textAlign: 'center' },
});
