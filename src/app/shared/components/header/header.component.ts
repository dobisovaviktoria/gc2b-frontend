import {ChangeDetectionStrategy, Component, input, signal} from '@angular/core';
import {RouterLink} from '@angular/router';
import {environment} from '../../../../environments/environment';

@Component({
  selector: 'app-header',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="bg-white shadow-sm">
      <div class="content-wrapper flex items-center justify-between py-3">
        <button
          type="button"
          class="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          aria-label="Open menu"
          (click)="isMenuOpen.set(true)"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/>
          </svg>
        </button>

        @if (showAddButton()) {
          <button
            type="button"
            class="btn-primary w-10 h-10 rounded-xl flex items-center justify-center"
            aria-label="Add event"
          >
            <svg class="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"/>
            </svg>
          </button>
        }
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
      class="fixed top-0 left-0 h-full w-72 bg-bcit-navy z-50 flex flex-col transition-transform duration-300 ease-in-out"
      [class]="isMenuOpen() ? 'translate-x-0' : '-translate-x-full'"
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
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
          </svg>
        </button>
      </div>

      <ul class="flex-1 px-3 py-4 space-y-1" role="list">
        <li>
          <a
            routerLink="/activity"
            class="flex items-center gap-3 px-4 py-3 rounded-lg text-white hover:bg-white/10 transition-colors"
            (click)="isMenuOpen.set(false)"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
            </svg>
            Activity
          </a>
        </li>
        <li>
          <button
            type="button"
            class="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-white hover:bg-white/10 transition-colors"
            (click)="isMenuOpen.set(false)"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-4 4v-4z"/>
            </svg>
            Chats
          </button>
        </li>
        <li>
          <button
            type="button"
            class="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-white hover:bg-white/10 transition-colors"
            (click)="isMenuOpen.set(false)"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                    d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/>
            </svg>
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
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
          </svg>
          Sign Out
        </button>
      </div>
    </nav>
  `,
  standalone: true
})
export class HeaderComponent {
  readonly showAddButton = input<boolean>(false);
  readonly isMenuOpen = signal(false);

  onSignOut(): void {
    window.location.href = `${environment.apiUrl}/logout`;
  }
}
