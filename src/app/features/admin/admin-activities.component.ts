import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {FooterComponent} from '../../shared/components/footer/footer.component';
import { HeaderComponent } from '../../shared/components/header/header.component'
interface AdminActivity {
  id: number;
  title: string;
  date: string;
  time: string;
  location: string;
  status: 'PENDING' | 'APPROVED';
  selected: boolean;
}

@Component({
  selector: 'app-admin-activities',
  standalone: true,
  imports: [RouterLink, FooterComponent,HeaderComponent],
  templateUrl: './admin-activities.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminActivitiesComponent {
  readonly searchTerm = signal('');

  readonly activities = signal<AdminActivity[]>([
    {
      id: 1,
      title: 'Open House',
      date: 'March 10, 2026',
      time: '10:00 AM',
      location: 'SW1 Atrium',
      status: 'PENDING',
      selected: false,
    },
    {
      id: 2,
      title: 'Tech Showcase',
      date: 'April 2, 2026',
      time: '1:00 PM',
      location: 'NE01 Lab',
      status: 'APPROVED',
      selected: false,
    },
    {
      id: 3,
      title: 'Club Fair',
      date: 'March 15, 2026',
      time: '12:00 PM',
      location: 'Gymnasium',
      status: 'PENDING',
      selected: false,
    },
  ]);


  readonly sortedActivities = computed(() => {
    const term = this.searchTerm().toLowerCase();

    return [...this.activities()]
      .filter(a =>
        a.title.toLowerCase().includes(term) ||
        a.location.toLowerCase().includes(term) ||
        a.date.toLowerCase().includes(term)
      )
      .sort((a, b) =>
        a.status === 'PENDING' && b.status !== 'PENDING' ? -1 : 1
      );
  });

  toggleSelection(id: number) {
    this.activities.update(list =>
      list.map(a =>
        a.id === id ? { ...a, selected: !a.selected } : a
      )
    );
  }

  approveAll() {
    this.activities.update(list =>
      list.map(a =>
        a.selected ? { ...a, status: 'APPROVED', selected: false } : a
      )
    );
  }
}
