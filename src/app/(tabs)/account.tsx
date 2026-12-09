import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import PrimaryButton from '@/components/primary-button';
import { COLORS } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useMyBusiness } from '@/lib/queries';
import { supabase } from '@/lib/supabase';

export default function AccountScreen() {
  const router = useRouter();
  const { user, signedIn, loading, signOut } = useAuth();
  const { data: myBusiness } = useMyBusiness(); // only has data if this person owns a business
  const [factorId, setFactorId] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  const loadFactors = useCallback(async () => {
    const { data } = await supabase.auth.mfa.listFactors();
    setFactorId(data?.totp[0]?.id ?? null); // first verified authenticator-app factor, if any
    setChecked(true);
  }, []);

  // Runs each time this tab comes into view, so the status is fresh after finishing setup.
  useFocusEffect(
    useCallback(() => {
      if (signedIn) loadFactors();
    }, [signedIn, loadFactors]),
  );

  const turnOff = () => {
    if (!factorId) return;
    Alert.alert('Turn off two-factor authentication?', 'Signing in will only need your password.', [
      { text: 'Keep it on', style: 'cancel' },
      {
        text: 'Turn off',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.auth.mfa.unenroll({ factorId });
          if (error) Alert.alert('Could not turn off', error.message);
          else loadFactors();
        },
      },
    ]);
  };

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
        <Text style={styles.title}>Sign in to order</Text>
        <Text style={styles.muted}>Create an account to place pickup orders and keep it secure.</Text>
        <PrimaryButton label="Sign in or create account" onPress={() => router.push('/sign-in')} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Your account</Text>
      <Text style={styles.muted}>{user?.email}</Text>

      {myBusiness && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{myBusiness.name}</Text>
          <Text style={styles.muted}>You manage this business. See new pickup orders and update their status.</Text>
          <PrimaryButton label="Open incoming orders" onPress={() => router.push('/owner/orders')} />
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Two-factor authentication</Text>
        {!checked ? (
          <ActivityIndicator color={COLORS.accent} />
        ) : factorId ? (
          <>
            <Text style={styles.on}>On. Sign-ins ask for a 6-digit code.</Text>
            <PrimaryButton label="Turn off" variant="secondary" onPress={turnOff} />
          </>
        ) : (
          <>
            <Text style={styles.muted}>Add an authenticator app (like Google Authenticator) for extra protection.</Text>
            <PrimaryButton label="Set up authenticator app" onPress={() => router.push('/two-factor-setup')} />
          </>
        )}
      </View>

      <PrimaryButton label="Sign out" variant="secondary" onPress={signOut} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 20, gap: 14 },
  center: { justifyContent: 'center', alignItems: 'center', padding: 24, gap: 14 },
  title: { color: COLORS.text, fontSize: 24, fontWeight: '700' },
  muted: { color: COLORS.muted, fontSize: 15 },
  card: { backgroundColor: COLORS.surface, borderRadius: 16, padding: 16, gap: 12 },
  cardTitle: { color: COLORS.text, fontSize: 17, fontWeight: '700' },
  on: { color: COLORS.accent, fontSize: 15 },
});
