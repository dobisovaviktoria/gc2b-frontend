import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { Location, DatePipe } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { environment } from '../../../../environments/environment';
import { UserService } from '../../../core/user.service';
import { HttpClient } from '@angular/common/http';
import { ReportModalComponent } from '../report/report-modal.component';
import { StompService } from '../../../core/stomp.service';
import { NotificationService } from '../../../core/notification.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-header',
  imports: [RouterLink, RouterLinkActive, NgIcon, ReportModalComponent, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './header.component.html',
  standalone: true,
})
export class HeaderComponent {
  readonly showBack = input(false);
  readonly isMenuOpen = signal(false);
  readonly showReportModal = signal(false);
  readonly showNotifications = signal(false);

  private readonly location = inject(Location);
  private readonly userService = inject(UserService);
  private readonly http = inject(HttpClient);
  private readonly stompService = inject(StompService);
  private readonly notificationService = inject(NotificationService);

  readonly isAdmin = this.userService.isAdmin;
  readonly currentUser = this.userService.currentUser;
  readonly notifications = this.notificationService.notifications;
  readonly unreadCount = this.notificationService.unreadCount;

  constructor() {
    this.notificationService.load();

    this.stompService
      .watchUser('/queue/notifications')
      .pipe(takeUntilDestroyed())
      .subscribe((msg) => {
        const data = JSON.parse(msg.body);
        this.notificationService.addNew(data);
      });
  }

  goBack(): void {
    this.location.back();
  }

  onSignOut(): void {
    this.http
      .post<{ logoutUrl: string }>(
        `${environment.apiUrl}/logout`,
        {},
        {
          withCredentials: true,
        },
      )
      .subscribe({
        next: (res) => (window.location.href = res.logoutUrl),
        error: () => (window.location.href = '/login'),
      });
  }

  toggleNotifications(): void {
    this.showNotifications.update((v) => !v);
  }

  markAsRead(id: number): void {
    this.notificationService.markAsRead(id);
  }

  markAllAsRead(): void {
    this.notificationService.markAllAsRead();
  }
}
