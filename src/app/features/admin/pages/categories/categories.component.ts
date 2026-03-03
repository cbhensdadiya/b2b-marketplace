import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AdminApiService } from '../../services/admin-api.service';

@Component({
    selector: 'app-admin-categories',
    standalone: true,
    imports: [CommonModule, FormsModule, ReactiveFormsModule],
    templateUrl: './categories.component.html',
    styleUrls: ['./categories.component.css']
})
export class AdminCategoriesComponent implements OnInit {
    categories = signal<any[]>([]);
    subcategories = signal<any[]>([]);
    isLoading = signal(true);
    currentPage = signal(1);
    pageSize = signal(10);
    totalPages = signal(0);
    totalCategories = signal(0);
    
    searchQuery = signal('');
    filterStatus = signal('');
    
    showCategoryModal = signal(false);
    showSubcategoryModal = signal(false);
    isEditMode = signal(false);
    actionLoading = signal(false);
    
    categoryForm: FormGroup;
    subcategoryForm: FormGroup;
    selectedCategory = signal<any | null>(null);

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
            display_order: [0],
            is_active: [true]
        });

        this.subcategoryForm = this.fb.group({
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

    loadSubcategories(categoryId: string): void {
        this.apiService.getSubcategories(categoryId).subscribe({
            next: (response) => {
                this.subcategories.set(response.data);
            },
            error: (error) => {
                console.error('Error loading subcategories:', error);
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

    openCreateCategoryModal(): void {
        this.isEditMode.set(false);
        this.categoryForm.reset({
            display_order: 0,
            is_active: true
        });
        this.showCategoryModal.set(true);
    }

    openEditCategoryModal(category: any): void {
        this.isEditMode.set(true);
        this.categoryForm.patchValue(category);
        this.showCategoryModal.set(true);
    }

    closeCategoryModal(): void {
        this.showCategoryModal.set(false);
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
            // Update category
            this.apiService.updateCategory(formData.id, formData).subscribe({
                next: () => {
                    this.actionLoading.set(false);
                    this.closeCategoryModal();
                    this.loadCategories();
                },
                error: (error) => {
                    console.error('Error updating category:', error);
                    this.actionLoading.set(false);
                    alert(error.error?.detail || 'Failed to update category');
                }
            });
        } else {
            // Create category
            this.apiService.createCategory(formData).subscribe({
                next: () => {
                    this.actionLoading.set(false);
                    this.closeCategoryModal();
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

    viewSubcategories(category: any): void {
        this.selectedCategory.set(category);
        this.loadSubcategories(category.id);
    }

    openCreateSubcategoryModal(): void {
        if (!this.selectedCategory()) {
            alert('Please select a category first');
            return;
        }
        this.subcategoryForm.reset({
            category_id: this.selectedCategory()!.id,
            display_order: 0,
            is_active: true
        });
        this.showSubcategoryModal.set(true);
    }

    closeSubcategoryModal(): void {
        this.showSubcategoryModal.set(false);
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

        this.apiService.createSubcategory(formData).subscribe({
            next: () => {
                this.actionLoading.set(false);
                this.closeSubcategoryModal();
                this.loadSubcategories(this.selectedCategory()!.id);
            },
            error: (error) => {
                console.error('Error creating subcategory:', error);
                this.actionLoading.set(false);
                alert(error.error?.detail || 'Failed to create subcategory');
            }
        });
    }

    generateSlug(event: Event, formGroup: FormGroup): void {
        const name = (event.target as HTMLInputElement).value;
        const slug = name.toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
        formGroup.patchValue({ slug });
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
}
