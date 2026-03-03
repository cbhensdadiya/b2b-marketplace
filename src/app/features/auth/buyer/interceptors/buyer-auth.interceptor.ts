import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { BuyerAuthService } from '../services/buyer-auth.service';

export const buyerAuthInterceptor: HttpInterceptorFn = (req, next) => {
    const authService = inject(BuyerAuthService);
    const token = authService.token();

    console.log('🔐 Buyer Auth Interceptor');
    console.log('  URL:', req.url);
    console.log('  Has token:', !!token);
    console.log('  Is buyer URL:', req.url.includes('/buyer/'));

    // Add token to buyer API requests
    if (token && req.url.includes('/buyer/')) {
        console.log('  ✅ Adding token to request');
        const clonedReq = req.clone({
            setHeaders: {
                Authorization: `Bearer ${token}`
            }
        });
        return next(clonedReq);
    }

    console.log('  ⏭️ Passing request without token');
    return next(req);
};
