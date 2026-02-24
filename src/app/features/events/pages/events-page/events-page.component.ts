import {ChangeDetectionStrategy, Component, signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {HeaderComponent} from '../../../../shared/components/header/header.component';

@Component({
  selector: 'app-events-page',
  imports: [RouterLink, HeaderComponent],
  templateUrl: './events-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EventsPageComponent {
  readonly events = signal([
    {id: 1, title: 'Open House', date: '2026-03-10', location: 'SW1 Atrium', imageUrl: null},
    {id: 2, title: 'Club Fair', date: '2026-03-15', location: 'Gymnasium', imageUrl: null},
    {id: 3, title: 'Career Day', date: '2026-03-20', location: 'SE12 Commons', imageUrl: null},
    {id: 4, title: 'Tech Showcase', date: '2026-04-02', location: 'NE01 Lab', imageUrl: null},
    {id: 5, title: 'Campus Cleanup', date: '2026-04-10', location: 'Main Courtyard', imageUrl: null},
    {id: 6, title: 'Study Session', date: '2026-04-18', location: 'Library', imageUrl: null},
  ]);
}
