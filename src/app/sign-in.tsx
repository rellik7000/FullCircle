import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput } from 'react-native';

import PrimaryButton from '@/components/primary-button';
import { COLORS } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { supabase } from '@/lib/supabase';

type Notice = { text: string; error: boolean };

export default function SignInScreen() {
  const { mode: startMode } = useLocalSearchParams<{ mode?: string }>();
  const { needsCode, signOut } = useAuth();

  const [mode, setMode] = useState<'sign-in' | 'sign-up'>(startMode === 'sign-up' ? 'sign-up' : 'sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  // No need to close this screen by hand: once sign-in is complete (including the code step),
  // the guards in app/_layout.tsx remove it and show the app.

  const submitCredentials = async () => {
    setBusy(true);
    setNotice(null);
    const credentials = { email: email.trim(), password };
    const { data, error } =
      mode === 'sign-in'
        ? await supabase.auth.signInWithPassword(credentials)
        : await supabase.auth.signUp(credentials);
    setBusy(false);

    if (error) {
      setNotice({ text: error.message, error: true });
    } else if (mode === 'sign-up' && !data.session) {
      setNotice({ text: 'Check your email to confirm your account, then sign in.', error: false });
      setMode('sign-in');
    }
    // On success with a session, AuthProvider updates and this screen reacts on its own.
  };

  const submitCode = async () => {
    setBusy(true);
    setNotice(null);
    const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
    const factor = factors?.totp[0]; // verified authenticator-app factors only
    if (listError || !factor) {
      setBusy(false);
      setNotice({ text: listError?.message ?? 'No authenticator app is set up for this account.', error: true });
      return;
    }
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.trim() });
    setBusy(false);
    if (error) setNotice({ text: error.message, error: true });
  };

  if (needsCode) {
    return (
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Enter your 6-digit code</Text>
        <Text style={styles.sub}>
          Open your authenticator app (such as Google Authenticator) and type the current code for this account.
        </Text>
        <TextInput
          value={code}
          onChangeText={setCode}
          placeholder="123456"
          placeholderTextColor={COLORS.muted}
          keyboardType="number-pad"
          maxLength={6}
          style={[styles.input, styles.codeInput]}
        />
        {notice && <Text style={notice.error ? styles.error : styles.info}>{notice.text}</Text>}
        <PrimaryButton label="Verify" onPress={submitCode} loading={busy} disabled={code.trim().length !== 6} />
        <PrimaryButton label="Use a different account" variant="secondary" onPress={signOut} />
      </ScrollView>
    );
  }

  const isSignIn = mode === 'sign-in';
  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>{isSignIn ? 'Welcome back' : 'Create your account'}</Text>
      <Text style={styles.sub}>
        {isSignIn ? 'Sign in to place pickup orders.' : 'Sign up to order ahead from local favorites.'}
      </Text>

      <TextInput
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        placeholderTextColor={COLORS.muted}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        style={styles.input}
      />
      <TextInput
        value={password}
        onChangeText={setPassword}
        placeholder="Password"
        placeholderTextColor={COLORS.muted}
        secureTextEntry
        autoCapitalize="none"
        autoComplete={isSignIn ? 'current-password' : 'new-password'}
        style={styles.input}
      />

      {notice && <Text style={notice.error ? styles.error : styles.info}>{notice.text}</Text>}

      <PrimaryButton
        label={isSignIn ? 'Sign in' : 'Create account'}
        onPress={submitCredentials}
        loading={busy}
        disabled={!email.trim() || !password}
      />
      <PrimaryButton
        label={isSignIn ? 'New here? Create an account' : 'Already have an account? Sign in'}
        variant="secondary"
        onPress={() => {
          setMode(isSignIn ? 'sign-up' : 'sign-in');
          setNotice(null);
        }}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, backgroundColor: COLORS.bg, padding: 20, gap: 14 },
  title: { color: COLORS.text, fontSize: 26, fontWeight: '700' },
  sub: { color: COLORS.muted, fontSize: 15 },
  input: { backgroundColor: COLORS.surface, color: COLORS.text, borderRadius: 12, padding: 14, fontSize: 16 },
  codeInput: { fontSize: 24, letterSpacing: 8, textAlign: 'center' },
  error: { color: COLORS.danger, fontSize: 14 },
  info: { color: COLORS.accent, fontSize: 14 },
});
