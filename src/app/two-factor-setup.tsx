import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import PrimaryButton from '@/components/primary-button';
import { COLORS } from '@/constants/theme';
import { supabase } from '@/lib/supabase';

export default function TwoFactorSetupScreen() {
  const router = useRouter();
  const started = useRef(false); // makes sure enrollment starts only once
  const [factorId, setFactorId] = useState<string | null>(null);
  const [secret, setSecret] = useState('');
  const [uri, setUri] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  // When the screen opens, ask Supabase to create a new (not yet verified) authenticator factor.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      // Remove leftovers from an earlier unfinished attempt.
      const { data: existing } = await supabase.auth.mfa.listFactors();
      for (const f of existing?.all ?? []) {
        if (f.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      const { data, error: enrollError } = await supabase.auth.mfa.enroll({ factorType: 'totp' });
      if (enrollError || !data) {
        setError(enrollError?.message ?? 'Could not start setup.');
        return;
      }
      setFactorId(data.id);
      setSecret(data.totp.secret);
      setUri(data.totp.uri);
    })();
  }, []);

  const verify = async () => {
    if (!factorId) return;
    setBusy(true);
    setError(null);
    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
    setBusy(false);
    if (verifyError) setError(verifyError.message);
    else setDone(true);
  };

  const openAuthenticator = async () => {
    try {
      await Linking.openURL(uri);
    } catch {
      setError('No app on this phone opened the link. Copy the setup key instead.');
    }
  };

  if (done) {
    return (
      <View style={[styles.content, styles.center]}>
        <Text style={styles.title}>Two-factor authentication is on</Text>
        <Text style={styles.sub}>From now on, signing in will ask for a 6-digit code from your authenticator app.</Text>
        <PrimaryButton label="Done" onPress={() => router.back()} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Turn on two-factor authentication</Text>

      <Text style={styles.step}>1. Install an authenticator app such as Google Authenticator.</Text>
      <Text style={styles.step}>
        2. Add this account. On another device, scan the QR code. On this phone, copy the setup key or tap the button.
      </Text>

      {uri ? (
        <View style={styles.qrBox}>
          <QRCode value={uri} size={180} />
        </View>
      ) : (
        !error && <ActivityIndicator color={COLORS.accent} />
      )}

      {secret ? (
        <>
          <Text style={styles.label}>Setup key (press and hold to copy)</Text>
          <Text selectable style={styles.secret}>
            {secret}
          </Text>
        </>
      ) : null}
      <PrimaryButton label="Open in authenticator app" variant="secondary" onPress={openAuthenticator} disabled={!uri} />

      <Text style={styles.step}>3. Enter the 6-digit code your app shows.</Text>
      <TextInput
        value={code}
        onChangeText={setCode}
        placeholder="123456"
        placeholderTextColor={COLORS.muted}
        keyboardType="number-pad"
        maxLength={6}
        style={styles.input}
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <PrimaryButton label="Verify and turn on" onPress={verify} loading={busy} disabled={!factorId || code.trim().length !== 6} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, backgroundColor: COLORS.bg, padding: 20, gap: 14 },
  center: { justifyContent: 'center' },
  title: { color: COLORS.text, fontSize: 24, fontWeight: '700' },
  sub: { color: COLORS.muted, fontSize: 15 },
  step: { color: COLORS.text, fontSize: 15 },
  label: { color: COLORS.muted, fontSize: 13 },
  secret: { color: COLORS.accent, fontSize: 16, fontWeight: '600' },
  qrBox: { alignSelf: 'center', backgroundColor: '#ffffff', padding: 12, borderRadius: 12 },
  input: { backgroundColor: COLORS.surface, color: COLORS.text, borderRadius: 12, padding: 14, fontSize: 24, letterSpacing: 8, textAlign: 'center' },
  error: { color: COLORS.danger, fontSize: 14 },
});
