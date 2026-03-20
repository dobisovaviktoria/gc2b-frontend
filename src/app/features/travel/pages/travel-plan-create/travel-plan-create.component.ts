import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  OnInit,
  ViewChild,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  CreateTravelPlanRequest,
  TravelPlan,
  TravelPlanService,
  TransportMode,
} from '../../travel-plan.service';
import { Router } from '@angular/router';
import { toObservable } from '@angular/core/rxjs-interop';
import { take } from 'rxjs';

interface TransportOption {
  value: TransportMode;
  label: string;
}

@Component({
  selector: 'app-travel-plan-create',
  imports: [ReactiveFormsModule],
  templateUrl: './travel-plan-create.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
})
export class TravelPlanCreateComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly travelPlanService = inject(TravelPlanService);
  private readonly fb = inject(FormBuilder);
  private readonly zone = inject(NgZone);
  private readonly router = inject(Router);

  @ViewChild('departureLocationInput') departureLocationRef!: ElementRef<HTMLInputElement>;

  private autocomplete?: google.maps.places.Autocomplete;
  private departureLat: number | null = null;
  private departureLng: number | null = null;

  readonly activityId = input.required<number>();
  readonly activityStartDateTime = input.required<string>();
  readonly activityEndDateTime = input.required<string>();
  readonly defaultTransportMode = input<TransportMode>('CAR');

  readonly created = output<TravelPlan>();
  readonly cancelled = output<void>();

  readonly isSubmitting = signal(false);
  readonly error = signal<string | null>(null);
  readonly isUnlimited = signal(true);
  readonly isCostSharingEnabled = signal(false);

  readonly transportOptions: TransportOption[] = [
    { value: 'WALK', label: 'Walking' },
    { value: 'BIKE', label: 'Cycling' },
    { value: 'CAR', label: 'Car' },
    { value: 'TRAIN', label: 'Bus / Train' },
  ];

  readonly form = this.fb.nonNullable.group({
    transportMode: ['CAR' as TransportMode, Validators.required],
    departureLocation: ['', [Validators.required, Validators.minLength(2)]],
    departureTime: ['', Validators.required],
    maxGroupSize: [0],
    notes: [''],
  });

  readonly showCostSharing = computed(() => this.form.controls.transportMode.value === 'CAR');

  constructor() {
    toObservable(this.defaultTransportMode)
      .pipe(take(1))
      .subscribe((mode) => {
        this.form.controls.transportMode.setValue(mode);
      });

    this.form.controls.transportMode.valueChanges.subscribe((mode) => {
      if (mode !== 'CAR') this.isCostSharingEnabled.set(false);
    });
  }

  ngOnInit(): void {}

  ngAfterViewInit(): void {
    if (typeof google === 'undefined' || !google.maps?.places) return;

    this.autocomplete = new google.maps.places.Autocomplete(
      this.departureLocationRef.nativeElement,
      { fields: ['formatted_address', 'geometry'], componentRestrictions: { country: 'be' } },
    );

    this.autocomplete.addListener('place_changed', () => {
      const place = this.autocomplete!.getPlace();
      if (place.geometry?.location) {
        this.zone.run(() => {
          this.form.controls.departureLocation.setValue(place.formatted_address ?? '');
          this.form.controls.departureLocation.markAsTouched();
          this.departureLat = place.geometry!.location!.lat();
          this.departureLng = place.geometry!.location!.lng();
        });
      }
    });
  }

  ngOnDestroy(): void {
    if (this.autocomplete) {
      google.maps.event.clearInstanceListeners(this.autocomplete);
    }
  }

  toggleUnlimited(): void {
    this.isUnlimited.update((v) => !v);
    if (this.isUnlimited()) {
      this.form.controls.maxGroupSize.setValue(0);
      this.form.controls.maxGroupSize.clearValidators();
    } else {
      this.form.controls.maxGroupSize.setValue(2);
      this.form.controls.maxGroupSize.setValidators([Validators.required, Validators.min(2)]);
    }
    this.form.controls.maxGroupSize.updateValueAndValidity();
  }

  onSubmit(): void {
    if (this.form.invalid || this.isSubmitting()) return;

    const { transportMode, departureLocation, departureTime, maxGroupSize, notes } =
      this.form.getRawValue();

    if (new Date(departureTime) <= new Date()) {
      this.error.set('Departure time must be in the future.');
      return;
    }

    if (new Date(this.activityEndDateTime()) <= new Date()) {
      this.error.set('This activity has already ended.');
      return;
    }

    if (new Date(departureTime) > new Date(this.activityStartDateTime())) {
      this.error.set('Departure time must be before the activity start time.');
      return;
    }

    localStorage.setItem('lastTransportMode', transportMode);
    this.isSubmitting.set(true);
    this.error.set(null);

    const request: CreateTravelPlanRequest = {
      activityId: this.activityId(),
      transportMode,
      departureLocation,
      departureLat: this.departureLat,
      departureLng: this.departureLng,
      departureTime: new Date(departureTime).toISOString().slice(0, 19) + 'Z',
      maxGroupSize,
      notes: notes.trim() || null,
      costSharingEnabled: transportMode === 'CAR' && this.isCostSharingEnabled(),
    };

    this.travelPlanService.create(request).subscribe({
      next: (plan) => {
        this.isSubmitting.set(false);
        this.router.navigate(['/travel-plan', plan.id]);
      },
      error: () => {
        this.error.set('Could not create plan. Please try again.');
        this.isSubmitting.set(false);
      },
    });
  }
}
