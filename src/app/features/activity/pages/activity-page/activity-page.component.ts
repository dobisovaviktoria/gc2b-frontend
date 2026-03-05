import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { FooterComponent } from '../../../../shared/components/footer/footer.component';
import { ActivityService } from '../../activity.service';

@Component({
  selector: 'app-activity-page',
  imports: [RouterLink, NgIcon, HeaderComponent, FooterComponent],
  templateUrl: './activity-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActivityPageComponent implements OnInit {
  private readonly activityService = inject(ActivityService);
  readonly activities = this.activityService.activities;
  readonly error = this.activityService.error;

  ngOnInit(): void {
    this.activityService.load();
  }
}
