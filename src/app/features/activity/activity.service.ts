import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { environment } from '../../../environments/environment';

export interface Activity {
  id: number;
  institutionId: number;
  title: string;
  description: string | null;
  location: string | null;
  startDateTime: string;
  endDateTime: string;
  createdByName: string;
  createdAt: string;
  active: boolean;
}

@Injectable({ providedIn: 'root' })
export class ActivityService {
  private readonly http = inject(HttpClient);

  readonly activities = toSignal(
    this.http.get<Activity[]>(`${environment.apiUrl}/api/activities`, { withCredentials: true }),
    { initialValue: [] as Activity[] },
  );

  getById(id: number): Activity | undefined {
    return this.activities().find((a) => a.id === id);
  }
}
