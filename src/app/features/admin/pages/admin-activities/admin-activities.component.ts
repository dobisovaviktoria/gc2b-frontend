import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
  OnInit,
  inject,
} from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { AdminService } from '../../../../core/admin.service';
import { finalize } from 'rxjs';
import { RouterLink } from '@angular/router';
import { StompService } from '../../../../core/stomp.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

type ActivityStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
type FilterType = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';

interface DisplayActivity {
  id: number;
  title: string;
  description: string | null;
  location: string | null;
  displayDate: string;
  displayTime: string;
  createdByName: string;
  status: ActivityStatus;
  selected: boolean;
}

@Component({
  selector: 'app-admin-activities',
  imports: [FooterComponent, HeaderComponent, NgIcon, RouterLink],
  templateUrl: './admin-activities.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminActivitiesComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly stompService = inject(StompService);

  readonly searchTerm = signal('');
  readonly loading = signal(false);
  readonly activities = signal<DisplayActivity[]>([]);
  readonly activeFilter = signal<FilterType>('ALL');

  readonly filters: FilterType[] = ['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'COMPLETED'];

  constructor() {
    this.stompService
      .watch('/topic/admin/activities')
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.loadEvents());
  }

  ngOnInit() {
    this.loadEvents();
  }

  loadEvents() {
    this.loading.set(true);
    this.adminService
      .getActivities()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (activities) => {
          const mapped = activities.map((a) => ({
            id: a.id,
            title: a.title,
            description: a.description,
            location: a.location,
            createdByName: a.createdByName,
            status: a.status,
            selected: false,
            displayDate: new Date(a.startDateTime).toLocaleDateString('en-US', {
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            }),
            displayTime: this.formatTime(a.startDateTime, a.endDateTime),
          }));
          this.activities.set(mapped);
        },
        error: (err) => console.error('Failed to load activities:', err),
      });
  }

  private formatTime(start: string, end: string): string {
    const fmt = (d: Date) =>
      d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    return `${fmt(new Date(start))} – ${fmt(new Date(end))}`;
  }

  readonly sortedActivities = computed(() => {
    const term = this.searchTerm().toLowerCase();
    const filter = this.activeFilter();

    return [...this.activities()]
      .filter((a) => {
        const matchesSearch =
          a.title.toLowerCase().includes(term) ||
          a.location?.toLowerCase().includes(term) ||
          a.createdByName.toLowerCase().includes(term);
        const matchesFilter = filter === 'ALL' || a.status === filter;
        return matchesSearch && matchesFilter;
      })
      .sort((a, b) => {
        const order: Record<ActivityStatus, number> = {
          PENDING: 0,
          APPROVED: 1,
          REJECTED: 2,
          COMPLETED: 3,
        };
        return order[a.status] - order[b.status];
      });
  });

  readonly selectedCount = computed(() => this.activities().filter((a) => a.selected).length);
  readonly hasSelected = computed(() => this.selectedCount() > 0);

  readonly counts = computed(() => ({
    ALL: this.activities().length,
    PENDING: this.activities().filter((a) => a.status === 'PENDING').length,
    APPROVED: this.activities().filter((a) => a.status === 'APPROVED').length,
    REJECTED: this.activities().filter((a) => a.status === 'REJECTED').length,
    COMPLETED: this.activities().filter((a) => a.status === 'COMPLETED').length,
  }));

  toggleSelection(id: number) {
    this.activities.update((list) =>
      list.map((a) => (a.id === id ? { ...a, selected: !a.selected } : a)),
    );
  }

  approveSelected() {
    this.activities()
      .filter((a) => a.selected)
      .forEach((a) => {
        this.adminService.approveActivity(a.id).subscribe({
          next: () =>
            this.activities.update((list) =>
              list.map((x) =>
                x.id === a.id ? { ...x, status: 'APPROVED' as ActivityStatus, selected: false } : x,
              ),
            ),
        });
      });
  }

  rejectSelected() {
    const reason = prompt('Reason for rejection:');
    if (!reason) return;
    this.activities()
      .filter((a) => a.selected)
      .forEach((a) => {
        this.adminService.rejectActivity(a.id, reason).subscribe({
          next: () =>
            this.activities.update((list) =>
              list.map((x) =>
                x.id === a.id ? { ...x, status: 'REJECTED' as ActivityStatus, selected: false } : x,
              ),
            ),
        });
      });
  }

  approveSingle(id: number) {
    this.adminService.approveActivity(id).subscribe({
      next: () =>
        this.activities.update((list) =>
          list.map((a) =>
            a.id === id ? { ...a, status: 'APPROVED' as ActivityStatus, selected: false } : a,
          ),
        ),
    });
  }

  rejectSingle(id: number) {
    const reason = prompt('Reason for rejection:');
    if (!reason) return;
    this.adminService.rejectActivity(id, reason).subscribe({
      next: () =>
        this.activities.update((list) =>
          list.map((a) =>
            a.id === id ? { ...a, status: 'REJECTED' as ActivityStatus, selected: false } : a,
          ),
        ),
    });
  }
}
