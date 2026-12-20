import { describe, expect, it, vi, beforeEach } from 'vitest';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';
import { isValidReminderTime, notificationService } from '@/services/notificationService';

vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    createChannel: vi.fn().mockResolvedValue(undefined),
    schedule: vi.fn().mockResolvedValue(undefined),
    cancel: vi.fn().mockResolvedValue(undefined),
    getPending: vi.fn().mockResolvedValue({ notifications: [] }),
  },
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: vi.fn(),
    getPlatform: vi.fn().mockReturnValue('android'),
  },
}));

describe('notificationService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(Capacitor.getPlatform).mockReturnValue('android');
    vi.mocked(LocalNotifications.getPending).mockResolvedValue({ notifications: [] });
  });

  it('validates HH:mm reminder times strictly', () => {
    expect(isValidReminderTime('08:30')).toBe(true);
    expect(isValidReminderTime('23:59')).toBe(true);
    expect(isValidReminderTime('24:00')).toBe(false);
    expect(isValidReminderTime('12:60')).toBe(false);
    expect(isValidReminderTime('8:30')).toBe(false);
  });

  it('does nothing when platform is not native', async () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(false);

    await notificationService.scheduleHabitNotifications({
      id: 1,
      title: 'Beber água',
      week_days: [1],
      reminders: [{ week_day: 1, time: '08:00' }],
    });

    expect(LocalNotifications.schedule).not.toHaveBeenCalled();
    expect(LocalNotifications.cancel).not.toHaveBeenCalled();
  });

  it('skips Android channel creation on iOS', async () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    vi.mocked(Capacitor.getPlatform).mockReturnValue('ios');

    await notificationService.scheduleHabitNotifications({
      id: 1,
      title: 'Ler 10 páginas',
      week_days: [1],
      reminders: [{ week_day: 1, time: '20:00' }],
    });

    expect(LocalNotifications.createChannel).not.toHaveBeenCalled();
    expect(LocalNotifications.schedule).toHaveBeenCalledTimes(1);
  });

  it('schedules multiple notifications per day and per-day times with unique ids', async () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);

    await notificationService.scheduleHabitNotifications({
      id: 5,
      title: 'Beber 2L de água',
      week_days: [0, 3], // Sunday (0) and Wednesday (3)
      reminders: [
        { week_day: 0, time: '07:30' },
        { week_day: 0, time: '14:00' },
        { week_day: 3, time: '09:15' },
        { week_day: 3, time: '99:99' }, // inválido deve ser ignorado
      ],
    });

    expect(LocalNotifications.createChannel).toHaveBeenCalled();
    expect(LocalNotifications.schedule).toHaveBeenCalledTimes(1);

    const callArgs = vi.mocked(LocalNotifications.schedule).mock.calls[0][0];
    expect(callArgs.notifications).toHaveLength(3);

    const ids = callArgs.notifications.map((n) => n.id);
    expect(new Set(ids).size).toBe(3);

    expect(callArgs.notifications[0].schedule?.on?.weekday).toBe(1); // Sunday -> 1
    expect(callArgs.notifications[0].schedule?.on?.hour).toBe(7);
    expect(callArgs.notifications[0].schedule?.on?.minute).toBe(30);
    expect(callArgs.notifications[0].extra?.habitId).toBe(5);
    expect(callArgs.notifications[0].smallIcon).toBe('ic_stat_habitus');
    expect(callArgs.notifications[0].largeIcon).toBe('ic_notification_large');

    expect(callArgs.notifications[1].schedule?.on?.weekday).toBe(1);
    expect(callArgs.notifications[1].schedule?.on?.hour).toBe(14);
    expect(callArgs.notifications[1].schedule?.on?.minute).toBe(0);

    expect(callArgs.notifications[2].schedule?.on?.weekday).toBe(4); // Wednesday -> 4
    expect(callArgs.notifications[2].schedule?.on?.hour).toBe(9);
    expect(callArgs.notifications[2].schedule?.on?.minute).toBe(15);
  });

  it('cancels only pending notifications matching habitId', async () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    vi.mocked(LocalNotifications.getPending).mockResolvedValue({
      notifications: [
        { id: 101, title: '', body: '', extra: { habitId: 2 } },
        { id: 102, title: '', body: '', extra: { habitId: 2 } },
        { id: 201, title: '', body: '', extra: { habitId: 9 } },
      ],
    });

    await notificationService.cancelHabitNotifications(2);

    expect(LocalNotifications.cancel).toHaveBeenCalledWith({
      notifications: [{ id: 101 }, { id: 102 }],
    });
  });

  it('reschedules all notifications once without redundant per-habit cancels', async () => {
    vi.mocked(Capacitor.isNativePlatform).mockReturnValue(true);
    vi.mocked(LocalNotifications.getPending).mockResolvedValue({
      notifications: [{ id: 99, title: '', body: '' }],
    });

    await notificationService.rescheduleAllNotifications([
      { id: 1, title: 'Treinar', week_days: [1], reminders: [{ week_day: 1, time: '18:00' }] },
      { id: 2, title: 'Meditar', week_days: [2], reminders: [{ week_day: 2, time: '07:00' }] },
    ]);

    expect(LocalNotifications.getPending).toHaveBeenCalledTimes(1);
    expect(LocalNotifications.cancel).toHaveBeenCalledTimes(1);
    expect(LocalNotifications.cancel).toHaveBeenCalledWith({
      notifications: [{ id: 99, title: '', body: '' }],
    });
    expect(LocalNotifications.schedule).toHaveBeenCalledTimes(2);
  });
});
