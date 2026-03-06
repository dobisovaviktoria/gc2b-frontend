import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {environment} from '../../environments/environment';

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

export interface RejectEventRequest {
  reason: string;
}

export interface BanUserRequest {
  reason: string;
  banDurationDays?: number | null;
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  // Get all pending events
  getPendingEvents(): Observable<Activity[]> {
    return this.http.get<Activity[]>(`${this.apiUrl}/api/admin/events/pending`, {
      withCredentials: true,
    });
  }

  // Approve an event
  approveEvent(eventId: number): Observable<Activity> {
    return this.http.post<Activity>(`${this.apiUrl}/api/admin/events/${eventId}/approve`, {}, {
      withCredentials: true,
    });
  }

  // Reject an event
  rejectEvent(eventId: number, reason: string): Observable<Activity> {
    return this.http.post<Activity>(`${this.apiUrl}/api/admin/events/${eventId}/reject`, { reason }, {
      withCredentials: true,
    });
  }

  // Get all users
  getAllUsers(): Observable<User[]> {
    return this.http.get<User[]>(`${this.apiUrl}/api/admin/users`, {
      withCredentials: true,
    });
  }

  // Approve a user (new method)
  approveUser(userId: number): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/api/admin/users/${userId}/approve`, {}, {
      withCredentials: true,
    });
  }

  // Ban a user
  banUser(userId: number, reason: string, durationDays?: number): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/api/admin/users/${userId}/ban`,
      { reason, banDurationDays: durationDays }, {
        withCredentials: true,
      });
  }

  // Unban a user
  unbanUser(userId: number): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/api/admin/users/${userId}/unban`, {}, {
      withCredentials: true,
    });
  }

  // Delete a user
  deleteUser(userId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/api/admin/users/${userId}`, {
      withCredentials: true,
    });
  }
}
