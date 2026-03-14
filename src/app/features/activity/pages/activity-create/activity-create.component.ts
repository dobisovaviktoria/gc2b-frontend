import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { ActivityService, ActivityType } from '../../activity.service';

@Component({
  selector: 'app-activity-create',
  imports: [ReactiveFormsModule, HeaderComponent, FooterComponent],
  templateUrl: './activity-create.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
})
export class ActivityCreateComponent implements AfterViewInit, OnDestroy {
  private readonly activityService = inject(ActivityService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly zone = inject(NgZone);

  @ViewChild('locationInput') locationInputRef!: ElementRef<HTMLInputElement>;

  private autocomplete?: google.maps.places.Autocomplete;
  private readonly locationLat = signal<number | null>(null);
  private readonly locationLng = signal<number | null>(null);

  readonly isSubmitting = signal(false);
  readonly error = signal<string | null>(null);
  readonly createdActivityId = signal<number | null>(null);

  readonly activityTypes: { value: ActivityType; label: string }[] = [
    { value: 'CLASS', label: 'Class' },
    { value: 'EVENT', label: 'Event' },
    { value: 'SPORT', label: 'Sport' },
    { value: 'STUDY_GROUP', label: 'Study Group' },
    { value: 'OTHER', label: 'Other' },
  ];

  readonly form = this.fb.nonNullable.group({
    title: ['', Validators.required],
    activityType: ['EVENT' as ActivityType, Validators.required],
    description: [''],
    location: [''],
    startDateTime: ['', Validators.required],
    endDateTime: ['', Validators.required],
  });

  ngAfterViewInit(): void {
    if (typeof google === 'undefined' || !google.maps?.places) return;

    this.autocomplete = new google.maps.places.Autocomplete(this.locationInputRef.nativeElement, {
      fields: ['formatted_address', 'geometry'],
      componentRestrictions: { country: 'be' },
    });

    this.autocomplete.addListener('place_changed', () => {
      const place = this.autocomplete!.getPlace();
      if (place.geometry?.location) {
        this.zone.run(() => {
          this.form.controls.location.setValue(place.formatted_address ?? '');
          this.locationLat.set(place.geometry!.location!.lat());
          this.locationLng.set(place.geometry!.location!.lng());
        });
      }
    });
  }

  ngOnDestroy(): void {
    if (this.autocomplete) {
      google.maps.event.clearInstanceListeners(this.autocomplete);
    }
  }

  dismissModal(): void {
    this.router.navigate(['/activity', this.createdActivityId()]);
  }

  onSubmit(): void {
    if (this.form.invalid || this.isSubmitting()) return;

    const { title, activityType, description, location, startDateTime, endDateTime } =
      this.form.getRawValue();

    if (new Date(endDateTime) <= new Date(startDateTime)) {
      this.error.set('End date must be after start date.');
      return;
    }

    this.isSubmitting.set(true);
    this.error.set(null);

    this.activityService
      .create({
        title,
        activityType,
        description: description || null,
        location: location || null,
        locationLat: this.locationLat(),
        locationLng: this.locationLng(),
        startDateTime: new Date(startDateTime).toISOString().slice(0, 19),
        endDateTime: new Date(endDateTime).toISOString().slice(0, 19),
      })
      .subscribe({
        next: (activity) => {
          this.isSubmitting.set(false);
          if (activity.status === 'PENDING') {
            this.createdActivityId.set(activity.id);
          } else {
            this.router.navigate(['/activity', activity.id]);
          }
        },
        error: () => {
          this.error.set('Something went wrong. Please try again.');
          this.isSubmitting.set(false);
        },
      });
  }
}
