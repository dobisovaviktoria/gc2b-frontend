import { inject, Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, tap, shareReplay } from 'rxjs';
import { environment } from '../../environments/environment';

export type Role = 'STUDENT' | 'ADMIN' | 'SUPERADMIN';
export type UserStatus = 'PENDING' | 'BANNED' | 'APPROVED';

export interface CurrentUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  status?: UserStatus;
  hasCompletedDetails?: boolean;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);

  // Share the single HTTP call between both signals
  private readonly user$ = this.http
    .get<CurrentUser>(`${environment.apiUrl}/api/user`, { withCredentials: true })
    .pipe(
      tap(user => console.log('UserService - User fetched:', user)),
      catchError(err => {
        console.error('UserService - Error fetching user:', err);
        return of(null);
      }),
      shareReplay(1)  // ← key: one request, shared by both signals below
    );

  readonly currentUser = toSignal(this.user$, { initialValue: null });

  // Derived from the same stream — no second HTTP call
  readonly initialized = toSignal(
    this.user$.pipe(map(() => true)),
    { initialValue: false }
  );

  readonly isAdmin = computed(() => {
    const role = this.currentUser()?.role;
    return role === 'ADMIN' || role === 'SUPERADMIN';
  });

  readonly needsPersonalDetails = computed(() => {
    const user = this.currentUser();
    if (!user) return false;
    if (user.role === 'ADMIN') return false;
    return !user.hasCompletedDetails && user.status === 'PENDING';
  });

  readonly isApproved = computed(() => {
    const user = this.currentUser();
    if (user?.role === 'ADMIN') return true;
    return !!user && user.status === 'APPROVED';
  });

  readonly canAccessApp = computed(() => {
    const user = this.currentUser();
    if (!user) return false;
    if (user.role === 'ADMIN') return true;
    return user.status === 'APPROVED' && !!user.hasCompletedDetails;
  });
}
