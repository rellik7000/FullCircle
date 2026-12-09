import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

// Paste your two values between the quotes (Supabase dashboard > Connect button).
// If you leave them empty, the app falls back to the .env file.
const PROJECT_URL = 'https://ezstemlhibxyqsgmzvqe.supabase.co'; // example: 'https://abcdefghijklmnop.supabase.co'
const PUBLISHABLE_KEY = 'sb_publishable_pNjr-cykeH15pAZhxhAS-g_W88C2zaD'; // starts with 'sb_publishable_'

const url = PROJECT_URL || process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const key = PUBLISHABLE_KEY || process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';

// True only when both values are filled in and are not the placeholder text.
export const supabaseConfigured =
  url.startsWith('https://') && key.length > 0 && !/your[-_ ]?(project|key)/i.test(url + key);

if (!supabaseConfigured) {
  console.warn(
    'Supabase is not set up yet. Paste your URL and key at the top of src/lib/supabase.ts. Browsing works, but sign-in will not.',
  );
}

// The one shared connection to your Supabase project.
// AsyncStorage keeps people signed in after they close the app.
export const supabase = createClient(
  supabaseConfigured ? url : 'https://placeholder.supabase.co',
  supabaseConfigured ? key : 'placeholder-key',
  {
    auth: {
      storage: AsyncStorage as any,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);

// Only refresh login tokens while the app is on screen.
AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});