import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { PhaseNotification } from '@/src/domain/player/notifications';

const CHANNEL = 'rutina';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

let queue: Promise<void> = Promise.resolve();
let generation = 0;

function enqueue(task: () => Promise<unknown>): Promise<void> {
  queue = queue
    .then(async () => {
      await task();
    })
    .catch((error: unknown) => console.warn('No se pudieron programar las notificaciones', error));
  return queue;
}

export async function requestNotificationPermission(): Promise<void> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Cambios de fase',
        importance: Notifications.AndroidImportance.HIGH,
      });
    }
    const current = await Notifications.getPermissionsAsync();
    if (!current.granted && current.canAskAgain) await Notifications.requestPermissionsAsync();
  } catch (error) {
    console.warn('No se pudo pedir permiso de notificaciones', error);
  }
}

export function schedulePhaseNotifications(
  planned: PhaseNotification[],
  sound: boolean,
): Promise<void> {
  const current = ++generation;
  return enqueue(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (current !== generation) return;
    await Promise.all(
      planned.map(({ at, title, body }) =>
        Notifications.scheduleNotificationAsync({
          content: { title, body, sound },
          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.DATE,
            date: at,
            channelId: CHANNEL,
          },
        }),
      ),
    );
  });
}

export function cancelPhaseNotifications(): Promise<void> {
  generation += 1;
  return enqueue(async () => {
    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.dismissAllNotificationsAsync();
  });
}
