import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  it('mantiene el último aviso visible cinco segundos desde que se publica', () => {
    jest.useFakeTimers();
    try {
      const notifications = new NotificationService();
      notifications.saved();
      expect(notifications.message()).toBe('Cambios guardados correctamente.');
      jest.advanceTimersByTime(4000);
      notifications.saved('Segunda actualización guardada.');
      jest.advanceTimersByTime(1000);
      expect(notifications.message()).toBe('Segunda actualización guardada.');
      jest.advanceTimersByTime(4000);
      expect(notifications.message()).toBe('');
    } finally {
      jest.useRealTimers();
    }
  });
});
