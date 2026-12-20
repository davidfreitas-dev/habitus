import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';

export type NotificationPermissionState = 'granted' | 'denied' | 'prompt';

let listenerRegistered = false;
let activeListenerHandle: PluginListenerHandle | null = null;

export function resetNotificationListenerGuardForTests(): void {
  listenerRegistered = false;
  activeListenerHandle = null;
}

export function useNotifications() {
  const isNative = Capacitor.isNativePlatform();

  const getPermissionState = async (): Promise<NotificationPermissionState> => {
    if (!isNative) return 'granted';

    const permissions = await LocalNotifications.checkPermissions();
    if (permissions.display === 'granted') {
      return 'granted';
    }
    if (permissions.display === 'denied') {
      return 'denied';
    }
    return 'prompt';
  };

  const checkPermission = async (): Promise<boolean> => {
    return (await getPermissionState()) === 'granted';
  };

  const requestPermission = async (): Promise<boolean> => {
    if (!isNative) return true;

    let permissions = await LocalNotifications.checkPermissions();

    if (permissions.display === 'granted') {
      return true;
    }

    permissions = await LocalNotifications.requestPermissions();

    return permissions.display === 'granted';
  };

  const listenNotificationActionPerformed = async (
    callback: (habitId?: number | string) => void,
  ): Promise<PluginListenerHandle | null> => {
    if (!isNative) return null;

    if (listenerRegistered && activeListenerHandle) {
      return activeListenerHandle;
    }

    listenerRegistered = true;
    try {
      activeListenerHandle = await LocalNotifications.addListener(
        'localNotificationActionPerformed',
        (action) => {
          const habitId = action.notification.extra?.habitId;
          callback(habitId);
        },
      );
      return activeListenerHandle;
    } catch (error) {
      listenerRegistered = false;
      activeListenerHandle = null;
      throw error;
    }
  };

  const removeNotificationListener = async (): Promise<void> => {
    if (activeListenerHandle) {
      await activeListenerHandle.remove();
      activeListenerHandle = null;
      listenerRegistered = false;
    }
  };

  return {
    getPermissionState,
    checkPermission,
    requestPermission,
    listenNotificationActionPerformed,
    removeNotificationListener,
  };
}
