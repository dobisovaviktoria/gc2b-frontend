import {
  ChangeDetectionStrategy,
  Component,
  NgZone,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { Router } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { GoogleMap, MapDirectionsRenderer, MapDirectionsService } from '@angular/google-maps';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { TravelPlan, TravelPlanService, TransportMode } from '../../travel-plan.service';
import { UserService } from '../../../../core/user.service';
import { ChatService } from '../../../chat/chat.service';

@Component({
  selector: 'app-travel-plan-detail',
  standalone: true,
  imports: [NgIcon, HeaderComponent, FooterComponent, GoogleMap, MapDirectionsRenderer],
  templateUrl: './travel-plan-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TravelPlanDetailComponent {
  private readonly travelPlanService = inject(TravelPlanService);
  private readonly userService = inject(UserService);
  private readonly chatService = inject(ChatService);
  private readonly directionsService = inject(MapDirectionsService);
  private readonly zone = inject(NgZone);
  private readonly router = inject(Router);

  readonly id = input.required<string>();

  readonly plan = signal<TravelPlan | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly actionLoading = signal(false);
  readonly showMembersModal = signal(false);
  readonly directionsResult = signal<google.maps.DirectionsResult | undefined>(undefined);

  readonly mapOptions: google.maps.MapOptions = {
    disableDefaultUI: true,
    zoomControl: true,
    scrollwheel: false,
  };

  readonly currentUserId = computed(() => this.userService.currentUser()?.id);

  readonly isMember = computed(() => {
    const userId = this.currentUserId();
    const p = this.plan();
    if (!userId || !p) return false;
    return p.members.some((m) => m.userId === userId && m.status !== 'LEFT');
  });

  readonly isCreator = computed(() => {
    const p = this.plan();
    return p?.members[0]?.userId === this.currentUserId();
  });

  readonly activeMembers = computed(
    () => this.plan()?.members.filter((m) => m.status !== 'LEFT') ?? [],
  );

  readonly creatorId = computed(() => this.plan()?.members[0]?.userId);

  readonly capacityLabel = computed(() => {
    const p = this.plan();
    if (!p) return '';
    if (p.maxGroupSize === 0) return 'No Limit';
    if (p.full) return 'Full';
    return `${p.currentMemberCount}/${p.maxGroupSize} People`;
  });

  readonly hasCoordinates = computed(() => {
    const p = this.plan();
    return (
      p?.departureLat != null &&
      p?.departureLng != null &&
      p?.activityLat != null &&
      p?.activityLng != null
    );
  });

  constructor() {
    toObservable(this.id)
      .pipe(
        switchMap((id) => this.travelPlanService.findById(Number(id))),
        takeUntilDestroyed(),
      )
      .subscribe({
        next: (plan) => {
          this.plan.set(plan);
          this.loading.set(false);
          this.loadDirections(plan);
        },
        error: () => {
          this.error.set('Could not load travel plan.');
          this.loading.set(false);
        },
      });
  }

  private loadDirections(plan: TravelPlan): void {
    if (
      plan.departureLat == null ||
      plan.departureLng == null ||
      plan.activityLat == null ||
      plan.activityLng == null
    ) {
      return;
    }

    if (typeof google === 'undefined') return;

    const request: google.maps.DirectionsRequest = {
      origin: { lat: plan.departureLat, lng: plan.departureLng },
      destination: { lat: plan.activityLat, lng: plan.activityLng },
      travelMode: this.getTravelMode(plan.transportMode),
    };

    this.directionsService.route(request).subscribe((response) => {
      if (response.status === 'OK' && response.result) {
        this.zone.run(() => this.directionsResult.set(response.result));
      }
    });
  }

  private getTravelMode(mode: TransportMode): google.maps.TravelMode {
    const map: Record<TransportMode, google.maps.TravelMode> = {
      CAR: google.maps.TravelMode.DRIVING,
      SCOOTER: google.maps.TravelMode.DRIVING,
      BIKE: google.maps.TravelMode.BICYCLING,
      WALK: google.maps.TravelMode.WALKING,
      TRAIN: google.maps.TravelMode.TRANSIT,
    };
    return map[mode] ?? google.maps.TravelMode.DRIVING;
  }

  get formattedDepartureTime(): string {
    const p = this.plan();
    if (!p) return '';
    return new Date(p.departureTime).toLocaleString([], {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  get transportIcon(): string {
    const icons: Record<string, string> = {
      CAR: 'tablerCar',
      BIKE: 'tablerBike',
      WALK: 'tablerWalk',
      TRAIN: 'tablerBus',
      SCOOTER: 'tablerScooter',
    };
    return icons[this.plan()?.transportMode ?? 'WALK'];
  }

  get transportLabel(): string {
    const labels: Record<string, string> = {
      CAR: 'Car',
      BIKE: 'Cycling',
      WALK: 'Walking',
      TRAIN: 'Bus / Train',
      SCOOTER: 'Scooter',
    };
    return labels[this.plan()?.transportMode ?? 'WALK'];
  }

  openChat(): void {
    const p = this.plan();
    if (!p) return;
    this.chatService.getChatByTravelPlan(p.id).subscribe({
      next: (chat) => this.router.navigate(['/chat', chat.id]),
      error: () => this.error.set('Could not open chat.'),
    });
  }

  onJoin(): void {
    const p = this.plan();
    if (!p || this.actionLoading()) return;
    this.actionLoading.set(true);
    this.error.set(null);

    this.travelPlanService.join(p.id).subscribe({
      next: (updated) => {
        this.plan.set(updated);
        this.actionLoading.set(false);
      },
      error: () => {
        this.error.set('Could not join. Please try again.');
        this.actionLoading.set(false);
      },
    });
  }

  onLeave(): void {
    const p = this.plan();
    if (!p || this.actionLoading()) return;
    this.actionLoading.set(true);
    this.error.set(null);

    this.travelPlanService.leave(p.id).subscribe({
      next: (updated) => {
        this.plan.set(updated);
        this.actionLoading.set(false);
      },
      error: () => {
        this.error.set('Could not leave. Please try again.');
        this.actionLoading.set(false);
      },
    });
  }
}
