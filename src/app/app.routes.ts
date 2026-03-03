import { Routes } from '@angular/router';
import { buyerAuthGuard, buyerGuestGuard } from './features/auth/buyer/guards/buyer-auth.guard';

export const routes: Routes = [
    {
        path: '',
        loadComponent: () => import('./layouts/public-layout/public-layout.component').then(m => m.PublicLayoutComponent),
        children: [
            {
                path: '',
                loadComponent: () => import('./pages/public/home/home.component').then(m => m.HomeComponent)
            },
            {
                path: 'about',
                loadComponent: () => import('./pages/public/about/about.component').then(m => m.AboutComponent)
            },
            {
                path: 'contact',
                loadComponent: () => import('./pages/public/contact/contact.component').then(m => m.ContactComponent)
            }
        ]
    },
    // Buyer Routes with Layout
    {
        path: 'buyer',
        children: [
            // Auth routes without layout
            {
                path: 'login',
                loadComponent: () => import('./features/auth/buyer/components/login/buyer-login.component').then(m => m.BuyerLoginComponent),
                canActivate: [buyerGuestGuard]
            },
            {
                path: 'signup',
                loadComponent: () => import('./features/auth/buyer/components/signup/buyer-signup.component').then(m => m.BuyerSignupComponent),
                canActivate: [buyerGuestGuard]
            },
            {
                path: 'verify-otp',
                loadComponent: () => import('./features/auth/buyer/components/otp-verification/buyer-otp-verification.component').then(m => m.BuyerOtpVerificationComponent)
            },
            // Dashboard routes with layout (header + footer)
            {
                path: '',
                loadComponent: () => import('./layouts/buyer-layout/buyer-layout.component').then(m => m.BuyerLayoutComponent),
                canActivate: [buyerAuthGuard],
                children: [
                    {
                        path: 'dashboard',
                        loadComponent: () => import('./pages/buyer/dashboard/buyer-dashboard.component').then(m => m.BuyerDashboardComponent)
                    },
                    {
                        path: '',
                        redirectTo: 'dashboard',
                        pathMatch: 'full'
                    }
                ]
            }
        ]
    },
    // Master Admin Routes
    {
        path: 'admin',
        loadChildren: () => import('./features/admin/admin.routes').then(m => m.adminRoutes)
    },
    {
        path: '**',
        redirectTo: ''
    }
];
