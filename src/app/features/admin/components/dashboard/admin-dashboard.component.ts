import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AdminApiService, DashboardStats } from '../../services/admin-api.service';

@Component({
    selector: 'app-admin-dashboard',
    standalone: true,
    imports: [CommonModule, RouterModule],
    templateUrl: './admin-dashboard.component.html',
    styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit {
    stats = signal<DashboardStats['data'] | null>(null);
    isLoading = signal(true);

    constructor(
        private apiService: AdminApiService
    ) {}

    get currentUser() {
        return null;
    }

    ngOnInit(): void {
        this.loadDashboardStats();
    }

    loadDashboardStats(): void {
        this.isLoading.set(true);
        this.apiService.getDashboardStats().subscribe({
            next: (response) => {
                this.stats.set(response.data);
                this.isLoading.set(false);
            },
            error: (error) => {
                console.error('Error loading dashboard stats:', error);
                this.isLoading.set(false);
            }
        });
    }
}
