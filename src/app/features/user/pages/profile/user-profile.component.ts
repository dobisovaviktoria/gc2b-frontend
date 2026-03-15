import { ChangeDetectionStrategy, Component, signal, OnInit, inject } from '@angular/core';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { ReactiveFormsModule, FormBuilder, FormGroup } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { finalize, switchMap } from 'rxjs';
import { UserService } from '../../../../core/user.service';

export interface UserProfile {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string;
  address: string;
  institutionId: number;
  major: string;
  year: number;
  role: string;
  status: string;
  profilePictureUrl?: string;
}

@Component({
  selector: 'app-user-profile',
  standalone: true,
  imports: [HeaderComponent, FooterComponent, ReactiveFormsModule],
  templateUrl: './user-profile.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserProfileComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly userService = inject(UserService);
  private readonly apiUrl = environment.apiUrl;

  readonly profile = signal<UserProfile | null>(null);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly editMode = signal(false);
  readonly error = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly isOwnProfile = signal(false);
  readonly uploadLoading = signal(false);
  readonly previewUrl = signal<string | null>(null);

  ngOnInit() {
    this.route.paramMap.pipe(
      switchMap(params => {
        const routeId = Number(params.get('id'));
        const currentUserId = this.userService.currentUser()?.id;
        this.isOwnProfile.set(routeId === currentUserId);
        this.editMode.set(false);
        this.error.set(null);
        this.successMessage.set(null);
        this.previewUrl.set(null);
        return this.loadProfile(routeId);
      })
    ).subscribe({
      next: (data) => {
        this.profile.set(data);
        this.profileForm.patchValue({
          firstName: data.firstName,
          lastName: data.lastName,
          phoneNumber: data.phoneNumber ?? '',
          address: data.address ?? '',
          institutionId: data.institutionId ?? null,
          major: data.major ?? '',
          year: data.year ?? null,
        });
      },
      error: () => this.error.set('Failed to load profile.'),
    });
  }

  profileForm: FormGroup = this.fb.group({
    firstName: [''],
    lastName: [''],
    phoneNumber: [''],
    address: [''],
    institutionId: [''],
    major: [''],
    year: [''],
  });

  private loadProfile(id: number) {
    this.loading.set(true);
    const url = this.isOwnProfile()
      ? `${this.apiUrl}/api/users/profile`
      : `${this.apiUrl}/api/users/profile/${id}`;

    return this.http.get<UserProfile>(url, { withCredentials: true }).pipe(
      finalize(() => this.loading.set(false)),
    );
  }

  toggleEdit() {
    this.editMode.update((v) => !v);
    this.successMessage.set(null);
    this.error.set(null);
    // Reset to saved values if cancelling
    if (!this.editMode()) {
      const p = this.profile();
      if (p) {
        this.profileForm.patchValue({
          firstName: p.firstName,
          lastName: p.lastName,
          phoneNumber: p.phoneNumber ?? '',
          address: p.address ?? '',
          institutionId: p.institutionId ?? null,
          major: p.major ?? '',
          year: p.year ?? null,
        });
      }
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      this.error.set('File size must not exceed 5MB.');
      input.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => this.previewUrl.set(reader.result as string);
    reader.readAsDataURL(file);

    const formData = new FormData();
    formData.append('file', file);

    this.uploadLoading.set(true);
    this.error.set(null);
    this.http
      .post<UserProfile>(`${this.apiUrl}/api/users/profile/picture`, formData, {
        withCredentials: true,
      })
      .pipe(finalize(() => this.uploadLoading.set(false)))
      .subscribe({
        next: (updated) => {
          this.profile.set(updated);
          this.successMessage.set('Profile picture updated.');
        },
        error: (err) => this.error.set(err?.error?.message ?? 'Failed to upload picture.'),
      });
  }

  saveProfile() {
    this.saving.set(true);
    this.error.set(null);
    this.http
      .put<UserProfile>(`${this.apiUrl}/api/users/profile`, this.profileForm.value, {
        withCredentials: true,
      })
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: (updated) => {
          this.profile.set(updated);
          this.editMode.set(false);
          this.successMessage.set('Profile updated successfully.');
        },
        error: () => this.error.set('Failed to save profile.'),
      });
  }
}
