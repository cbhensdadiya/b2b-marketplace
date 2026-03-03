import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { BuyerAuthService } from '../services/buyer-auth.service';

export const buyerAuthGuard: CanActivateFn = (route, state) => {
    const authService = inject(BuyerAuthService);
    const router = inject(Router);

    if (authService.isLoggedIn()) {
        return true;
    }

    // Redirect to login page with return url
    router.navigate(['/buyer/login'], {
        queryParams: { returnUrl: state.url }
    });
    return false;
};

export const buyerGuestGuard: CanActivateFn = (route, state) => {
    const authService = inject(BuyerAuthService);
    const router = inject(Router);

    if (!authService.isLoggedIn()) {
        return true;
    }

    // Redirect to dashboard if already logged in
    router.navigate(['/buyer/dashboard']);
    return false;
};
