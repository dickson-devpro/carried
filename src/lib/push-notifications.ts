import { Alert, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';

import { supabase } from '@/lib/supabase';

// Controls how a notification behaves if it arrives while the app is already
// open. We don't send anything yet, but this has to be set once, early, or
// the OS silently drops notifications that arrive in the foreground later.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

// Only ever show the soft, in-app ask once per device, no matter how many
// times someone gives their first comfort, declines, or reinstalls the
// question in their head. This key just remembers "we already asked."
const PUSH_PROMPT_KEY = 'push_notification_prompted';

/**
 * A push token is not a password or anything secret — it's more like a
 * mailing address for this one app install on this one phone. Expo's push
 * service uses it to hand a notification off to Apple/Google, who deliver it
 * to the device. We save it on the profiles row so a future daily job can
 * ask "which phones opted into today's morning notification?" and send to
 * exactly those addresses — nothing works without storing this somewhere.
 *
 * Returns null (never throws) if permission was denied, this is a
 * simulator/emulator, or the project isn't set up for push yet — all
 * expected, recoverable situations, not bugs.
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (Platform.OS === 'web') {
    console.log('[push] skipping — web does not use Expo push tokens');
    return null;
  }

  if (!Device.isDevice) {
    console.log('[push] skipping — simulators/emulators cannot receive push tokens');
    return null;
  }

  if (Platform.OS === 'android') {
    // Android requires a "channel" (a category with its own sound/vibration
    // settings) to exist before it will hand out a token or show anything.
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  if (finalStatus !== 'granted') {
    console.log('[push] permission not granted');
    return null;
  }

  // getExpoPushTokenAsync needs to know which EAS project it's requesting a
  // token for. Until `eas init` has been run once for this app, this id
  // doesn't exist yet — that's expected right now, not a bug.
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) {
    console.warn(
      '[push] no EAS projectId configured yet (run `eas init`) — skipping token fetch for now.'
    );
    return null;
  }

  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    console.log('[push] got Expo push token', token);
    return token;
  } catch (err) {
    console.error('[push] getExpoPushTokenAsync failed', err);
    return null;
  }
}

async function savePushToken(userId: string, token: string) {
  const { error } = await supabase.from('profiles').update({ push_token: token }).eq('id', userId);
  if (error) console.error('[push] saving token to profile failed', error);
}

/**
 * The gentle, one-time ask. Call this right after something that means the
 * person is actually engaged (their first hug/heart/care given) — never on
 * first launch, when they're still a total stranger to the app.
 *
 * This shows our OWN plain-language question first, not the OS permission
 * dialog directly, because the OS dialog can only be shown "for real" once —
 * if we burned that on a cold first impression and they tapped Don't Allow,
 * we could never ask again except by sending them into Settings. Asking our
 * own question first means a "not now" costs nothing; we simply try again
 * never, since PUSH_PROMPT_KEY marks it asked either way.
 */
export async function maybeSoftPromptForPush(userId: string) {
  if (Platform.OS === 'web') return;

  const alreadyAsked = await SecureStore.getItemAsync(PUSH_PROMPT_KEY);
  if (alreadyAsked) return;
  await SecureStore.setItemAsync(PUSH_PROMPT_KEY, 'true');

  Alert.alert(
    'One quiet notification a day?',
    "We'll never buzz your phone more than once a day, just a gentle nudge when today's Edition is ready.",
    [
      { text: 'Not now', style: 'cancel' },
      {
        text: 'Yes, notify me',
        onPress: async () => {
          const token = await registerForPushNotificationsAsync();
          if (token) await savePushToken(userId, token);
        },
      },
    ]
  );
}
