import {ChangeDetectionStrategy, Component, input, signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {NgIcon} from '@ng-icons/core';
import {environment} from '../../../../environments/environment';

@Component({
  selector: 'app-header',
  imports: [RouterLink, NgIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="bg-white shadow-sm">
      <div class="content-wrapper flex items-center justify-between py-3">

        <div class="w-10">
          @if (backRoute()) {
            <a
              [routerLink]="backRoute()"
              class="p-2 rounded-lg hover:bg-gray-100 transition-colors inline-flex"
              aria-label="Go back"
            >
              <ng-icon name="tablerArrowLeft" size="24"/>
            </a>
          }
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="p-2 rounded-lg hover:bg-gray-100 transition-colors"
            aria-label="Open menu"
            (click)="isMenuOpen.set(true)"
          >
            <ng-icon name="tablerMenu2" size="24"/>
          </button>
        </div>

      </div>
    </header>

    <!-- Backdrop -->
    @if (isMenuOpen()) {
      <div
        class="fixed inset-0 bg-black/40 z-40"
        aria-hidden="true"
        (click)="isMenuOpen.set(false)"
      ></div>
    }

    <!-- Sidebar -->
    <nav
      class="fixed top-0 right-0 h-full w-72 bg-bcit-navy z-50 flex flex-col transition-transform duration-300 ease-in-out"
      [class]="isMenuOpen() ? 'translate-x-0' : 'translate-x-full'"
      aria-label="Main navigation"
    >
      <div class="flex items-center justify-between px-5 py-4 border-b border-white/20">
        <span class="text-white text-lg font-semibold">Menu</span>
        <button
          type="button"
          class="p-1 rounded-lg hover:bg-white/10 transition-colors text-white"
          aria-label="Close menu"
          (click)="isMenuOpen.set(false)"
        >
          <ng-icon name="tablerX" size="24"/>
        </button>
      </div>

      <ul class="flex-1 px-3 py-4 space-y-1" role="list">
        <li>
          <a
            routerLink="/activity"
            class="flex items-center gap-3 px-4 py-3 rounded-lg text-white hover:bg-white/10 transition-colors"
            (click)="isMenuOpen.set(false)"
          >
            <ng-icon name="tablerCalendar" size="20"/>
            Activity
          </a>
        </li>
        <li>
          <button
            type="button"
            class="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-white hover:bg-white/10 transition-colors"
            (click)="isMenuOpen.set(false)"
          >
            <ng-icon name="tablerMessage" size="20"/>
            Chats
          </button>
        </li>
        <li>
          <button
            type="button"
            class="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-white hover:bg-white/10 transition-colors"
            (click)="isMenuOpen.set(false)"
          >
            <ng-icon name="tablerUser" size="20"/>
            Profile
          </button>
        </li>
      </ul>

      <div class="px-3 pb-6">
        <button
          type="button"
          class="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-white hover:bg-white/10 transition-colors border border-white/20"
          (click)="onSignOut()"
        >
          <ng-icon name="tablerLogout" size="20"/>
          Sign Out
        </button>
      </div>
    </nav>
  `,
  standalone: true
})
export class HeaderComponent {
  readonly backRoute = input<string | null>(null);
  readonly isMenuOpen = signal(false);

  onSignOut(): void {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = `${environment.apiUrl}/logout`;
    document.body.appendChild(form);
    form.submit();
  }
}
