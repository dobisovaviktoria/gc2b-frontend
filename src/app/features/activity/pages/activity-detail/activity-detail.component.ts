import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { NgIcon } from '@ng-icons/core';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { ActivityService } from '../../activity.service';

type TransportMode = 'car' | 'cycling' | 'walking' | 'bus';

interface CommutePlan {
  id: number;
  departTime: string;
  from: string;
  to: string;
  capacity: number | null;
  taken: number;
  mode: TransportMode;
}

interface Note {
  id: number;
  author: string;
  text: string;
}

@Component({
  selector: 'app-activity-detail',
  imports: [NgIcon, HeaderComponent, FooterComponent, DatePipe],
  templateUrl: './activity-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActivityDetailComponent {
  private readonly activityService = inject(ActivityService);

  readonly id = input.required<string>();
  readonly activity = toSignal(
    toObservable(this.id).pipe(
      switchMap(id => this.activityService.findById(Number(id)))
    )
  );

  readonly selectedMode = signal<TransportMode>('walking');

  readonly transportModes: { mode: TransportMode; label: string; icon: string }[] = [
    { mode: 'car', label: 'CAR', icon: 'tablerCar' },
    { mode: 'cycling', label: 'CYCLING', icon: 'tablerBike' },
    { mode: 'walking', label: 'WALKING', icon: 'tablerWalk' },
    { mode: 'bus', label: 'BUS/TRAIN', icon: 'tablerBus' },
  ];

  readonly plans = signal<CommutePlan[]>([
    {
      id: 1,
      departTime: '9:10',
      from: 'Library',
      to: 'Main Campus',
      capacity: null,
      taken: 0,
      mode: 'walking',
    },
    {
      id: 2,
      departTime: '8:45',
      from: 'Dorm 01',
      to: 'Main Campus',
      capacity: 5,
      taken: 3,
      mode: 'walking',
    },
    {
      id: 3,
      departTime: '8:30',
      from: 'Dorm 02',
      to: 'Main Campus',
      capacity: 3,
      taken: 3,
      mode: 'walking',
    },
    {
      id: 4,
      departTime: '9:00',
      from: 'Parking Lot A',
      to: 'Main Campus',
      capacity: 4,
      taken: 2,
      mode: 'car',
    },
    {
      id: 5,
      departTime: '8:50',
      from: 'Bike Rack East',
      to: 'Main Campus',
      capacity: null,
      taken: 0,
      mode: 'cycling',
    },
    {
      id: 6,
      departTime: '9:05',
      from: 'Bus Stop 42',
      to: 'Main Campus',
      capacity: null,
      taken: 0,
      mode: 'bus',
    },
  ]);

  readonly filteredPlans = computed(() =>
    this.plans().filter((p) => p.mode === this.selectedMode()),
  );

  readonly notes = signal<Note[]>([]);
  readonly noteInput = signal('');

  durationLabel(start: string, end: string): string {
    const mins = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000);
    if (mins < 60) return `${mins}min`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}min` : `${h}h`;
  }

  capacityLabel(plan: CommutePlan): string {
    if (plan.capacity === null) return 'No Limit';
    if (plan.taken >= plan.capacity) return 'Full';
    return `${plan.taken}/${plan.capacity} People`;
  }

  isFull(plan: CommutePlan): boolean {
    return plan.capacity !== null && plan.taken >= plan.capacity;
  }

  onNoteInput(event: Event): void {
    this.noteInput.set((event.target as HTMLTextAreaElement).value);
  }

  addNote(): void {
    const text = this.noteInput().trim();
    if (!text) return;
    this.notes.update((ns) => [...ns, { id: Date.now(), author: 'You', text }]);
    this.noteInput.set('');
  }
}
