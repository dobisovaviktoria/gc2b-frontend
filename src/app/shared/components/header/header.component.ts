import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { Location } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { environment } from '../../../../environments/environment';
import { UserService } from '../../../core/user.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink, NgIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './header.component.html',
  standalone: true,
})
export class HeaderComponent {
  readonly showBack = input(false);
  readonly isMenuOpen = signal(false);
  private readonly location = inject(Location);
  private readonly userService = inject(UserService);
  readonly isAdmin = this.userService.isAdmin;
  readonly currentUser = this.userService.currentUser;

  goBack(): void {
    this.location.back();
  }

  onSignOut(): void {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = `${environment.apiUrl}/logout`;
    document.body.appendChild(form);
    form.submit();
  }
}
