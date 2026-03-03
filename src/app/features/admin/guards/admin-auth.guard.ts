import { inject } from '@angular/core';
import { Router, CanActivateFn } from '@angular/router';
import { AdminAuthService } from '../services/admin-auth.service';

export const adminAuthGuard: CanActivateFn = (route, state) => {
    const authService = inject(AdminAuthService);
    const router = inject(Router);

    console.log('🛡️ Admin Auth Guard checking access to:', state.url);
    
    const isLoggedIn = authService.isLoggedIn();
    console.log('  Guard result:', isLoggedIn ? 'ALLOW' : 'DENY');

    if (isLoggedIn) {
        return true;
    }

    console.log('  Redirecting to login...');
    router.navigate(['/admin/login'], {
        queryParams: { returnUrl: state.url }
    });
    return false;
};
