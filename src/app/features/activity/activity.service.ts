import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type ActivityType = 'CLASS' | 'EVENT' | 'SPORT' | 'STUDY_GROUP' | 'OTHER';

export interface Activity {
  id: number;
  institutionId: number | null;
  title: string;
  description: string | null;
  location: string | null;
  locationLat: number | null;
  locationLng: number | null;
  activityType: ActivityType;
  startDateTime: string;
  endDateTime: string;
  createdById: number;
  createdByName: string;
  createdAt: string;
  active: boolean;
  status?: string;
  customType: string | null;
  travelPlanParticipantCount: number;
  imageUrl: string | null;
}

export interface UpdateActivityRequest {
  title: string;
  description: string | null;
  location: string | null;
  locationLat: number | null;
  locationLng: number | null;
  startDateTime: string;
  endDateTime: string;
}

export interface CreateActivityRequest {
  title: string;
  description: string | null;
  location: string | null;
  locationLat: number | null;
  locationLng: number | null;
  activityType: ActivityType;
  customType: string | null;
  startDateTime: string;
  endDateTime: string;
}

@Injectable({ providedIn: 'root' })
export class ActivityService {
  private readonly http = inject(HttpClient);

  readonly activities = signal<Activity[]>([]);
  readonly error = signal<string | null>(null);

  load(): void {
    this.error.set(null);
    this.http
      .get<Activity[]>(`${environment.apiUrl}/api/activities`, { withCredentials: true })
      .subscribe({
        next: (list) => this.activities.set(list),
        error: () => this.error.set('Failed to load activities. Please try again later.'),
      });
  }

  findById(id: number): Observable<Activity> {
    return this.http.get<Activity>(`${environment.apiUrl}/api/activities/${id}`, {
      withCredentials: true,
    });
  }

  create(request: CreateActivityRequest): Observable<Activity> {
    return this.http.post<Activity>(`${environment.apiUrl}/api/activities`, request, {
      withCredentials: true,
    });
  }

  update(id: number, request: UpdateActivityRequest): Observable<Activity> {
    return this.http.put<Activity>(`${environment.apiUrl}/api/activities/${id}`, request, {
      withCredentials: true,
    });
  }

  reactivate(id: number, request: UpdateActivityRequest): Observable<Activity> {
    return this.http.post<Activity>(
      `${environment.apiUrl}/api/activities/${id}/reactivate`,
      request,
      {
        withCredentials: true,
      },
    );
  }

  getMyParticipated(): Observable<Activity[]> {
    return this.http.get<Activity[]>(`${environment.apiUrl}/api/activities/my-participated`, {
      withCredentials: true,
    });
  }

  uploadImage(id: number, file: File): Observable<Activity> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<Activity>(`${environment.apiUrl}/api/activities/${id}/image`, formData, {
      withCredentials: true,
    });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiUrl}/api/activities/${id}`, {
      withCredentials: true,
    });
  }
}
