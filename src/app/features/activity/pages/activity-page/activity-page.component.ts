import {ChangeDetectionStrategy, Component, signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {HeaderComponent} from '../../../../shared/components/header/header.component';

@Component({
  selector: 'app-activity-page',
  imports: [RouterLink, HeaderComponent],
  templateUrl: './activity-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true
})
export class ActivityPageComponent {
  readonly activities = signal([
    {id: 1, title: 'Open House', date: '2026-03-10', location: 'SW1 Atrium'},
    {id: 2, title: 'Club Fair', date: '2026-03-15', location: 'Gymnasium'},
    {id: 3, title: 'Career Day', date: '2026-03-20', location: 'SE12 Commons'},
    {id: 4, title: 'Tech Showcase', date: '2026-04-02', location: 'NE01 Lab'},
    {id: 5, title: 'Campus Cleanup', date: '2026-04-10', location: 'Main Courtyard'},
    {id: 6, title: 'Study Session', date: '2026-04-18', location: 'Library'},
  ]);
}
