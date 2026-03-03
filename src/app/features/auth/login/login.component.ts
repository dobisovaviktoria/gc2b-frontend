import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NgOptimizedImage } from '@angular/common';
import { NgIcon } from '@ng-icons/core';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-login',
  imports: [NgOptimizedImage, NgIcon],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
  readonly isLoading = signal(false);

  onLogin(): void {
    this.isLoading.set(true);
    window.location.href = `${environment.apiUrl}/oauth2/authorization/azure`;
  }
}
