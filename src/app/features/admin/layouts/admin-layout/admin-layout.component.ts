import { Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { AdminAuthService } from '../../services/admin-auth.service';

@Component({
    selector: 'app-admin-layout',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './admin-layout.component.html',
    styleUrls: ['./admin-layout.component.css']
})
export class AdminLayoutComponent implements OnInit {
    isSidebarCollapsed = signal(false);
    authService: AdminAuthService;
    
    menuItems = [
        {
            label: 'Dashboard',
            icon: 'bi-speedometer2',
            route: '/admin/dashboard',
            active: true
        },
        {
            label: 'Users',
            icon: 'bi-people',
            route: '/admin/users',
            active: false
        },
        {
            label: 'Categories',
            icon: 'bi-grid',
            route: '/admin/categories',
            active: false
        },
        {
            label: 'Subcategories',
            icon: 'bi-tags',
            route: '/admin/subcategories',
            active: false
        },
        {
            label: 'Quote Requests',
            icon: 'bi-chat-square-quote',
            route: '/admin/quote-requests',
            active: false
        },
        {
            label: 'Reports',
            icon: 'bi-file-earmark-text',
            route: '/admin/reports',
            active: false
        },
        {
            label: 'Settings',
            icon: 'bi-gear',
            route: '/admin/settings',
            active: false
        }
    ];

    constructor(
        authService: AdminAuthService,
        private router: Router
    ) {
        this.authService = authService;
    }

    ngOnInit() {
        // Refresh auth state on component init to ensure we have the latest from localStorage
        this.authService.refreshAuthState();
    }

    get currentUser() {
        return this.authService.currentUser;
    }

    toggleSidebar(): void {
        this.isSidebarCollapsed.update(value => !value);
    }

    logout(): void {
        this.authService.logout();
    }

    isActiveRoute(route: string): boolean {
        return this.router.url === route;
    }
}
