import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AdminApiService } from '../../services/admin-api.service';

@Component({
    selector: 'app-manage-categories',
    standalone: true,
    imports: [CommonModule, FormsModule, ReactiveFormsModule],
    templateUrl: './manage-categories.component.html',
    styleUrls: ['./manage-categories.component.css']
})
export class ManageCategoriesComponent implements OnInit {
    categories = signal<any[]>([]);
    isLoading = signal(true);
    currentPage = signal(1);
    pageSize = signal(10);
    totalPages = signal(0);
    totalCategories = signal(0);
    
    searchQuery = signal('');
    filterStatus = signal('');
    
    showModal = signal(false);
    isEditMode = signal(false);
    actionLoading = signal(false);
    
    // Excel upload
    showUploadModal = signal(false);
    uploadLoading = signal(false);
    uploadProgress = signal(0);
    uploadResults = signal<any>(null);
    selectedFile = signal<File | null>(null);
    
    categoryForm: FormGroup;

    constructor(
        private apiService: AdminApiService,
        private fb: FormBuilder
    ) {
        this.categoryForm = this.fb.group({
            id: [''],
            name: ['', [Validators.required, Validators.minLength(2)]],
            slug: ['', [Validators.required, Validators.minLength(2)]],
            description: [''],
            icon: [''],
            image_url: [''],
            display_order: [0],
            is_active: [true],
            show_on_home: [true],
            show_in_menu: [true]
        });
    }

    ngOnInit(): void {
        this.loadCategories();
    }

    loadCategories(): void {
        this.isLoading.set(true);
        
        const filters: any = {};
        if (this.searchQuery()) filters.search = this.searchQuery();
        if (this.filterStatus()) filters.is_active = this.filterStatus() === 'active';

        this.apiService.getCategories(this.currentPage(), this.pageSize(), filters).subscribe({
            next: (response) => {
                this.categories.set(response.data);
                this.totalPages.set(response.total_pages);
                this.totalCategories.set(response.total);
                this.isLoading.set(false);
            },
            error: (error) => {
                console.error('Error loading categories:', error);
                this.isLoading.set(false);
            }
        });
    }

    onSearch(event: Event): void {
        const value = (event.target as HTMLInputElement).value;
        this.searchQuery.set(value);
        this.currentPage.set(1);
        this.loadCategories();
    }

    onFilterStatus(event: Event): void {
        const value = (event.target as HTMLSelectElement).value;
        this.filterStatus.set(value);
        this.currentPage.set(1);
        this.loadCategories();
    }

    openCreateModal(): void {
        this.isEditMode.set(false);
        this.categoryForm.reset({
            display_order: 0,
            is_active: true,
            show_on_home: true,
            show_in_menu: true
        });
        this.showModal.set(true);
    }

    openEditModal(category: any): void {
        this.isEditMode.set(true);
        this.categoryForm.patchValue(category);
        this.showModal.set(true);
    }

    closeModal(): void {
        this.showModal.set(false);
        this.categoryForm.reset();
    }

    saveCategory(): void {
        if (this.categoryForm.invalid) {
            Object.keys(this.categoryForm.controls).forEach(key => {
                this.categoryForm.get(key)?.markAsTouched();
            });
            return;
        }

        this.actionLoading.set(true);
        const formData = this.categoryForm.value;

        if (this.isEditMode()) {
            this.apiService.updateCategory(formData.id, formData).subscribe({
                next: () => {
                    this.actionLoading.set(false);
                    this.closeModal();
                    this.loadCategories();
                },
                error: (error) => {
                    console.error('Error updating category:', error);
                    this.actionLoading.set(false);
                    alert(error.error?.detail || 'Failed to update category');
                }
            });
        } else {
            this.apiService.createCategory(formData).subscribe({
                next: () => {
                    this.actionLoading.set(false);
                    this.closeModal();
                    this.loadCategories();
                },
                error: (error) => {
                    console.error('Error creating category:', error);
                    this.actionLoading.set(false);
                    alert(error.error?.detail || 'Failed to create category');
                }
            });
        }
    }

    deleteCategory(categoryId: string): void {
        if (!confirm('Are you sure you want to delete this category? This will also delete all subcategories.')) return;

        this.actionLoading.set(true);
        this.apiService.deleteCategory(categoryId).subscribe({
            next: () => {
                this.actionLoading.set(false);
                this.loadCategories();
            },
            error: (error) => {
                console.error('Error deleting category:', error);
                this.actionLoading.set(false);
                alert('Failed to delete category');
            }
        });
    }

    generateSlug(event: Event): void {
        const name = (event.target as HTMLInputElement).value;
        const slug = name.toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
        this.categoryForm.patchValue({ slug });
    }

    goToPage(page: number): void {
        this.currentPage.set(page);
        this.loadCategories();
    }

    previousPage(): void {
        if (this.currentPage() > 1) {
            this.currentPage.update(p => p - 1);
            this.loadCategories();
        }
    }

    nextPage(): void {
        if (this.currentPage() < this.totalPages()) {
            this.currentPage.update(p => p + 1);
            this.loadCategories();
        }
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

    // Excel Upload Methods
    openUploadModal(): void {
        this.showUploadModal.set(true);
        this.uploadResults.set(null);
        this.selectedFile.set(null);
        this.uploadProgress.set(0);
    }

    closeUploadModal(): void {
        this.showUploadModal.set(false);
        this.uploadResults.set(null);
        this.selectedFile.set(null);
        this.uploadProgress.set(0);
    }

    onFileSelected(event: Event): void {
        const input = event.target as HTMLInputElement;
        if (input.files && input.files.length > 0) {
            const file = input.files[0];
            
            // Validate file type
            const validTypes = [
                'application/vnd.ms-excel',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'text/csv'
            ];
            
            if (!validTypes.includes(file.type) && !file.name.match(/\.(xlsx|xls|csv)$/i)) {
                alert('Please select a valid Excel file (.xlsx, .xls, or .csv)');
                input.value = '';
                return;
            }
            
            // Validate file size (max 5MB)
            if (file.size > 5 * 1024 * 1024) {
                alert('File size must be less than 5MB');
                input.value = '';
                return;
            }
            
            this.selectedFile.set(file);
        }
    }

    uploadExcelFile(): void {
        const file = this.selectedFile();
        if (!file) {
            alert('Please select a file first');
            return;
        }

        this.uploadLoading.set(true);
        this.uploadProgress.set(0);

        const formData = new FormData();
        formData.append('file', file);

        this.apiService.uploadCategoriesExcel(formData).subscribe({
            next: (response) => {
                this.uploadLoading.set(false);
                this.uploadProgress.set(100);
                this.uploadResults.set(response);
                this.loadCategories(); // Refresh the list
            },
            error: (error) => {
                console.error('Error uploading file:', error);
                this.uploadLoading.set(false);
                alert(error.error?.detail || 'Failed to upload file. Please check the format and try again.');
            }
        });
    }

    downloadTemplate(): void {
        // Create a sample Excel template
        const template = [
            ['name', 'slug', 'description', 'icon', 'image_url', 'display_order', 'is_active', 'show_on_home', 'show_in_menu'],
            ['Electronics', 'electronics', 'Electronic devices and gadgets', 'bi-laptop', 'https://example.com/electronics.jpg', '1', 'true', 'true', 'true'],
            ['Furniture', 'furniture', 'Home and office furniture', 'bi-house', 'https://example.com/furniture.jpg', '2', 'true', 'true', 'true'],
            ['Clothing', 'clothing', 'Apparel and fashion items', 'bi-bag', '', '3', 'true', 'false', 'true']
        ];

        // Convert to CSV
        const csv = template.map(row => row.join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'categories_template.csv';
        link.click();
        window.URL.revokeObjectURL(url);
    }
}
