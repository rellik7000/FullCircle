import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { COLORS } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/context/auth-context';
import { CartProvider } from '@/context/cart-context';

// Keep the splash screen up until we know whether someone is already signed in.
SplashScreen.preventAutoHideAsync();

function SplashScreenController() {
  const { loading } = useAuth();
  if (!loading) SplashScreen.hide(); // if your Expo version says "hide is not a function", use SplashScreen.hideAsync()
  return null;
}

function RootNavigator() {
  const { signedIn, isGuest } = useAuth();
  const inApp = signedIn || isGuest;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.bg },
        headerTintColor: COLORS.text,
        headerShadowVisible: false,
      }}>
      {/* Not signed in and not a guest: only the welcome screen is reachable. */}
      <Stack.Protected guard={!inApp}>
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
      </Stack.Protected>

      {/* Signed in, or browsing as a guest: the main app. */}
      <Stack.Protected guard={inApp}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="business/[id]" />
        <Stack.Screen name="checkout" options={{ title: 'Pickup details' }} />
      </Stack.Protected>

      {/* Only for fully signed-in users. */}
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="two-factor-setup" options={{ title: 'Two-factor authentication' }} />
      </Stack.Protected>

      {/* Reachable from the welcome screen, and by guests who need to sign in. */}
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" options={{ title: 'Sign in' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <CartProvider>
        <StatusBar style="light" />
        <SplashScreenController />
        <RootNavigator />
      </CartProvider>
    </AuthProvider>
  );
}
