import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Activity {
  id: number;
  title: string;
  description: string | null;
  location: string | null;
  activityType: string;
  startDateTime: string;
  endDateTime: string;
  createdByName: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  role: 'STUDENT' | 'ADMIN' | 'SUPERADMIN';
  status: 'PENDING' | 'APPROVED' | 'BANNED' | 'REJECTED';
  institutionName?: string;
  createdAt: string;
}

export interface CsvRowResult {
  rowNumber: number;
  email: string;
  name: string;
  status: 'CREATED' | 'SKIPPED' | 'INVALID';
  reason: string | null;
}

export interface CsvUploadResult {
  totalRows: number;
  created: number;
  skipped: number;
  invalid: number;
  details: CsvRowResult[];
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  getActivities(): Observable<Activity[]> {
    return this.http.get<Activity[]>(`${this.apiUrl}/api/admin/activity`, {
      withCredentials: true,
    });
  }

  approveActivity(eventId: number): Observable<Activity> {
    return this.http.post<Activity>(
      `${this.apiUrl}/api/admin/activity/${eventId}/approve`,
      {},
      {
        withCredentials: true,
      },
    );
  }

  rejectActivity(eventId: number, reason: string): Observable<Activity> {
    return this.http.post<Activity>(
      `${this.apiUrl}/api/admin/activity/${eventId}/reject`,
      { reason },
      {
        withCredentials: true,
      },
    );
  }

  getAllUsers(): Observable<User[]> {
    return this.http.get<User[]>(`${this.apiUrl}/api/admin/users`, {
      withCredentials: true,
    });
  }

  approveUser(userId: number): Observable<User> {
    return this.http.post<User>(
      `${this.apiUrl}/api/admin/users/${userId}/approve`,
      {},
      {
        withCredentials: true,
      },
    );
  }

  rejectUser(userId: number, reason: string): Observable<User> {
    return this.http.post<User>(
      `${this.apiUrl}/api/admin/users/${userId}/reject`,
      { reason },
      { withCredentials: true },
    );
  }

  deleteUser(userId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/api/admin/users/${userId}`, {
      withCredentials: true,
    });
  }

  banUser(userId: number): Observable<User> {
    return this.http.post<User>(
      `${this.apiUrl}/api/admin/users/${userId}/ban`,
      {},
      { withCredentials: true },
    );
  }

  unbanUser(userId: number): Observable<User> {
    return this.http.post<User>(
      `${this.apiUrl}/api/admin/users/${userId}/unban`,
      {},
      { withCredentials: true },
    );
  }

  importUsers(file: File): Observable<CsvUploadResult> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<CsvUploadResult>(`${this.apiUrl}/api/admin/users/import`, formData, {
      withCredentials: true,
    });
  }

  downloadTemplate(): Observable<Blob> {
    return this.http.get(`${environment.apiUrl}/api/admin/users/import/template`, {
      withCredentials: true,
      responseType: 'blob',
    });
  }
}
