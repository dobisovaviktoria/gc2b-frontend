import { ChangeDetectionStrategy, Component, computed, signal, OnInit, inject } from '@angular/core';
import { FooterComponent } from '../../shared/components/footer/footer.component';
import { HeaderComponent } from '../../shared/components/header/header.component';
import { finalize } from 'rxjs';
import {AdminService} from '../../core/admin.service';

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
  imports: [FooterComponent, HeaderComponent],
})

export class AdminPeopleComponent implements OnInit {
  private readonly adminService = inject(AdminService);

  readonly searchTerm = signal('');
  readonly loading = signal(false);
  readonly users = signal<AdminUser[]>([]);

  ngOnInit() {
    this.loadUsers();
  }

  private loadUsers() {
    this.loading.set(true);
    this.adminService.getAllUsers().pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: (users) => {
        const mapped: AdminUser[] = users.map(u => {
          const major = u.institutionName || 'Not specified';
          const year = u.createdAt
            ? new Date().getFullYear() - new Date(u.createdAt).getFullYear() + 1
            : 1;

          // Map backend status directly (now they match!)
          let frontendStatus: 'PENDING' | 'APPROVED';
          if (u.status === 'APPROVED') {
            frontendStatus = 'APPROVED';
          } else {
            frontendStatus = 'PENDING'; // PENDING, BANNED, REJECTED all show as PENDING in UI
          }

          return {
            id: u.id,
            name: u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email,
            email: u.email,
            major,
            year: Math.min(Math.max(year, 1), 4),
            status: frontendStatus,
            selected: false
          };
        });

        this.users.set(mapped);
      },
      error: (err) => {
        console.error('Error loading users:', err);
      }
    });
  }

  readonly filteredUsers = computed(() => {
    const term = this.searchTerm().toLowerCase();

    return [...this.users()]
      .filter(
        (u) =>
          u.name.toLowerCase().includes(term) ||
          u.email.toLowerCase().includes(term) ||
          u.major.toLowerCase().includes(term),
      )
      .sort((a, b) => (a.status === 'PENDING' && b.status !== 'PENDING' ? -1 : 1));
  });

  readonly selectedCount = computed(() =>
    this.users().filter(u => u.selected).length
  );

  toggleSelection(id: number) {
    this.users.update((list) =>
      list.map((u) => (u.id === id ? { ...u, selected: !u.selected } : u)),
    );
  }

  approveSelected() {
    const selectedIds = this.users()
      .filter(u => u.selected)
      .map(u => u.id);

    if (selectedIds.length === 0) return;

    this.loading.set(true);

    // Approve each selected user
    selectedIds.forEach(id => {
      this.adminService.approveUser(id).subscribe({
        next: () => {
          this.users.update(list =>
            list.map(u =>
              u.id === id ? { ...u, status: 'APPROVED', selected: false } : u
            )
          );
        },
        error: (err) => console.error(`Failed to approve user ${id}:`, err),
        complete: () => {
          // When all are processed
          if (selectedIds.every(id => !this.users().find(u => u.id === id)?.selected)) {
            this.loading.set(false);
          }
        }
      });
    });
  }

  approveSingle(id: number) {
    this.loading.set(true);
    this.adminService.approveUser(id).subscribe({
      next: () => {
        this.users.update(list =>
          list.map(u => u.id === id ? { ...u, status: 'APPROVED', selected: false } : u)
        );
        this.loading.set(false);
      },
      error: (err) => {
        console.error(`Failed to approve user ${id}:`, err);
        this.loading.set(false);
      }
    });
  }
}
