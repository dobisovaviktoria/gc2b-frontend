import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { toObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { Router } from '@angular/router';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { Activity, ActivityService, ActivityType } from '../../activity.service';
import { ActivityTypeLabelPipe } from '../../pipes/activity-type-label.pipe';
import { TravelPlan, TravelPlanService, TransportMode } from '../../../travel/travel-plan.service';
import { TravelPlanCardComponent } from '../../../travel/pages/travel-plan-card/travel-plan-card.component';
import { TravelPlanCreateComponent } from '../../../travel/pages/travel-plan-create/travel-plan-create.component';
import { UserService } from '../../../../core/user.service';
import { StompService } from '../../../../core/stomp.service';

interface TransportTab {
  mode: TransportMode;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-activity-detail',
  imports: [
    NgIcon,
    HeaderComponent,
    FooterComponent,
    DatePipe,
    ActivityTypeLabelPipe,
    TravelPlanCardComponent,
    TravelPlanCreateComponent,
    ReactiveFormsModule,
  ],
  templateUrl: './activity-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActivityDetailComponent implements OnDestroy {
  private readonly activityService = inject(ActivityService);
  private readonly travelPlanService = inject(TravelPlanService);
  readonly userService = inject(UserService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly zone = inject(NgZone);
  private readonly stompService = inject(StompService);

  @ViewChild('locationInput') locationInputRef?: ElementRef<HTMLInputElement>;

  private autocomplete?: google.maps.places.Autocomplete;
  private locationLat: number | null = null;
  private locationLng: number | null = null;

  readonly id = input.required<string>();

  readonly activity = signal<Activity | undefined>(undefined);
  readonly plans = signal<TravelPlan[]>([]);
  readonly plansLoading = signal(true);
  readonly plansError = signal<string | null>(null);
  readonly selectedMode = signal<TransportMode>('WALK');
  readonly showCreateForm = signal(false);
  readonly showOptionsMenu = signal(false);
  readonly isEditing = signal(false);
  readonly actionLoading = signal(false);
  readonly error = signal<string | null>(null);
  readonly isReactivating = signal(false);
  readonly imagePreview = signal<string | null>(null);

  readonly isCreator = computed(() => {
    const a = this.activity();
    const user = this.userService.currentUser();
    if (!a || !user) return false;
    return a.createdById === user.id;
  });

  readonly canEdit = computed(() => this.isCreator() || this.userService.isAdmin());
  readonly isCompleted = computed(() => this.activity()?.status === 'COMPLETED');
  readonly isApproved = computed(() => this.activity()?.status === 'APPROVED');

  readonly transportTabs: TransportTab[] = [
    { mode: 'CAR', label: 'CAR', icon: 'tablerCar' },
    { mode: 'TRAIN', label: 'BUS / TRAIN', icon: 'tablerBus' },
    { mode: 'BIKE', label: 'CYCLING', icon: 'tablerBike' },
    { mode: 'WALK', label: 'WALKING', icon: 'tablerWalk' },
  ];

  readonly filteredPlans = computed(() => {
    const plans = this.plans().filter((p) => p.transportMode === this.selectedMode());
    return this.isCompleted() ? plans : plans.filter((p) => p.status === 'OPEN');
  });

  private endAfterStart(group: AbstractControl): ValidationErrors | null {
    const start = group.get('startDateTime')?.value;
    const end = group.get('endDateTime')?.value;
    if (!start || !end) return null;
    return new Date(end) > new Date(start) ? null : { endBeforeStart: true };
  }

  readonly editForm = this.fb.nonNullable.group(
    {
      title: ['', [Validators.required, Validators.minLength(2)]],
      description: [''],
      location: [''],
      startDateTime: ['', Validators.required],
      endDateTime: ['', Validators.required],
    },
    { validators: this.endAfterStart },
  );

  get activityIdNumber(): number {
    return Number(this.id());
  }

  constructor() {
    toObservable(this.id)
      .pipe(
        takeUntilDestroyed(),
        switchMap((id) => this.activityService.findById(Number(id))),
      )
      .subscribe((a) => this.activity.set(a));

    const loadPlans = (id: number) =>
      this.travelPlanService.findByActivity(id).subscribe({
        next: (plans) => {
          this.plans.set(plans);
          this.plansLoading.set(false);
        },
        error: () => {
          this.plansError.set('Could not load travel plans.');
          this.plansLoading.set(false);
        },
      });

    toObservable(this.id)
      .pipe(
        takeUntilDestroyed(),
        switchMap((id) => {
          loadPlans(Number(id));
          return this.stompService.watch(`/topic/activity/${id}/plans`);
        }),
      )
      .subscribe(() => loadPlans(Number(this.id())));

    toObservable(this.id)
      .pipe(
        takeUntilDestroyed(),
        switchMap((id) => this.stompService.watch(`/topic/activity/${id}`)),
      )
      .subscribe(() => {
        this.activityService.findById(Number(this.id())).subscribe((a) => this.activity.set(a));
      });

    toObservable(this.id)
      .pipe(
        takeUntilDestroyed(),
        switchMap((id) => this.stompService.watch(`/topic/activity/${id}/deleted`)),
      )
      .subscribe(() => this.router.navigate(['/activity']));
  }

  ngOnDestroy(): void {
    this.destroyAutocomplete();
  }

  private destroyAutocomplete(): void {
    if (this.autocomplete) {
      google.maps.event.clearInstanceListeners(this.autocomplete);
      this.autocomplete = undefined;
    }
  }

  private initAutocomplete(): void {
    if (typeof google === 'undefined' || !google.maps?.places || !this.locationInputRef) return;
    this.destroyAutocomplete();
    this.autocomplete = new google.maps.places.Autocomplete(this.locationInputRef.nativeElement, {
      fields: ['formatted_address', 'geometry'],
      componentRestrictions: { country: 'be' },
    });
    this.autocomplete.addListener('place_changed', () => {
      const place = this.autocomplete!.getPlace();
      if (place.geometry?.location) {
        this.zone.run(() => {
          this.editForm.controls.location.setValue(place.formatted_address ?? '');
          this.editForm.controls.location.markAsTouched();
          this.locationLat = place.geometry!.location!.lat();
          this.locationLng = place.geometry!.location!.lng();
        });
      }
    });
  }

  onReactivate(): void {
    const a = this.activity();
    if (!a) return;
    this.locationLat = a.locationLat;
    this.locationLng = a.locationLng;
    const toLocal = (dt: string) =>
      new Date(new Date(dt).getTime() - new Date(dt).getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
    this.editForm.patchValue({
      title: a.title,
      description: a.description ?? '',
      location: a.location ?? '',
      startDateTime: toLocal(a.startDateTime),
      endDateTime: toLocal(a.endDateTime),
    });
    this.showOptionsMenu.set(false);
    this.isReactivating.set(true);
    setTimeout(() => this.initAutocomplete());
  }

  onSaveReactivate(): void {
    if (this.editForm.invalid || this.actionLoading()) return;
    const { title, description, location, startDateTime, endDateTime } =
      this.editForm.getRawValue();
    this.actionLoading.set(true);
    this.error.set(null);
    this.activityService
      .reactivate(Number(this.id()), {
        title,
        description: description.trim() || null,
        location: location.trim() || null,
        locationLat: this.locationLat,
        locationLng: this.locationLng,
        startDateTime: new Date(startDateTime).toISOString().slice(0, 19) + 'Z',
        endDateTime: new Date(endDateTime).toISOString().slice(0, 19) + 'Z',
      })
      .subscribe({
        next: (updated) => {
          this.activity.set(updated);
          this.actionLoading.set(false);
          this.isReactivating.set(false);
        },
        error: (err) => {
          this.error.set(err?.error?.message ?? 'Could not reactivate. Please try again.');
          this.actionLoading.set(false);
        },
      });
  }

  onCancelReactivate(): void {
    this.destroyAutocomplete();
    this.isReactivating.set(false);
    this.error.set(null);
  }

  onEdit(): void {
    const a = this.activity();
    if (!a) return;
    this.locationLat = a.locationLat;
    this.locationLng = a.locationLng;
    const toLocal = (dt: string) =>
      new Date(new Date(dt).getTime() - new Date(dt).getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 16);
    this.editForm.patchValue({
      title: a.title,
      description: a.description ?? '',
      location: a.location ?? '',
      startDateTime: toLocal(a.startDateTime),
      endDateTime: toLocal(a.endDateTime),
    });
    this.showOptionsMenu.set(false);
    this.isEditing.set(true);
    setTimeout(() => this.initAutocomplete());
  }

  onSave(): void {
    if (this.editForm.invalid || this.actionLoading()) return;
    const { title, description, location, startDateTime, endDateTime } =
      this.editForm.getRawValue();
    this.actionLoading.set(true);
    this.error.set(null);
    this.activityService
      .update(Number(this.id()), {
        title,
        description: description.trim() || null,
        location: location.trim() || null,
        locationLat: this.locationLat,
        locationLng: this.locationLng,
        startDateTime: new Date(startDateTime).toISOString().slice(0, 19) + 'Z',
        endDateTime: new Date(endDateTime).toISOString().slice(0, 19) + 'Z',
      })
      .subscribe({
        next: (updated) => {
          this.activity.set(updated);
          this.actionLoading.set(false);
          this.isEditing.set(false);
        },
        error: () => {
          this.error.set('Could not save changes. Please try again.');
          this.actionLoading.set(false);
        },
      });
  }

  onCancelEdit(): void {
    this.destroyAutocomplete();
    this.isEditing.set(false);
    this.error.set(null);
  }

  onImageSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.activityService.uploadImage(Number(this.id()), file).subscribe({
      next: (updated) => {
        this.activity.set(updated);
        this.imagePreview.set(null);
      },
      error: () => this.error.set('Could not upload image. Please try again.'),
    });
  }

  onDelete(): void {
    if (!confirm('Are you sure you want to delete this activity?')) return;
    this.activityService.delete(Number(this.id())).subscribe({
      next: () => this.router.navigate(['/activity']),
      error: () => this.error.set('Could not delete. Please try again.'),
    });
  }

  onPlanCreated(plan: TravelPlan): void {
    this.plans.update((ps) => [plan, ...ps]);
    this.showCreateForm.set(false);
  }

  durationLabel(start: string, end: string): string {
    const mins = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000);
    if (mins < 60) return `${mins}min`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}min` : `${h}h`;
  }
}
