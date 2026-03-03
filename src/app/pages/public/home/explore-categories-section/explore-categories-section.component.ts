import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CategoryService } from '../../../../features/categories/services/category.service';
import { CategoryGridComponent } from '../../../../features/categories/components/category-grid/category-grid.component';
import { Category } from '../../../../features/categories/models/category.model';
import { CategoryModalComponent } from '../../../../shared/components/category-modal/category-modal.component';

@Component({
  selector: 'app-explore-categories-section',
  standalone: true,
  imports: [CommonModule, CategoryGridComponent, CategoryModalComponent],
  templateUrl: './explore-categories-section.component.html',
  styleUrl: './explore-categories-section.component.css'
})
export class ExploreCategoriesSectionComponent implements OnInit {
  private categoryService = inject(CategoryService);
  
  categories = signal<Category[]>([]);
  isLoading = signal(true);
  showModal = signal(false);
  selectedCategory = signal<Category | null>(null);

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.categoryService.getCategories$().subscribe({
      next: (categories) => {
        this.categories.set(this.categoryService.getPopularCategories());
        this.isLoading.set(false);
      },
      error: (error) => {
        console.error('Error loading categories:', error);
        this.isLoading.set(false);
      }
    });
  }

  onCategoryClick(category: Category) {
    this.selectedCategory.set(category);
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
    this.selectedCategory.set(null);
  }
}
