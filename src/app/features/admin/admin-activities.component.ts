// src/app/features/admin/admin-activities.component.ts
import { ChangeDetectionStrategy, Component, computed, signal, OnInit, inject } from '@angular/core';
import { NgIcon } from '@ng-icons/core';
import { FooterComponent } from '../../shared/components/footer/footer.component';
import { HeaderComponent } from '../../shared/components/header/header.component';
import {AdminService} from '../../core/admin.service';

interface DisplayActivity {
  id: number;
  title: string;
  description: string | null;
  location: string | null;
  displayDate: string;
  displayTime: string;
  createdByName: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  selected: boolean;
}

@Component({
  selector: 'app-admin-activities',
  standalone: true,
  imports: [FooterComponent, HeaderComponent, NgIcon],
  templateUrl: './admin-activities.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminActivitiesComponent implements OnInit {
  private readonly adminService = inject(AdminService);

  readonly searchTerm = signal('');
  readonly loading = signal(false);
  readonly activities = signal<DisplayActivity[]>([]);

  ngOnInit() {
    this.loadPendingEvents();
  }

  private loadPendingEvents() {
    this.loading.set(true);
    this.adminService.getPendingEvents().subscribe({
      next: (activities) => {
        console.log('Activities received:', activities); // ADD THIS

        const mapped = activities.map(a => ({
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
            year: 'numeric'
          }),
          displayTime: this.formatTime(a.startDateTime, a.endDateTime)
        }));
        this.activities.set(mapped);
        this.loading.set(false);
      },
      error: (err) => {
        console.error('Failed to load activities:', err); // ADD THIS
        this.loading.set(false);
      }
    });
  }

  private formatTime(start: string, end: string): string {
    const startDate = new Date(start);
    const endDate = new Date(end);
    return `${startDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} - ${endDate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
  }

  readonly sortedActivities = computed(() => {
    const term = this.searchTerm().toLowerCase();

    return [...this.activities()]
      .filter(a =>
        a.title.toLowerCase().includes(term) ||
        a.location?.toLowerCase().includes(term) ||
        a.displayDate.toLowerCase().includes(term)
      )
      .sort((a, b) => {
        if (a.status === 'PENDING' && b.status !== 'PENDING') return -1;
        if (a.status !== 'PENDING' && b.status === 'PENDING') return 1;
        return 0;
      });  });

  readonly hasSelected = computed(() => this.activities().some(a => a.selected));

  toggleSelection(id: number) {
    this.activities.update(list =>
      list.map(a => a.id === id ? { ...a, selected: !a.selected } : a)
    );
  }

  approveSelected() {
    const selected = this.activities().filter(a => a.selected);

    selected.forEach(activity => {
      this.adminService.approveEvent(activity.id).subscribe({
        next: () => {
          this.activities.update(list =>
            list.map(a => a.id === activity.id ? { ...a, status: 'APPROVED', selected: false } : a)
          );
        }
      });
    });
  }

  approveSingle(id: number) {
    this.adminService.approveEvent(id).subscribe({
      next: () => {
        this.activities.update(list =>
          list.map(a => a.id === id ? { ...a, status: 'APPROVED', selected: false } : a)
        );
      }
    });
  }

  rejectSingle(id: number) {
    const reason = prompt('Reason for rejection:');
    if (!reason) return;

    this.adminService.rejectEvent(id, reason).subscribe({
      next: () => {
        this.activities.update(list => list.filter(a => a.id !== id));
      }
    });
  }
}
