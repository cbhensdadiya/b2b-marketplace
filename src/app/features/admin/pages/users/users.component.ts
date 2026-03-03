import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AdminApiService } from '../../services/admin-api.service';

@Component({
    selector: 'app-admin-users',
    standalone: true,
    imports: [CommonModule, FormsModule, ReactiveFormsModule],
    templateUrl: './users.component.html',
    styleUrls: ['./users.component.css']
})
export class AdminUsersComponent implements OnInit {
    users = signal<any[]>([]);
    isLoading = signal(true);
    currentPage = signal(1);
    pageSize = signal(10);
    totalPages = signal(0);
    totalUsers = signal(0);
    
    searchQuery = signal('');
    filterRole = signal('');
    filterStatus = signal('');

    selectedUser = signal<any | null>(null);
    showUserModal = signal(false);
    showEditModal = signal(false);
    actionLoading = signal(false);
    
    userEditForm: FormGroup;

    constructor(
        private apiService: AdminApiService,
        private fb: FormBuilder
    ) {
        this.userEditForm = this.fb.group({
            id: [''],
            name: ['', [Validators.required, Validators.minLength(2)]],
            email: ['', [Validators.required, Validators.email]],
            mobile: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
            role: ['', Validators.required],
            is_active: [true],
            is_verified: [true]
        });
    }

    ngOnInit(): void {
        this.loadUsers();
    }

    loadUsers(): void {
        this.isLoading.set(true);
        
        const filters: any = {};
        if (this.searchQuery()) filters.search = this.searchQuery();
        if (this.filterRole()) filters.role = this.filterRole();
        if (this.filterStatus()) filters.is_active = this.filterStatus() === 'active';

        this.apiService.getUsers(this.currentPage(), this.pageSize(), filters).subscribe({
            next: (response) => {
                this.users.set(response.data);
                this.totalPages.set(response.total_pages);
                this.totalUsers.set(response.total);
                this.isLoading.set(false);
            },
            error: (error) => {
                console.error('Error loading users:', error);
                this.isLoading.set(false);
            }
        });
    }

    onSearch(event: Event): void {
        const value = (event.target as HTMLInputElement).value;
        this.searchQuery.set(value);
        this.currentPage.set(1);
        this.loadUsers();
    }

    onFilterRole(event: Event): void {
        const value = (event.target as HTMLSelectElement).value;
        this.filterRole.set(value);
        this.currentPage.set(1);
        this.loadUsers();
    }

    onFilterStatus(event: Event): void {
        const value = (event.target as HTMLSelectElement).value;
        this.filterStatus.set(value);
        this.currentPage.set(1);
        this.loadUsers();
    }

    viewUser(user: any): void {
        this.selectedUser.set(user);
        this.showUserModal.set(true);
    }

    closeModal(): void {
        this.showUserModal.set(false);
        this.selectedUser.set(null);
    }

    activateUser(userId: string): void {
        if (!confirm('Are you sure you want to activate this user?')) return;

        this.actionLoading.set(true);
        this.apiService.activateUser(userId).subscribe({
            next: () => {
                this.actionLoading.set(false);
                this.loadUsers();
                this.closeModal();
            },
            error: (error) => {
                console.error('Error activating user:', error);
                this.actionLoading.set(false);
                alert('Failed to activate user');
            }
        });
    }

    deactivateUser(userId: string): void {
        if (!confirm('Are you sure you want to deactivate this user?')) return;

        this.actionLoading.set(true);
        this.apiService.deactivateUser(userId).subscribe({
            next: () => {
                this.actionLoading.set(false);
                this.loadUsers();
                this.closeModal();
            },
            error: (error) => {
                console.error('Error deactivating user:', error);
                this.actionLoading.set(false);
                alert('Failed to deactivate user');
            }
        });
    }

    deleteUser(userId: string): void {
        if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) return;

        this.actionLoading.set(true);
        this.apiService.deleteUser(userId).subscribe({
            next: () => {
                this.actionLoading.set(false);
                this.loadUsers();
                this.closeModal();
            },
            error: (error) => {
                console.error('Error deleting user:', error);
                this.actionLoading.set(false);
                alert('Failed to delete user');
            }
        });
    }

    goToPage(page: number): void {
        this.currentPage.set(page);
        this.loadUsers();
    }

    previousPage(): void {
        if (this.currentPage() > 1) {
            this.currentPage.update(p => p - 1);
            this.loadUsers();
        }
    }

    nextPage(): void {
        if (this.currentPage() < this.totalPages()) {
            this.currentPage.update(p => p + 1);
            this.loadUsers();
        }
    }

    openEditModal(user: any): void {
        this.userEditForm.patchValue({
            id: user.id,
            name: user.name,
            email: user.email,
            mobile: user.mobile,
            role: user.role,
            is_active: user.is_active,
            is_verified: user.is_verified
        });
        this.showEditModal.set(true);
    }

    closeEditModal(): void {
        this.showEditModal.set(false);
        this.userEditForm.reset();
    }

    updateUser(): void {
        if (this.userEditForm.invalid) {
            Object.keys(this.userEditForm.controls).forEach(key => {
                this.userEditForm.get(key)?.markAsTouched();
            });
            return;
        }

        this.actionLoading.set(true);
        const formData = this.userEditForm.value;
        const userId = formData.id;

        this.apiService.updateUser(userId, formData).subscribe({
            next: () => {
                this.actionLoading.set(false);
                this.closeEditModal();
                this.loadUsers();
            },
            error: (error) => {
                console.error('Error updating user:', error);
                this.actionLoading.set(false);
                alert(error.error?.detail || 'Failed to update user');
            }
        });
    }

    getPageNumbers(): number[] {
        const total = this.totalPages();
        const current = this.currentPage();
        const pages: number[] = [];

        if (total <= 7) {
            for (let i = 1; i <= total; i++) {
                pages.push(i);
            }
        } else {
            if (current <= 4) {
                for (let i = 1; i <= 5; i++) pages.push(i);
                pages.push(-1);
                pages.push(total);
            } else if (current >= total - 3) {
                pages.push(1);
                pages.push(-1);
                for (let i = total - 4; i <= total; i++) pages.push(i);
            } else {
                pages.push(1);
                pages.push(-1);
                for (let i = current - 1; i <= current + 1; i++) pages.push(i);
                pages.push(-1);
                pages.push(total);
            }
        }

        return pages;
    }
}
