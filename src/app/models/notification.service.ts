import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly current = signal('');
  readonly message = this.current.asReadonly();
  private timeout: ReturnType<typeof setTimeout> | undefined;

  saved(message = 'Cambios guardados correctamente.'): void {
    this.dismiss();
    this.current.set(message);
    this.timeout = setTimeout(() => this.dismiss(), 5000);
  }

  dismiss(): void {
    clearTimeout(this.timeout);
    this.timeout = undefined;
    this.current.set('');
  }
}
