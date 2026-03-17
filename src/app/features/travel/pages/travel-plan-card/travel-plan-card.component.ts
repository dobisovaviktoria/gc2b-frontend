import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router } from '@angular/router';
import { NgIcon } from '@ng-icons/core';
import { TravelPlan } from '../../travel-plan.service';
import { UserService } from '../../../../core/user.service';
import { ShortAddressPipe } from '../../../../shared/pipes/short-address.pipe';

@Component({
  selector: 'app-travel-plan-card',
  imports: [NgIcon, ShortAddressPipe],
  templateUrl: './travel-plan-card.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class TravelPlanCardComponent {
  private readonly router = inject(Router);
  private readonly userService = inject(UserService);

  readonly plan = input.required<TravelPlan>();

  get formattedTime(): string {
    return new Date(this.plan().departureTime).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  get capacityLabel(): string {
    const p = this.plan();
    if (p.maxGroupSize === 0) return 'No Limit';
    if (p.full) return 'Full';
    return `${p.currentMemberCount}/${p.maxGroupSize}`;
  }

  get isMember(): boolean {
    const userId = this.userService.currentUser()?.id;
    if (!userId) return false;
    return this.plan().members.some((m) => m.userId === userId && m.status !== 'LEFT');
  }

  navigateToDetail(): void {
    this.router.navigate(['/travel-plan', this.plan().id]);
  }
}
