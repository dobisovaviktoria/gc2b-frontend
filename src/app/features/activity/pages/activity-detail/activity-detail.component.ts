import {ChangeDetectionStrategy, Component} from '@angular/core';
import {HeaderComponent} from '../../../../shared/components/header/header.component';

@Component({
  selector: 'app-activity-detail',
  imports: [HeaderComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-header />
    <main class="content-wrapper py-8 text-center">
      <p class="text-lg font-medium">Activity Detail — coming soon</p>
    </main>
  `,
})
export class ActivityDetailComponent {}
