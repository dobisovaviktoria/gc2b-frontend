import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {RouterLink} from '@angular/router';
import {NgIcon} from '@ng-icons/core';
import {HeaderComponent} from '../../../../shared/components/header/header.component';
import {ActivityService} from '../../activity.service';

@Component({
  selector: 'app-activity-page',
  imports: [RouterLink, NgIcon, HeaderComponent],
  templateUrl: './activity-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true
})
export class ActivityPageComponent {
  readonly activities = inject(ActivityService).activities;
}
