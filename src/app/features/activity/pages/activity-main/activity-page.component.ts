import {
  ChangeDetectionStrategy,
  Component,
  ViewChild,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { NgIcon } from '@ng-icons/core';
import { GoogleMap, MapInfoWindow, MapMarker } from '@angular/google-maps';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { Activity, ActivityService, ActivityType } from '../../activity.service';
import { ActivityTypeLabelPipe } from '../../pipes/activity-type-label.pipe';
import { CompactNumberPipe } from '../../../../shared/pipes/compact-number.pipe';
import { StompService } from '../../../../core/stomp.service';
import { DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

type DateFilter = 'ALL' | 'TODAY' | 'THIS_WEEK' | 'THIS_MONTH';
type SortOrder = 'UPCOMING' | 'LATEST' | 'NEWEST';

@Component({
  selector: 'app-activity-page',
  imports: [
    RouterLink,
    DatePipe,
    NgIcon,
    GoogleMap,
    MapMarker,
    MapInfoWindow,
    HeaderComponent,
    FooterComponent,
    ActivityTypeLabelPipe,
    CompactNumberPipe,
  ],
  templateUrl: './activity-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActivityPageComponent implements OnInit {
  private readonly activityService = inject(ActivityService);
  private readonly stompService = inject(StompService);
  private readonly destroyRef = inject(DestroyRef);
  readonly error = this.activityService.error;

  @ViewChild(MapInfoWindow) infoWindow?: MapInfoWindow;

  readonly viewMode = signal<'LIST' | 'MAP'>('LIST');
  readonly selectedActivity = signal<Activity | null>(null);

  readonly mapOptions: google.maps.MapOptions = {
    center: { lat: 51.2194, lng: 4.4025 },
    zoom: 15,
    disableDefaultUI: true,
    zoomControl: true,
  };

  readonly mapActivities = computed(() =>
    this.filteredActivities().filter((a) => a.locationLat != null && a.locationLng != null),
  );

  openInfoWindow(marker: MapMarker, activity: Activity): void {
    this.selectedActivity.set(activity);
    this.infoWindow?.open(marker);
  }

  readonly showFilters = signal(false);
  readonly dateFilter = signal<DateFilter>('ALL');
  readonly typeFilter = signal<ActivityType | 'ALL'>('ALL');
  readonly sortOrder = signal<SortOrder>('UPCOMING');

  readonly dateChips: { value: DateFilter; label: string }[] = [
    { value: 'ALL', label: 'Any time' },
    { value: 'TODAY', label: 'Today' },
    { value: 'THIS_WEEK', label: 'This Week' },
    { value: 'THIS_MONTH', label: 'This Month' },
  ];

  readonly typeChips: { value: ActivityType | 'ALL'; label: string }[] = [
    { value: 'ALL', label: 'All' },
    { value: 'CLASS', label: 'Class' },
    { value: 'EVENT', label: 'Event' },
    { value: 'SPORT', label: 'Sport' },
    { value: 'STUDY_GROUP', label: 'Study Group' },
    { value: 'OTHER', label: 'Other' },
  ];

  readonly sortChips: { value: SortOrder; label: string }[] = [
    { value: 'UPCOMING', label: 'Upcoming first' },
    { value: 'LATEST', label: 'Latest first' },
    { value: 'NEWEST', label: 'Newest added' },
  ];

  readonly activeFilterCount = computed(() => {
    let count = 0;
    if (this.dateFilter() !== 'ALL') count++;
    if (this.typeFilter() !== 'ALL') count++;
    if (this.sortOrder() !== 'UPCOMING') count++;
    return count;
  });

  readonly filteredActivities = computed(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfNextDay = new Date(startOfToday);
    startOfNextDay.setDate(startOfNextDay.getDate() + 1);
    const startOfNextWeek = new Date(startOfToday);
    startOfNextWeek.setDate(startOfNextWeek.getDate() + 7);
    const startOfNextMonth = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());

    let list = this.activityService.activities().filter((a) => {
      const date = new Date(a.startDateTime);

      const matchesDate =
        this.dateFilter() === 'ALL' ||
        (this.dateFilter() === 'TODAY' && date >= startOfToday && date < startOfNextDay) ||
        (this.dateFilter() === 'THIS_WEEK' && date >= startOfToday && date < startOfNextWeek) ||
        (this.dateFilter() === 'THIS_MONTH' && date >= startOfToday && date < startOfNextMonth);

      const matchesType = this.typeFilter() === 'ALL' || a.activityType === this.typeFilter();

      return matchesDate && matchesType;
    });

    const sort = this.sortOrder();
    list = [...list].sort((a, b) => {
      if (sort === 'UPCOMING')
        return new Date(a.startDateTime).getTime() - new Date(b.startDateTime).getTime();
      if (sort === 'LATEST')
        return new Date(b.startDateTime).getTime() - new Date(a.startDateTime).getTime();
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return list;
  });

  durationLabel(start: string, end: string): string {
    const mins = Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000);
    if (mins < 60) return `${mins}min`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}min` : `${h}h`;
  }

  activityTypeIcon(type: ActivityType): string {
    const map: Record<ActivityType, string> = {
      CLASS: 'tablerBook',
      STUDY_GROUP: 'tablerUsers',
      EVENT: 'tablerTicket',
      SPORT: 'tablerTrophy',
      OTHER: 'tablerCategory',
    };
    return map[type];
  }

  activityTypeBg(type: ActivityType): string {
    const map: Record<ActivityType, string> = {
      CLASS: 'bg-blue-500',
      STUDY_GROUP: 'bg-violet-500',
      EVENT: 'bg-amber-500',
      SPORT: 'bg-emerald-500',
      OTHER: 'bg-slate-500',
    };
    return map[type];
  }

  clearFilters() {
    this.dateFilter.set('ALL');
    this.typeFilter.set('ALL');
    this.sortOrder.set('UPCOMING');
  }

  ngOnInit(): void {
    this.activityService.load();
    this.stompService
      .watch('/topic/activities')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => this.activityService.load());
  }
}
