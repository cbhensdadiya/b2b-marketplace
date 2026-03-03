import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { authState } from '../../state/auth.state';

// Future-ready auth guard using functional approach
export const authGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  
  if (authState.isAuthenticated()) {
    return true;
  }
  
  // Redirect to login with return URL
  router.navigate(['/auth/login'], { 
    queryParams: { returnUrl: state.url } 
  });
  return false;
};

// Role-based guard
export const roleGuard = (allowedRoles: string[]): CanActivateFn => {
  return (route, state) => {
    const router = inject(Router);
    
    if (!authState.isAuthenticated()) {
      router.navigate(['/auth/login']);
      return false;
    }
    
    const userRole = authState.role();
    if (userRole && allowedRoles.includes(userRole)) {
      return true;
    }
    
    router.navigate(['/']);
    return false;
  };
};
