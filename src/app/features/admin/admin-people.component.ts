import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {FooterComponent} from '../../shared/components/footer/footer.component';
import { HeaderComponent } from '../../shared/components/header/header.component'
import {RouterLink} from '@angular/router';

interface AdminUser {
  id: number;
  name: string;
  email: string;
  major: string;
  year: number;
  status: 'PENDING' | 'APPROVED';
  selected: boolean;
}

@Component({
  selector: 'app-admin-people',
  standalone: true,
  templateUrl: './admin-people.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FooterComponent, HeaderComponent, RouterLink
  ]
})
export class AdminPeopleComponent {

  readonly searchTerm = signal('');

  readonly users = signal<AdminUser[]>([
    {
      id: 1,
      name: 'John Smith',
      email: 'john.smith@bcit.ca',
      major: 'Business Management',
      year: 3,
      status: 'PENDING',
      selected: false,
    },
    {
      id: 2,
      name: 'Sarah Lee',
      email: 'sarah.lee@bcit.ca',
      major: 'Computer Systems',
      year: 2,
      status: 'APPROVED',
      selected: false,
    },
    {
      id: 3,
      name: 'David Kim',
      email: 'david.kim@bcit.ca',
      major: 'Marketing',
      year: 1,
      status: 'PENDING',
      selected: false,
    },
  ]);

  // Filter + Pending First
  readonly filteredUsers = computed(() => {
    const term = this.searchTerm().toLowerCase();

    return [...this.users()]
      .filter(u =>
        u.name.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term) ||
        u.major.toLowerCase().includes(term)
      )
      .sort((a, b) =>
        a.status === 'PENDING' && b.status !== 'PENDING' ? -1 : 1
      );
  });

  toggleSelection(id: number) {
    this.users.update(list =>
      list.map(u =>
        u.id === id ? { ...u, selected: !u.selected } : u
      )
    );
  }

  approveSelected() {
    this.users.update(list =>
      list.map(u =>
        u.selected ? { ...u, status: 'APPROVED', selected: false } : u
      )
    );
  }
}
