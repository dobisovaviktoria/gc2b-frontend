import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';

export interface AppNotification {
  id: number;
  type: string;
  message: string;
  read: boolean;
  createdAt: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/api/notifications`;

  readonly notifications = signal<AppNotification[]>([]);
  readonly unreadCount = signal(0);

  load(): void {
    this.http.get<AppNotification[]>(this.base, { withCredentials: true }).subscribe({
      next: (list) => {
        this.notifications.set(list);
        this.unreadCount.set(list.filter((n) => !n.read).length);
      },
    });
  }

  markAsRead(id: number): void {
    this.http.put(`${this.base}/${id}/read`, {}, { withCredentials: true }).subscribe({
      next: () => {
        this.notifications.update((list) =>
          list.map((n) => (n.id === id ? { ...n, read: true } : n)),
        );
        this.unreadCount.update((c) => Math.max(0, c - 1));
      },
    });
  }

  markAllAsRead(): void {
    this.http.put(`${this.base}/read-all`, {}, { withCredentials: true }).subscribe({
      next: () => {
        this.notifications.update((list) => list.map((n) => ({ ...n, read: true })));
        this.unreadCount.set(0);
      },
    });
  }

  addNew(notification: { type: string; message: string }): void {
    const newNotif: AppNotification = {
      id: Date.now(),
      type: notification.type,
      message: notification.message,
      read: false,
      createdAt: new Date().toISOString(),
    };
    this.notifications.update((list) => [newNotif, ...list]);
    this.unreadCount.update((c) => c + 1);
  }
}
