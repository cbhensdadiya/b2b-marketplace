import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AdminApiService } from '../../services/admin-api.service';

@Component({
    selector: 'app-manage-subcategories',
    standalone: true,
    imports: [CommonModule, FormsModule, ReactiveFormsModule],
    templateUrl: './manage-subcategories.component.html',
    styleUrls: ['./manage-subcategories.component.css']
})
export class ManageSubcategoriesComponent implements OnInit {
    subcategories = signal<any[]>([]);
    categories = signal<any[]>([]);
    isLoading = signal(true);
    currentPage = signal(1);
    pageSize = signal(10);
    totalPages = signal(0);
    totalSubcategories = signal(0);
    
    filterCategory = signal('');
    
    showModal = signal(false);
    isEditMode = signal(false);
    actionLoading = signal(false);
    
    // Excel upload
    showUploadModal = signal(false);
    uploadLoading = signal(false);
    uploadProgress = signal(0);
    uploadResults = signal<any>(null);
    selectedFile = signal<File | null>(null);
    
    subcategoryForm: FormGroup;
    Math = Math;

    constructor(
        private apiService: AdminApiService,
        private fb: FormBuilder
    ) {
        this.subcategoryForm = this.fb.group({
            id: [''],
            category_id: ['', Validators.required],
            name: ['', [Validators.required, Validators.minLength(2)]],
            slug: ['', [Validators.required, Validators.minLength(2)]],
            description: [''],
            icon: [''],
            display_order: [0],
            is_active: [true]
        });
    }

    ngOnInit(): void {
        this.loadCategories();
        this.loadSubcategories();
    }

    loadCategories(): void {
        this.apiService.getCategories(1, 100).subscribe({
            next: (response) => {
                this.categories.set(response.data);
            },
            error: (error) => {
                console.error('Error loading categories:', error);
            }
        });
    }

    loadSubcategories(): void {
        this.isLoading.set(true);
        
        const categoryId = this.filterCategory() || undefined;

        this.apiService.getSubcategories(categoryId, this.currentPage(), this.pageSize()).subscribe({
            next: (response) => {
                this.subcategories.set(response.data);
                this.totalPages.set(response.total_pages);
                this.totalSubcategories.set(response.total);
                this.isLoading.set(false);
            },
            error: (error) => {
                console.error('Error loading subcategories:', error);
                this.isLoading.set(false);
            }
        });
    }

    onFilterCategory(event: Event): void {
        const value = (event.target as HTMLSelectElement).value;
        this.filterCategory.set(value);
        this.currentPage.set(1);
        this.loadSubcategories();
    }

    getCategoryName(categoryId: string): string {
        const category = this.categories().find(c => c.id === categoryId);
        return category ? category.name : 'Unknown';
    }

    openCreateModal(): void {
        this.isEditMode.set(false);
        this.subcategoryForm.reset({
            display_order: 0,
            is_active: true
        });
        this.showModal.set(true);
    }

    openEditModal(subcategory: any): void {
        this.isEditMode.set(true);
        this.subcategoryForm.patchValue(subcategory);
        this.showModal.set(true);
    }

    closeModal(): void {
        this.showModal.set(false);
        this.subcategoryForm.reset();
    }

    saveSubcategory(): void {
        if (this.subcategoryForm.invalid) {
            Object.keys(this.subcategoryForm.controls).forEach(key => {
                this.subcategoryForm.get(key)?.markAsTouched();
            });
            return;
        }

        this.actionLoading.set(true);
        const formData = this.subcategoryForm.value;

        if (this.isEditMode()) {
            this.apiService.updateSubcategory(formData.id, formData).subscribe({
                next: () => {
                    this.actionLoading.set(false);
                    this.closeModal();
                    this.loadSubcategories();
                },
                error: (error) => {
                    console.error('Error updating subcategory:', error);
                    this.actionLoading.set(false);
                    alert(error.error?.detail || 'Failed to update subcategory');
                }
            });
        } else {
            this.apiService.createSubcategory(formData).subscribe({
                next: () => {
                    this.actionLoading.set(false);
                    this.closeModal();
                    this.loadSubcategories();
                },
                error: (error) => {
                    console.error('Error creating subcategory:', error);
                    this.actionLoading.set(false);
                    alert(error.error?.detail || 'Failed to create subcategory');
                }
            });
        }
    }

    deleteSubcategory(subcategoryId: string): void {
        if (!confirm('Are you sure you want to delete this subcategory?')) return;

        this.actionLoading.set(true);
        this.apiService.deleteSubcategory(subcategoryId).subscribe({
            next: () => {
                this.actionLoading.set(false);
                this.loadSubcategories();
            },
            error: (error) => {
                console.error('Error deleting subcategory:', error);
                this.actionLoading.set(false);
                alert('Failed to delete subcategory');
            }
        });
    }

    generateSlug(event: Event): void {
        const name = (event.target as HTMLInputElement).value;
        const slug = name.toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
        this.subcategoryForm.patchValue({ slug });
    }

    goToPage(page: number): void {
        this.currentPage.set(page);
        this.loadSubcategories();
    }

    previousPage(): void {
        if (this.currentPage() > 1) {
            this.currentPage.update(p => p - 1);
            this.loadSubcategories();
        }
    }

    nextPage(): void {
        if (this.currentPage() < this.totalPages()) {
            this.currentPage.update(p => p + 1);
            this.loadSubcategories();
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

        this.apiService.uploadSubcategoriesExcel(formData).subscribe({
            next: (response) => {
                this.uploadLoading.set(false);
                this.uploadProgress.set(100);
                this.uploadResults.set(response);
                this.loadSubcategories(); // Refresh the list
            },
            error: (error) => {
                console.error('Error uploading file:', error);
                this.uploadLoading.set(false);
                alert(error.error?.detail || 'Failed to upload file. Please check the format and try again.');
            }
        });
    }

    downloadTemplate(): void {
        // Create a sample Excel template with category names
        const template = [
            ['category_name', 'category_id', 'name', 'slug', 'description', 'icon', 'display_order', 'is_active'],
            ['Electronics', '<optional-uuid>', 'Laptops', 'laptops', 'Laptop computers', 'bi-laptop', '1', 'true'],
            ['Electronics', '<optional-uuid>', 'Smartphones', 'smartphones', 'Mobile phones', 'bi-phone', '2', 'true'],
            ['Furniture', '<optional-uuid>', 'Office Chairs', 'office-chairs', 'Ergonomic office chairs', 'bi-chair', '1', 'true']
        ];

        // Convert to CSV
        const csv = template.map(row => row.join(',')).join('\n');
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'subcategories_template.csv';
        link.click();
        window.URL.revokeObjectURL(url);
    }
}
