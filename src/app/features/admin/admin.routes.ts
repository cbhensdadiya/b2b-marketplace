import { Routes } from '@angular/router';
import { adminAuthGuard } from './guards/admin-auth.guard';
import { AdminLayoutComponent } from './layouts/admin-layout/admin-layout.component';

export const adminRoutes: Routes = [
    {
        path: 'login',
        loadComponent: () => import('./components/login/admin-login.component')
            .then(m => m.AdminLoginComponent)
    },
    {
        path: '',
        component: AdminLayoutComponent,
        canActivate: [adminAuthGuard],
        children: [
            {
                path: 'dashboard',
                loadComponent: () => import('./components/dashboard/admin-dashboard.component')
                    .then(m => m.AdminDashboardComponent)
            },
            {
                path: 'users',
                loadComponent: () => import('./pages/users/users.component')
                    .then(m => m.AdminUsersComponent)
            },
            {
                path: 'categories',
                loadComponent: () => import('./pages/categories/manage-categories.component')
                    .then(m => m.ManageCategoriesComponent)
            },
            {
                path: 'subcategories',
                loadComponent: () => import('./pages/subcategories/manage-subcategories.component')
                    .then(m => m.ManageSubcategoriesComponent)
            },
            {
                path: 'quote-requests',
                loadComponent: () => import('./pages/quote-requests/quote-requests.component')
                    .then(m => m.QuoteRequestsComponent)
            },
            {
                path: '',
                redirectTo: 'dashboard',
                pathMatch: 'full'
            }
        ]
    }
];
