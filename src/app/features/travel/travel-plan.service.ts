import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type TransportMode = 'CAR' | 'BIKE' | 'TRAIN' | 'WALK';
export type TravelPlanStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type MembershipStatus = 'PENDING' | 'CONFIRMED' | 'LEFT';

export interface TravelPlanMember {
  membershipId: number;
  userId: number;
  userName: string;
  joinedAt: string;
  status: MembershipStatus;
  profilePictureUrl?: string;
}

export interface TravelPlan {
  id: number;
  activityId: number;
  activityName: string | null;
  createdByName: string;
  creatorPictureUrl?: string;
  transportMode: TransportMode;
  departureLocation: string;
  departureLat: number | null;
  departureLng: number | null;
  activityLocation: string | null;
  activityLat: number | null;
  activityLng: number | null;
  departureTime: string;
  maxGroupSize: number;
  currentMemberCount: number;
  full: boolean;
  notes: string | null;
  status: TravelPlanStatus;
  createdAt: string;
  members: TravelPlanMember[];
  costSharingEnabled: boolean;
}

export interface CreateTravelPlanRequest {
  activityId: number;
  transportMode: TransportMode;
  departureLocation: string;
  departureLat: number | null;
  departureLng: number | null;
  departureTime: string;
  maxGroupSize: number;
  notes: string | null;
  costSharingEnabled: boolean;
}

export interface UpdateTravelPlanRequest {
  departureLocation: string;
  departureLat: number | null;
  departureLng: number | null;
  departureTime: string;
  maxGroupSize: number;
  notes: string | null;
}

@Injectable({ providedIn: 'root' })
export class TravelPlanService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/api/travel-plans`;

  findByActivity(activityId: number): Observable<TravelPlan[]> {
    return this.http.get<TravelPlan[]>(`${this.base}/activity/${activityId}`, {
      withCredentials: true,
    });
  }

  findById(id: number): Observable<TravelPlan> {
    return this.http.get<TravelPlan>(`${this.base}/${id}`, { withCredentials: true });
  }

  create(request: CreateTravelPlanRequest): Observable<TravelPlan> {
    return this.http.post<TravelPlan>(this.base, request, { withCredentials: true });
  }

  update(id: number, request: UpdateTravelPlanRequest): Observable<TravelPlan> {
    return this.http.put<TravelPlan>(`${this.base}/${id}`, request, { withCredentials: true });
  }

  join(id: number): Observable<TravelPlan> {
    return this.http.post<TravelPlan>(`${this.base}/${id}/join`, {}, { withCredentials: true });
  }

  leave(id: number): Observable<TravelPlan> {
    return this.http.post<TravelPlan>(`${this.base}/${id}/leave`, {}, { withCredentials: true });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`, { withCredentials: true });
  }

  getMyJoined(): Observable<TravelPlan[]> {
    return this.http.get<TravelPlan[]>(`${this.base}/my-joined`, {
      withCredentials: true,
    });
  }
}
