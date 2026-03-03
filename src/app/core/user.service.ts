import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { computed } from '@angular/core';
import { catchError, of } from 'rxjs';
import { environment } from '../../environments/environment';

export type Role = 'STUDENT' | 'ADMIN' | 'SUPERADMIN';

export interface CurrentUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);

  readonly currentUser = toSignal(
    this.http
      .get<CurrentUser>(`${environment.apiUrl}/api/user`, { withCredentials: true })
      .pipe(catchError(() => of(null))),
    { initialValue: null },
  );

  readonly isAdmin = computed(() => {
    const role = this.currentUser()?.role;
    return role === 'ADMIN' || role === 'SUPERADMIN';
  });
}
