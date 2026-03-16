import { Routes } from '@angular/router';
import { adminRoleGuard } from './core/admin.guard';
import { authGuard } from './core/auth.guard';
import { ActivityCreateComponent } from './features/activity/pages/activity-create/activity-create.component';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },

  // Public routes (no guard needed)
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/pages/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'personal-details',
    loadComponent: () =>
      import('./features/auth/pages/personal-details/personal-details.component').then(
        (m) => m.PersonalDetailsComponent,
      ),
  },

  // Protected routes (require auth)
  {
    path: 'activity',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/activity/pages/activity-main/activity-page.component').then(
        (m) => m.ActivityPageComponent,
      ),
  },
  {
    path: 'activity/new',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/activity/pages/activity-create/activity-create.component').then(
        (m) => m.ActivityCreateComponent,
      ),
  },
  {
    path: 'activity/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/activity/pages/activity-detail/activity-detail.component').then(
        (m) => m.ActivityDetailComponent,
      ),
  },

  // Admin routes (require both auth AND admin role)
  {
    path: 'admin',
    canActivate: [authGuard, adminRoleGuard], // Both guards
    loadComponent: () =>
      import('./features/admin/pages/admin-main/admin-page.component').then(
        (m) => m.AdminPageComponent,
      ),
  },
  {
    path: 'admin/activities',
    canActivate: [authGuard, adminRoleGuard], // Both guards
    loadComponent: () =>
      import('./features/admin/pages/admin-activities/admin-activities.component').then(
        (m) => m.AdminActivitiesComponent,
      ),
  },
  {
    path: 'admin/activities/create',
    component: ActivityCreateComponent,
    canActivate: [adminRoleGuard],
  },
  {
    path: 'admin/people',
    canActivate: [authGuard, adminRoleGuard], // Both guards
    loadComponent: () =>
      import('./features/admin/pages/admin-people/admin-people.component').then(
        (m) => m.AdminPeopleComponent,
      ),
  },

  // User profile route (requires auth)
  {
    path: 'user/profile/:id',
    canActivate: [authGuard], // Add authGuard here
    loadComponent: () =>
      import('./features/user/pages/profile/user-profile.component').then(
        (m) => m.UserProfileComponent,
      ),
  },

  // Travel plan route (requires auth)
  {
    path: 'travel-plan/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/travel/pages/travel-plan-detail/travel-plan-detail.component').then(
        (m) => m.TravelPlanDetailComponent,
      ),
  },

  // Chat routes (require auth)
  {
    path: 'chat',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/chat/pages/chat-list/chat-list.component').then(
        (m) => m.ChatListComponent,
      ),
  },
  {
    path: 'chat/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/chat/pages/chat-detail/chat-detail.component').then(
        (m) => m.ChatDetailComponent,
      ),
  },
  {
    path: 'faq',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/faq/faq.component').then((m) => m.FaqComponent),
  },
];
