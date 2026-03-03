import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZonelessChangeDetection, APP_INITIALIZER } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';

import { routes } from './app.routes';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { adminAuthInterceptor } from './features/admin/interceptors/admin-auth.interceptor';
import { buyerAuthInterceptor } from './features/auth/buyer/interceptors/buyer-auth.interceptor';
import { AdminAuthService } from './features/admin/services/admin-auth.service';
import { BuyerAuthService } from './features/auth/buyer/services/buyer-auth.service';

/**
 * Initialize authentication services before app starts
 * This ensures auth state is loaded from localStorage before any guards run
 */
function initializeAuth(adminAuthService: AdminAuthService, buyerAuthService: BuyerAuthService) {
    return () => {
        // Services will load auth state in their constructors
        // This just ensures they're instantiated before the app starts
        console.log('🚀 Initializing authentication services...');
        adminAuthService.refreshAuthState();
        // Buyer auth service loads automatically in constructor
        return Promise.resolve();
    };
}

export const appConfig: ApplicationConfig = {
    providers: [
        provideBrowserGlobalErrorListeners(),
        provideZonelessChangeDetection(),
        provideRouter(routes),
        provideHttpClient(
            withFetch(),
            withInterceptors([adminAuthInterceptor, buyerAuthInterceptor])
        ),
        provideClientHydration(withEventReplay()),
        {
            provide: APP_INITIALIZER,
            useFactory: initializeAuth,
            deps: [AdminAuthService, BuyerAuthService],
            multi: true
        }
    ]
};
