import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { environment } from '../../../../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FooterComponent, HeaderComponent, NgIcon],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly isLoading = signal(false);
  readonly showPendingMessage = signal(false);
  readonly showSuccessMessage = signal(false);

  ngOnInit() {
    this.route.queryParams.subscribe((params) => {
      if (params['message'] === 'registration_submitted') {
        this.showSuccessMessage.set(true);
        setTimeout(() => this.showSuccessMessage.set(false), 5000);
      }
      if (params['message'] === 'pending_approval') {
        this.showPendingMessage.set(true);
        setTimeout(() => this.showPendingMessage.set(false), 5000);
      }
    });
  }

  onLogin() {
    this.isLoading.set(true);
    window.location.href = `${environment.apiUrl}/oauth2/authorization/azure`;
  }
}
