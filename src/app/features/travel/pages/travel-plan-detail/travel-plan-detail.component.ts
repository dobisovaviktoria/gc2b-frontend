import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  NgZone,
  OnDestroy,
  ViewChild,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NgIcon } from '@ng-icons/core';
import { GoogleMap, MapDirectionsRenderer, MapDirectionsService } from '@angular/google-maps';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import {
  TravelPlan,
  TravelPlanService,
  TransportMode,
  UpdateTravelPlanRequest,
} from '../../travel-plan.service';
import { UserService } from '../../../../core/user.service';
import { ChatService } from '../../../chat/chat.service';
import { calculateCarbon, CarbonResult } from '../../carbon.utils';
import { StompService } from '../../../../core/stomp.service';

@Component({
  selector: 'app-travel-plan-detail',
  imports: [
    NgIcon,
    RouterLink,
    HeaderComponent,
    FooterComponent,
    GoogleMap,
    MapDirectionsRenderer,
    ReactiveFormsModule,
  ],
  templateUrl: './travel-plan-detail.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
})
export class TravelPlanDetailComponent implements AfterViewInit, OnDestroy {
  private readonly travelPlanService = inject(TravelPlanService);
  private readonly userService = inject(UserService);
  private readonly chatService = inject(ChatService);
  private readonly directionsService = inject(MapDirectionsService);
  private readonly zone = inject(NgZone);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder);
  private readonly stompService = inject(StompService);

  @ViewChild('departureLocationInput') departureLocationRef?: ElementRef<HTMLInputElement>;

  private autocomplete?: google.maps.places.Autocomplete;
  private editLat: number | null = null;
  private editLng: number | null = null;

  readonly id = input.required<string>();

  readonly plan = signal<TravelPlan | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly actionLoading = signal(false);
  readonly showMembersModal = signal(false);
  readonly showOptionsMenu = signal(false);
  readonly isEditing = signal(false);
  readonly isUnlimited = signal(false);
  readonly directionsResult = signal<google.maps.DirectionsResult | undefined>(undefined);
  readonly mapFailed = signal(false);
  readonly showCarbonModal = signal(false);
  readonly carbonResult = signal<CarbonResult | null>(null);
  readonly showCostSharingModal = signal(false);

  readonly editForm = this.fb.nonNullable.group({
    departureLocation: ['', [Validators.required, Validators.minLength(2)]],
    departureTime: ['', Validators.required],
    maxGroupSize: [0],
    notes: [''],
  });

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

  readonly googleMapsUrl = computed(() => {
    const p = this.plan();
    if (!p?.departureLat || !p?.departureLng || !p?.activityLat || !p?.activityLng) return null;
    const mode =
      { CAR: 'driving', BIKE: 'bicycling', WALK: 'walking', TRAIN: 'transit' }[p.transportMode] ??
      'driving';
    return `https://www.google.com/maps/dir/?api=1&origin=${p.departureLat},${p.departureLng}&destination=${p.activityLat},${p.activityLng}&travelmode=${mode}`;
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

    toObservable(this.id)
      .pipe(
        takeUntilDestroyed(),
        switchMap((id) => this.stompService.watch(`/topic/travelplan/${id}`)),
      )
      .subscribe((message) => {
        if (message.body === 'DELETED') {
          const activityId = this.plan()?.activityId;
          this.router.navigate(activityId ? ['/activity', activityId] : ['/activity']);
        } else {
          this.travelPlanService.findById(Number(this.id())).subscribe((plan) => {
            this.plan.set(plan);
            this.loadDirections(plan);
          });
        }
      });
  }

  ngAfterViewInit(): void {
    this.initAutocomplete();
  }

  ngOnDestroy(): void {
    this.destroyAutocomplete();
  }

  private initAutocomplete(): void {
    if (!this.departureLocationRef) return;
    if (typeof google === 'undefined' || !google.maps?.places) return;

    this.autocomplete = new google.maps.places.Autocomplete(
      this.departureLocationRef.nativeElement,
      { fields: ['formatted_address', 'geometry'], componentRestrictions: { country: 'be' } },
    );

    this.autocomplete.addListener('place_changed', () => {
      const place = this.autocomplete!.getPlace();
      if (place.geometry?.location) {
        this.zone.run(() => {
          this.editForm.controls.departureLocation.setValue(place.formatted_address ?? '');
          this.editLat = place.geometry!.location!.lat();
          this.editLng = place.geometry!.location!.lng();
        });
      }
    });
  }

  private destroyAutocomplete(): void {
    if (this.autocomplete) {
      google.maps.event.clearInstanceListeners(this.autocomplete);
      this.autocomplete = undefined;
    }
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

    if (typeof google === 'undefined') {
      this.mapFailed.set(true);
      return;
    }

    const request: google.maps.DirectionsRequest = {
      origin: { lat: plan.departureLat, lng: plan.departureLng },
      destination: { lat: plan.activityLat, lng: plan.activityLng },
      travelMode: this.getTravelMode(plan.transportMode),
    };

    this.directionsService.route(request).subscribe({
      next: (response) => {
        if (response.status === 'OK' && response.result) {
          this.zone.run(() => this.directionsResult.set(response.result));
        } else {
          this.zone.run(() => this.mapFailed.set(true));
        }
      },
      error: () => this.zone.run(() => this.mapFailed.set(true)),
    });
  }

  private getTravelMode(mode: TransportMode): google.maps.TravelMode {
    const map: Record<TransportMode, google.maps.TravelMode> = {
      CAR: google.maps.TravelMode.DRIVING,
      BIKE: google.maps.TravelMode.BICYCLING,
      WALK: google.maps.TravelMode.WALKING,
      TRAIN: google.maps.TravelMode.TRANSIT,
    };
    return map[mode] ?? google.maps.TravelMode.DRIVING;
  }

  get formattedDepartureTime(): string {
    const p = this.plan();
    if (!p) return '';

    const d = new Date(p.departureTime);
    const date = d.toLocaleDateString('en-GB', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
    const time = d.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    return `${date} · ${time}`;
  }

  get transportIcon(): string {
    const p = this.plan();
    const icons: Record<string, string> = {
      CAR: 'tablerCar',
      BIKE: 'tablerBike',
      WALK: 'tablerWalk',
      TRAIN: 'tablerBus',
    };
    return icons[p?.transportMode ?? 'WALK'];
  }

  get transportLabel(): string {
    const p = this.plan();
    if (p?.transportMode === 'CAR' && p?.costSharingEnabled) return 'Carpooling';
    const labels: Record<string, string> = {
      CAR: 'Car',
      BIKE: 'Cycling',
      WALK: 'Walking',
      TRAIN: 'Bus / Train',
    };
    return labels[p?.transportMode ?? 'WALK'];
  }

  openChat(): void {
    const p = this.plan();
    if (!p) return;
    this.chatService.getChatByTravelPlan(p.id).subscribe({
      next: (chat) => this.router.navigate(['/chat', chat.id]),
      error: (err) => {
        if (err?.status === 404) {
          this.error.set('Chat is no longer available.');
        } else {
          this.error.set('Could not open chat.');
        }
      },
    });
  }

  onEdit(): void {
    const p = this.plan();
    if (!p) return;
    const dt = new Date(p.departureTime);
    const local = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    const unlimited = p.maxGroupSize === 0;
    this.isUnlimited.set(unlimited);
    this.editLat = p.departureLat;
    this.editLng = p.departureLng;
    this.editForm.patchValue({
      departureLocation: p.departureLocation,
      departureTime: local,
      maxGroupSize: p.maxGroupSize,
      notes: p.notes ?? '',
    });
    if (!unlimited) {
      this.editForm.controls.maxGroupSize.setValidators([Validators.required, Validators.min(2)]);
      this.editForm.controls.maxGroupSize.updateValueAndValidity();
    }
    this.isEditing.set(true);
    this.showOptionsMenu.set(false);
    setTimeout(() => this.initAutocomplete());
  }

  toggleUnlimited(): void {
    this.isUnlimited.update((v) => !v);
    if (this.isUnlimited()) {
      this.editForm.controls.maxGroupSize.setValue(0);
      this.editForm.controls.maxGroupSize.clearValidators();
    } else {
      this.editForm.controls.maxGroupSize.setValue(2);
      this.editForm.controls.maxGroupSize.setValidators([Validators.required, Validators.min(2)]);
    }
    this.editForm.controls.maxGroupSize.updateValueAndValidity();
  }

  onSave(): void {
    if (this.editForm.invalid || this.actionLoading()) return;
    const p = this.plan();
    if (!p) return;

    const { departureLocation, departureTime, maxGroupSize, notes } = this.editForm.getRawValue();

    if (new Date(departureTime) <= new Date()) {
      this.error.set('Departure time must be in the future.');
      return;
    }

    const request: UpdateTravelPlanRequest = {
      departureLocation,
      departureLat: this.editLat,
      departureLng: this.editLng,
      departureTime: new Date(departureTime).toISOString().slice(0, 19) + 'Z',
      maxGroupSize,
      notes: notes.trim() || null,
    };

    this.actionLoading.set(true);
    this.error.set(null);

    this.travelPlanService.update(p.id, request).subscribe({
      next: (updated) => {
        this.plan.set(updated);
        this.isEditing.set(false);
        this.actionLoading.set(false);
        this.loadDirections(updated);
      },
      error: () => {
        this.error.set('Could not save changes. Please try again.');
        this.actionLoading.set(false);
      },
    });
  }

  onCancelEdit(): void {
    this.isEditing.set(false);
    this.error.set(null);
    this.destroyAutocomplete();
  }

  onDelete(): void {
    const p = this.plan();
    if (!p) return;
    if (!confirm('Are you sure you want to delete this travel plan?')) return;
    this.travelPlanService.delete(p.id).subscribe({
      next: () => this.router.navigate(['/activity', p.activityId]),
      error: () => this.error.set('Could not delete. Please try again.'),
    });
  }

  onJoin(): void {
    const p = this.plan();
    if (!p || this.actionLoading()) return;

    if (p.transportMode === 'CAR' && p.costSharingEnabled) {
      this.showCostSharingModal.set(true);
      return;
    }

    this.executeJoin();
  }

  confirmJoin(): void {
    this.showCostSharingModal.set(false);
    this.executeJoin();
  }

  private executeJoin(): void {
    const p = this.plan();
    if (!p) return;
    this.actionLoading.set(true);
    this.error.set(null);

    this.travelPlanService.join(p.id).subscribe({
      next: (updated) => {
        this.plan.set(updated);
        this.actionLoading.set(false);

        const result = calculateCarbon(
          p.transportMode,
          p.costSharingEnabled,
          updated.currentMemberCount,
          p.departureLat ?? 50.85,
          p.departureLng ?? 4.35,
          p.activityLat ?? 50.86,
          p.activityLng ?? 4.36,
        );
        this.carbonResult.set(result);
        this.showCarbonModal.set(true);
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

  closeCarbonModal(): void {
    this.showCarbonModal.set(false);
    this.carbonResult.set(null);
  }
}
