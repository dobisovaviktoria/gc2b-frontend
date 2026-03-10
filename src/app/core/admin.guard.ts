import { inject } from '@angular/core';
import { Router, type CanActivateFn } from '@angular/router';
import { UserService } from './user.service';
import { toObservable } from '@angular/core/rxjs-interop';
import { filter, map, take } from 'rxjs';

export const adminRoleGuard: CanActivateFn = () => {
  const userService = inject(UserService);
  const router = inject(Router);

  return toObservable(userService.initialized).pipe(
    filter((done) => done),
    take(1),
    map(() => {
      const user = userService.currentUser();

      if (!user) return router.createUrlTree(['/login']);

      if (user.role === 'ADMIN' || user.role === 'SUPERADMIN') return true;

      return router.createUrlTree(['/activity']);
    }),
  );
};
