import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';

import { COLORS } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/context/auth-context';
import { CartProvider } from '@/context/cart-context';

// Keep the splash screen up until we know whether someone is already signed in.
SplashScreen.preventAutoHideAsync();

// One shared cache for everything fetched from the database.
const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30000, retry: 1 } },
});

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
        <Stack.Screen name="owner/orders" options={{ title: 'Incoming orders' }} />
      </Stack.Protected>

      {/* Reachable from the welcome screen, and by guests who need to sign in. */}
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" options={{ title: 'Sign in' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  // Tell React Query when the app comes back to the foreground so it refreshes stale data.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (status: AppStateStatus) => {
      if (Platform.OS !== 'web') focusManager.setFocused(status === 'active');
    });
    return () => sub.remove();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CartProvider>
          <StatusBar style="light" />
          <SplashScreenController />
          <RootNavigator />
        </CartProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
