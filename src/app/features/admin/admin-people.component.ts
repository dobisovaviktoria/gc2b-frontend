import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
  OnInit,
  inject,
} from '@angular/core';
import { FooterComponent } from '../../shared/components/footer/footer.component';
import { HeaderComponent } from '../../shared/components/header/header.component';
import { finalize } from 'rxjs';
import { AdminService } from '../../core/admin.service';

type UserStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
type FilterType = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED';

interface AdminUser {
  id: number;
  name: string;
  email: string;
  institution: string;
  status: UserStatus;
  selected: boolean;
}

@Component({
  selector: 'app-admin-people',
  standalone: true,
  templateUrl: './admin-people.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FooterComponent, HeaderComponent],
})
export class AdminPeopleComponent implements OnInit {
  private readonly adminService = inject(AdminService);

  readonly searchTerm = signal('');
  readonly loading = signal(false);
  readonly users = signal<AdminUser[]>([]);
  readonly activeFilter = signal<FilterType>('ALL');

  readonly filters: FilterType[] = ['ALL', 'PENDING', 'APPROVED', 'REJECTED'];

  ngOnInit() {
    this.loadUsers();
  }

  private loadUsers() {
    this.loading.set(true);
    this.adminService
      .getAllUsers()
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (users) => {
          const mapped: AdminUser[] = users.map((u) => ({
            id: u.id,
            name: u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email,
            email: u.email,
            institution: u.institutionName ? 'BCIT' : 'Not assigned',
            status: (u.status as UserStatus) ?? 'PENDING',
            selected: false,
          }));
          this.users.set(mapped);
        },
        error: (err) => console.error('Error loading users:', err),
      });
  }

  readonly filteredUsers = computed(() => {
    const term = this.searchTerm().toLowerCase();
    const filter = this.activeFilter();

    return [...this.users()]
      .filter((u) => {
        const matchesSearch =
          u.name.toLowerCase().includes(term) ||
          u.email.toLowerCase().includes(term) ||
          u.institution.toLowerCase().includes(term);
        const matchesFilter = filter === 'ALL' || u.status === filter;
        return matchesSearch && matchesFilter;
      })
      .sort((a, b) => {
        if (a.status === 'PENDING' && b.status !== 'PENDING') return -1;
        if (a.status !== 'PENDING' && b.status === 'PENDING') return 1;
        return 0;
      });
  });

  readonly counts = computed(() => ({
    ALL: this.users().length,
    PENDING: this.users().filter((u) => u.status === 'PENDING').length,
    APPROVED: this.users().filter((u) => u.status === 'APPROVED').length,
    REJECTED: this.users().filter((u) => u.status === 'REJECTED').length,
  }));

  readonly selectedCount = computed(() => this.users().filter((u) => u.selected).length);

  toggleSelection(id: number) {
    this.users.update((list) =>
      list.map((u) => (u.id === id ? { ...u, selected: !u.selected } : u)),
    );
  }

  approveSelected() {
    const selectedIds = this.users()
      .filter((u) => u.selected)
      .map((u) => u.id);
    if (!selectedIds.length) return;
    this.loading.set(true);
    selectedIds.forEach((id) => {
      this.adminService.approveUser(id).subscribe({
        next: () =>
          this.users.update((list) =>
            list.map((u) => (u.id === id ? { ...u, status: 'APPROVED', selected: false } : u)),
          ),
        error: (err) => console.error(`Failed to approve user ${id}:`, err),
        complete: () => this.loading.set(false),
      });
    });
  }

  rejectSelected() {
    const reason = prompt('Reason for rejection:');
    if (!reason) return;
    const selectedIds = this.users()
      .filter((u) => u.selected)
      .map((u) => u.id);
    if (!selectedIds.length) return;
    selectedIds.forEach((id) => {
      this.adminService.rejectUser(id, reason).subscribe({
        next: () =>
          this.users.update((list) =>
            list.map((u) => (u.id === id ? { ...u, status: 'REJECTED', selected: false } : u)),
          ),
        error: (err) => console.error(`Failed to reject user ${id}:`, err),
      });
    });
  }

  approveSingle(id: number) {
    this.loading.set(true);
    this.adminService.approveUser(id).subscribe({
      next: () => {
        this.users.update((list) =>
          list.map((u) => (u.id === id ? { ...u, status: 'APPROVED', selected: false } : u)),
        );
        this.loading.set(false);
      },
      error: (err) => {
        console.error(`Failed to approve user ${id}:`, err);
        this.loading.set(false);
      },
    });
  }

  rejectSingle(id: number) {
    const reason = prompt('Reason for rejection:');
    if (!reason) return;
    this.adminService.rejectUser(id, reason).subscribe({
      next: () =>
        this.users.update((list) =>
          list.map((u) => (u.id === id ? { ...u, status: 'REJECTED', selected: false } : u)),
        ),
      error: (err) => console.error(`Failed to reject user ${id}:`, err),
    });
  }
}
