import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { UserService } from './user.service';
import { toObservable } from '@angular/core/rxjs-interop';
import { filter, map, take } from 'rxjs';

export const authGuard: CanActivateFn = () => {
  const userService = inject(UserService);
  const router = inject(Router);

  // Wait until the HTTP call has resolved before deciding
  return toObservable(userService.initialized).pipe(
    filter((done) => done), // wait for true
    take(1),
    map(() => {
      const user = userService.currentUser();

      if (!user) return router.createUrlTree(['/login']);

      if (user.role === 'ADMIN' || user.role === 'SUPERADMIN') return true;

      if (userService.needsPersonalDetails()) {
        return router.createUrlTree(['/personal-details']);
      }

      if (!userService.isApproved()) {
        return router.createUrlTree(['/login'], {
          queryParams: { message: 'pending_approval' },
        });
      }

      return true;
    }),
  );
};
