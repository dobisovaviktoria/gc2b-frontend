import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { toObservable, toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { NgIcon } from '@ng-icons/core';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { ActivityService } from '../../activity.service';
import { ActivityTypeLabelPipe } from '../../pipes/activity-type-label.pipe';
import { TravelPlan, TravelPlanService, TransportMode } from '../../../travel/travel-plan.service';
import { TravelPlanCardComponent } from '../../../travel/pages/travel-plan-card/travel-plan-card.component';
import { TravelPlanCreateComponent } from '../../../travel/pages/travel-plan-create/travel-plan-create.component';

interface TransportTab {
  mode: TransportMode;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-activity-detail',
  standalone: true,
  imports: [
    NgIcon,
    HeaderComponent,
    FooterComponent,
    DatePipe,
    ActivityTypeLabelPipe,
    TravelPlanCardComponent,
    TravelPlanCreateComponent,
  ],
  templateUrl: './activity-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActivityDetailComponent {
  private readonly activityService = inject(ActivityService);
  private readonly travelPlanService = inject(TravelPlanService);

  readonly id = input.required<string>();

  readonly activity = toSignal(
    toObservable(this.id).pipe(switchMap((id) => this.activityService.findById(Number(id)))),
  );

  readonly plans = signal<TravelPlan[]>([]);
  readonly plansLoading = signal(true);
  readonly plansError = signal<string | null>(null);
  readonly selectedMode = signal<TransportMode>('WALK');
  readonly showCreateForm = signal(false);

  readonly transportTabs: TransportTab[] = [
    { mode: 'CAR', label: 'CAR', icon: 'tablerCar' },
    { mode: 'BIKE', label: 'CYCLING', icon: 'tablerBike' },
    { mode: 'WALK', label: 'WALKING', icon: 'tablerWalk' },
    { mode: 'TRAIN', label: 'BUS/TRAIN', icon: 'tablerBus' },
    { mode: 'SCOOTER', label: 'SCOOTER', icon: 'tablerScooter' },
  ];

  readonly filteredPlans = computed(() =>
    this.plans().filter((p) => p.transportMode === this.selectedMode() && p.status === 'OPEN'),
  );

  get activityIdNumber(): number {
    return Number(this.id());
  }

  constructor() {
    toObservable(this.id)
      .pipe(
        takeUntilDestroyed(),
        switchMap((id) => this.travelPlanService.findByActivity(Number(id))),
      )
      .subscribe({
        next: (plans) => {
          this.plans.set(plans);
          this.plansLoading.set(false);
        },
        error: () => {
          this.plansError.set('Could not load travel plans.');
          this.plansLoading.set(false);
        },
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
