import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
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
  standalone: true
})
export class ActivityCreateComponent {
  private readonly activityService = inject(ActivityService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);

  readonly isSubmitting = signal(false);
  readonly error = signal<string | null>(null);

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
        startDateTime: new Date(startDateTime).toISOString().slice(0, 19),
        endDateTime: new Date(endDateTime).toISOString().slice(0, 19),
      })
      .subscribe({
        next: (activity) => this.router.navigate(['/activity', activity.id]),
        error: () => {
          this.error.set('Something went wrong. Please try again.');
          this.isSubmitting.set(false);
        },
      });
  }
}
