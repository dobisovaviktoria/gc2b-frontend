import {Routes} from '@angular/router';

export const routes: Routes = [
  {path: '', redirectTo: 'login', pathMatch: 'full'},
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then(
        (m) => m.LoginComponent
      ),
  },
  {
    path: 'events',
    loadComponent: () =>
      import('./features/events/pages/events-page/events-page.component').then(
        (m) => m.EventsPageComponent
      ),
  },
  {
    path: 'events/:id',
    loadComponent: () =>
      import('./features/events/pages/event-detail/event-detail.component').then(
        (m) => m.EventDetailComponent
      ),
  },
];
