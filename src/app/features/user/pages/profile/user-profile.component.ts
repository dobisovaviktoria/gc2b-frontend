import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { ReactiveFormsModule, FormBuilder, FormGroup, AbstractControl, ValidationErrors } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { finalize, switchMap } from 'rxjs';
import { UserService } from '../../../../core/user.service';
import { Activity, ActivityService, UpdateActivityRequest } from '../../../activity/activity.service';
import { NgIcon } from '@ng-icons/core';
import { DatePipe } from '@angular/common';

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
  imports: [HeaderComponent, FooterComponent, ReactiveFormsModule, RouterLink, NgIcon, DatePipe],
  templateUrl: './user-profile.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserProfileComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly userService = inject(UserService);
  private readonly activityService = inject(ActivityService);
  private readonly destroyRef = inject(DestroyRef);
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

  readonly myActivities = signal<Activity[]>([]);
  readonly activitiesLoading = signal(false);

  readonly reactivatingActivity = signal<Activity | null>(null);
  readonly reactivateLoading = signal(false);
  readonly reactivateError = signal<string | null>(null);

  readonly upcomingActivities = computed(() =>
    this.myActivities().filter((a) => a.status === 'APPROVED'),
  );

  readonly pastActivities = computed(() =>
    this.myActivities().filter((a) => a.status === 'COMPLETED'),
  );

  readonly tab1 = signal<'profile' | 'activities'>('profile');

  readonly profileCompletion = computed(() => {
    const p = this.profile();
    if (!p) return 0;
    const fields = [p.firstName, p.lastName, p.email, p.phoneNumber, p.address, p.major, p.year, p.institutionId, p.profilePictureUrl];
    const filled = fields.filter((f) => f !== null && f !== undefined && f !== '').length;
    return Math.round((filled / fields.length) * 100);
  });

  private readonly activityTypeIconMap: Record<string, string> = {
    CLASS: 'tablerSchool',
    STUDY_GROUP: 'tablerUsers',
    EVENT: 'tablerConfetti',
    SPORT: 'tablerRun',
    OTHER: 'tablerSparkles',
  };

  private readonly activityTypeBgMap: Record<string, string> = {
    CLASS: 'bg-blue-500',
    STUDY_GROUP: 'bg-purple-500',
    EVENT: 'bg-amber-500',
    SPORT: 'bg-green-500',
    OTHER: 'bg-slate-500',
  };

  private futureDateValidator(control: AbstractControl): ValidationErrors | null {
    if (!control.value) return null;
    return new Date(control.value) > new Date() ? null : { pastDate: true };
  }

  private endAfterStart(group: AbstractControl): ValidationErrors | null {
    const start = group.get('startDateTime')?.value;
    const end = group.get('endDateTime')?.value;
    if (!start || !end) return null;
    return new Date(end) > new Date(start) ? null : { endBeforeStart: true };
  }

  readonly reactivateForm: FormGroup = this.fb.group(
    {
      title: [''],
      description: [''],
      location: [''],
      startDateTime: ['', this.futureDateValidator.bind(this)],
      endDateTime: [''],
    },
    { validators: this.endAfterStart },
  );

  readonly profileForm: FormGroup = this.fb.group({
    firstName: [''],
    lastName: [''],
    phoneNumber: [''],
    address: [''],
    institutionId: [''],
    major: [''],
    year: [''],
  });

  ngOnInit() {
    this.route.paramMap
      .pipe(
        switchMap((params) => {
          const routeId = Number(params.get('id'));
          const currentUserId = this.userService.currentUser()?.id;
          this.isOwnProfile.set(routeId === currentUserId);
          this.editMode.set(false);
          this.error.set(null);
          this.successMessage.set(null);
          this.previewUrl.set(null);
          return this.loadProfile(routeId);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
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
          if (this.isOwnProfile()) {
            this.loadActivities();
          }
        },
        error: () => this.error.set('Failed to load profile.'),
      });
  }

  private loadProfile(id: number) {
    this.loading.set(true);
    const url = this.isOwnProfile()
      ? `${this.apiUrl}/api/users/profile`
      : `${this.apiUrl}/api/users/profile/${id}`;
    return this.http.get<UserProfile>(url, { withCredentials: true }).pipe(
      finalize(() => this.loading.set(false)),
    );
  }

  private loadActivities(): void {
    this.activitiesLoading.set(true);
    this.activityService
      .getMyParticipated()
      .pipe(finalize(() => this.activitiesLoading.set(false)))
      .subscribe({
        next: (activities) => this.myActivities.set(activities),
        error: () => {},
      });
  }

  isCreatedByMe(activity: Activity): boolean {
    return activity.createdById === this.userService.currentUser()?.id;
  }

  toggleEdit() {
    this.editMode.update((v) => !v);
    this.successMessage.set(null);
    this.error.set(null);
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

  onReactivate(activity: Activity): void {
    const toLocal = (dt: string) =>
      new Date(new Date(dt).getTime() - new Date(dt).getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
    this.reactivateForm.patchValue({
      title: activity.title,
      description: activity.description ?? '',
      location: activity.location ?? '',
      startDateTime: toLocal(activity.startDateTime),
      endDateTime: toLocal(activity.endDateTime),
    });
    this.reactivatingActivity.set(activity);
    this.reactivateError.set(null);
  }

  onSaveReactivate(): void {
    const activity = this.reactivatingActivity();
    if (!activity || this.reactivateLoading()) return;
    const { title, description, location, startDateTime, endDateTime } =
      this.reactivateForm.getRawValue();
    this.reactivateLoading.set(true);
    this.reactivateError.set(null);
    const request: UpdateActivityRequest = {
      title,
      description: description.trim() || null,
      location: location.trim() || null,
      locationLat: activity.locationLat,
      locationLng: activity.locationLng,
      startDateTime: new Date(startDateTime).toISOString().slice(0, 19) + 'Z',
      endDateTime: new Date(endDateTime).toISOString().slice(0, 19) + 'Z',
    };
    this.activityService.reactivate(activity.id, request).subscribe({
      next: (updated) => {
        this.myActivities.update((list) => list.map((a) => (a.id === updated.id ? updated : a)));
        this.reactivatingActivity.set(null);
        this.reactivateLoading.set(false);
        this.successMessage.set(`"${updated.title}" has been reactivated.`);
      },
      error: (err) => {
        this.reactivateError.set(err?.error?.message ?? 'Could not reactivate. Please try again.');
        this.reactivateLoading.set(false);
      },
    });
  }

  onCancelReactivate(): void {
    this.reactivatingActivity.set(null);
    this.reactivateError.set(null);
  }

  activityTypeIcon(type: string): string {
    return this.activityTypeIconMap[type] ?? 'tablerCalendarEvent';
  }

  activityTypeBg(type: string): string {
    return this.activityTypeBgMap[type] ?? 'bg-bcit-navy/30';
  }
}
