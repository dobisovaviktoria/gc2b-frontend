import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  inject,
  input,
  Output,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  CreateTravelPlanRequest,
  TravelPlan,
  TravelPlanService,
  TransportMode,
} from '../travel-plan.service';

interface TransportOption {
  value: TransportMode;
  label: string;
}

@Component({
  selector: 'app-travel-plan-create',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './travel-plan-create.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TravelPlanCreateComponent {
  private readonly travelPlanService = inject(TravelPlanService);
  private readonly fb = inject(FormBuilder);

  readonly activityId = input.required<number>();

  @Output() readonly created = new EventEmitter<TravelPlan>();
  @Output() readonly cancelled = new EventEmitter<void>();

  readonly isSubmitting = signal(false);
  readonly error = signal<string | null>(null);

  readonly isUnlimited = signal(true);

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

  readonly transportOptions: TransportOption[] = [
    { value: 'WALK', label: 'Walking' },
    { value: 'BIKE', label: 'Cycling' },
    { value: 'CAR', label: 'Car' },
    { value: 'TRAIN', label: 'Bus / Train' },
    { value: 'SCOOTER', label: 'Scooter' },
  ];

  readonly form = this.fb.nonNullable.group({
    transportMode: ['WALK' as TransportMode, Validators.required],
    departureLocation: ['', [Validators.required, Validators.minLength(2)]],
    departureTime: ['', Validators.required],
    maxGroupSize: [0],
    notes: [''],
  });

  onSubmit(): void {
    if (this.form.invalid || this.isSubmitting()) return;

    const { transportMode, departureLocation, departureTime, maxGroupSize, notes } =
      this.form.getRawValue();

    if (new Date(departureTime) <= new Date()) {
      this.error.set('Departure time must be in the future.');
      return;
    }

    const request: CreateTravelPlanRequest = {
      activityId: this.activityId(),
      transportMode,
      departureLocation,
      departureTime: new Date(departureTime).toISOString().slice(0, 19),
      maxGroupSize,
      notes: notes.trim() || null,
    };

    this.isSubmitting.set(true);
    this.error.set(null);

    this.travelPlanService.create(request).subscribe({
      next: (plan) => {
        this.isSubmitting.set(false);
        this.created.emit(plan);
      },
      error: () => {
        this.error.set('Could not create plan. Please try again.');
        this.isSubmitting.set(false);
      },
    });
  }
}
