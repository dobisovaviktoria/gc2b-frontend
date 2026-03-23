import {
  ChangeDetectionStrategy,
  Component,
  computed,
  signal,
  OnInit,
  inject,
} from '@angular/core';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AdminService, CsvUploadResult } from '../../../../core/admin.service';
import { environment } from '../../../../../environments/environment';
import { StompService } from '../../../../core/stomp.service';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { UserService } from '../../../../core/user.service';
import { NgIcon } from '@ng-icons/core';

type UserStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'BANNED';
type FilterType = 'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED' | 'BANNED';

interface AdminUser {
  id: number;
  name: string;
  email: string;
  institution: string;
  status: UserStatus;
  role: string;
  selected: boolean;
}

@Component({
  selector: 'app-admin-people',
  templateUrl: './admin-people.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FooterComponent, HeaderComponent, RouterLink, NgIcon],
  standalone: true,
})
export class AdminPeopleComponent implements OnInit {
  private readonly adminService = inject(AdminService);
  private readonly stompService = inject(StompService);
  readonly userService = inject(UserService);

  readonly searchTerm = signal('');
  readonly loading = signal(false);
  readonly users = signal<AdminUser[]>([]);
  readonly activeFilter = signal<FilterType>('ALL');
  readonly apiUrl = environment.apiUrl;
  readonly showImportModal = signal(false);

  readonly openMenuId = signal<number | null>(null);
  readonly uploading = signal(false);
  readonly uploadResult = signal<CsvUploadResult | null>(null);
  readonly showModal = signal(false);
  readonly detailFilter = signal<'ALL' | 'CREATED' | 'SKIPPED' | 'INVALID'>('ALL');

  readonly filteredDetails = computed(() => {
    const result = this.uploadResult();
    if (!result) return [];
    const f = this.detailFilter();
    return f === 'ALL' ? result.details : result.details.filter((r) => r.status === f);
  });

  constructor() {
    this.stompService
      .watch('/topic/admin/users')
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.loadUsers());
  }

  ngOnInit() {
    this.loadUsers();
  }

  loadUsers() {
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
            role: u.role,
            selected: false,
          }));
          this.users.set(mapped);
        },
        error: (err) => console.error('Error loading users:', err),
      });
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    const file = input.files[0];
    input.value = '';

    this.uploading.set(true);
    this.adminService
      .importUsers(file)
      .pipe(finalize(() => this.uploading.set(false)))
      .subscribe({
        next: (result) => {
          this.uploadResult.set(result);
          this.showModal.set(true);
          this.detailFilter.set('ALL');
          this.loadUsers();
        },
        error: (err) => console.error('Upload failed:', err),
      });
  }

  closeModal() {
    this.showModal.set(false);
    this.uploadResult.set(null);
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
    BANNED: this.users().filter((u) => u.status === 'BANNED').length,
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
            list.map((u) =>
              u.id === id ? { ...u, status: 'APPROVED' as UserStatus, selected: false } : u,
            ),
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
            list.map((u) =>
              u.id === id ? { ...u, status: 'REJECTED' as UserStatus, selected: false } : u,
            ),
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
          list.map((u) =>
            u.id === id ? { ...u, status: 'APPROVED' as UserStatus, selected: false } : u,
          ),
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
          list.map((u) =>
            u.id === id ? { ...u, status: 'REJECTED' as UserStatus, selected: false } : u,
          ),
        ),
      error: (err) => console.error(`Failed to reject user ${id}:`, err),
    });
  }

  downloadTemplate(): void {
    this.adminService.downloadTemplate().subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'students-template.csv';
        a.click();
        window.URL.revokeObjectURL(url);
      },
      error: () => console.error('Failed to download template'),
    });
  }

  banSingle(id: number) {
    if (!confirm('Ban this user? They will be deactivated but their data will be preserved.'))
      return;
    this.adminService.banUser(id).subscribe({
      next: () =>
        this.users.update((list) =>
          list.map((u) => (u.id === id ? { ...u, status: 'BANNED' as UserStatus } : u)),
        ),
      error: (err) => console.error(`Failed to ban user ${id}:`, err),
    });
  }

  unbanSingle(id: number) {
    this.adminService.unbanUser(id).subscribe({
      next: () =>
        this.users.update((list) =>
          list.map((u) => (u.id === id ? { ...u, status: 'APPROVED' as UserStatus } : u)),
        ),
      error: (err) => console.error(`Failed to unban user ${id}:`, err),
    });
  }

  deleteSingle(id: number) {
    if (!confirm('Permanently delete this user? This cannot be undone.')) return;
    this.adminService.deleteUser(id).subscribe({
      next: () => this.users.update((list) => list.filter((u) => u.id !== id)),
      error: (err) => console.error(`Failed to delete user ${id}:`, err),
    });
  }
}
