import { Routes } from '@angular/router';
import { adminRoleGuard } from './core/admin.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'activity',
    loadComponent: () =>
      import('./features/activity/pages/activity-page/activity-page.component').then(
        (m) => m.ActivityPageComponent,
      ),
  },
  {
    path: 'activity/new',
    loadComponent: () =>
      import('./features/activity/pages/activity-create/activity-create.component').then(
        (m) => m.ActivityCreateComponent,
      ),
  },
  {
    path: 'activity/:id',
    loadComponent: () =>
      import('./features/activity/pages/activity-detail/activity-detail.component').then(
        (m) => m.ActivityDetailComponent,
      ),
  },
  {
    path: 'admin',
    canActivate: [adminRoleGuard],
    loadComponent: () =>
      import('./features/admin/admin-page.component').then((m) => m.AdminPageComponent),
  },
  {
    path: 'admin/activities',
    canActivate: [adminRoleGuard],
    loadComponent: () =>
      import('./features/admin/admin-activities.component').then((m) => m.AdminActivitiesComponent),
  },
  {
    path: 'admin/people',
    canActivate: [adminRoleGuard],
    loadComponent: () =>
      import('./features/admin/admin-people.component').then((m) => m.AdminPeopleComponent),
  },

  {
    path: 'user/profile/:id',
    loadComponent: () =>
      import('./features/user/profile/user-profile.component').then((m) => m.UserProfileComponent),
  },

  {
    path: 'travel-plan/:id',
    loadComponent: () =>
      import('./features/travel/travel-plan-detail/travel-plan-detail.component').then(
        (m) => m.TravelPlanDetailComponent,
      ),
  },
  {
    path: 'chat',
    loadComponent: () =>
      import('./features/chat/pages/chat-list/chat-list.component').then(
        (m) => m.ChatListComponent,
      ),
  },
  {
    path: 'chat/:id',
    loadComponent: () =>
      import('./features/chat/pages/chat-detail/chat-detail.component').then(
        (m) => m.ChatDetailComponent,
      ),
  },
];
