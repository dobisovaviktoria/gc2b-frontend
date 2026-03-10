// src/app/app.component.ts
import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { RouterOutlet, Router } from '@angular/router';
import { UserService } from './core/user.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  template: `
    <router-outlet/>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true
})
export class App implements OnInit {
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    const user = this.userService.currentUser();

    if (user) {
      if (this.userService.needsPersonalDetails()) {
        this.router.navigate(['/personal-details']);
      } else if (!this.userService.isApproved()) {
        this.router.navigate(['/login'], {
          queryParams: { message: 'pending_approval' }
        });
      }
    }
  }
}
