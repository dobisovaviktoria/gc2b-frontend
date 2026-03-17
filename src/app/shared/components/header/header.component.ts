import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { Location } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { environment } from '../../../../environments/environment';
import { UserService } from '../../../core/user.service';
import { HttpClient } from '@angular/common/http';
import { ReportModalComponent } from '../report/report-modal.component';

@Component({
  selector: 'app-header',
  imports: [RouterLink, NgIcon,ReportModalComponent],

  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './header.component.html',
  standalone: true
})
export class HeaderComponent {
  readonly showBack = input(false);
  readonly isMenuOpen = signal(false);
  private readonly location = inject(Location);
  private readonly userService = inject(UserService);
  readonly isAdmin = this.userService.isAdmin;
  readonly currentUser = this.userService.currentUser;
  private readonly http = inject(HttpClient);
  readonly showReportModal = signal(false);


  goBack(): void {
    this.location.back();
  }

  onSignOut(): void {
    this.http.post<{logoutUrl: string}>(`${environment.apiUrl}/logout`, {}, {
      withCredentials: true
    }).subscribe({
      next: (res) => window.location.href = res.logoutUrl,
      error: () => window.location.href = '/login'
    });
  }
}
