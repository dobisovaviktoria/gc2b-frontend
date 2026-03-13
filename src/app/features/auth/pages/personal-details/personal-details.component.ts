import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { NgIcon } from '@ng-icons/core';
import { UserService } from '../../../../core/user.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../../environments/environment';
import { toObservable } from '@angular/core/rxjs-interop';
import { filter, take } from 'rxjs';

@Component({
  selector: 'app-personal-details',
  standalone: true,
  imports: [FooterComponent, HeaderComponent, ReactiveFormsModule, NgIcon],
  templateUrl: './personal-details.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PersonalDetailsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = environment.apiUrl;

  personalForm: FormGroup;
  loading = false;
  error: string | null = null;
  success = false;
  userEmail = '';
  userName = '';

  ngOnInit() {
    toObservable(this.userService.initialized).pipe(
      filter(done => done),
      take(1),
    ).subscribe(() => {
      const currentUser = this.userService.currentUser();
      if (currentUser) {
        this.userEmail = currentUser.email;
        this.userName = currentUser.name || '';

        const nameParts = this.userName.split(' ');
        this.personalForm.patchValue({
          firstName: nameParts[0] || '',
          lastName: nameParts.slice(1).join(' ') || '',
          email: this.userEmail,
        });
      } else {
        this.router.navigate(['/login']);
      }
    });
  }

  constructor() {
    this.personalForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      email: [{ value: '', disabled: true }],
      phoneNumber: ['', [Validators.pattern('^[0-9+\\s-]+$')]],
      address: [''],
      institutionId: [null, Validators.required],

      major: [''],
      year: [null],
    });
  }

  submitForm() {
    if (this.personalForm.invalid) {
      this.markFormGroupTouched(this.personalForm);
      return;
    }

    this.loading = true;
    this.error = null;

    const formData = {
      ...this.personalForm.getRawValue(),
      email: this.userEmail,
    };

    this.http
      .post(`${this.apiUrl}/api/auth/complete-registration`, formData, {
        withCredentials: true,
      })
      .subscribe({
        next: () => {
          this.success = true;
          this.loading = false;

          // Redirect to login after 3 seconds
          setTimeout(() => {
            this.router.navigate(['/login'], {
              queryParams: { message: 'registration_submitted' },
            });
          }, 3000);
        },
        error: (err) => {
          this.loading = false;
          this.error = err.error?.message || 'Failed to submit registration. Please try again.';
          console.error('Registration error:', err);
        },
      });
  }

  private markFormGroupTouched(formGroup: FormGroup) {
    Object.values(formGroup.controls).forEach((control) => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  get f() {
    return this.personalForm.controls;
  }
}
