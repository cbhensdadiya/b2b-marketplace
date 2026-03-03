import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Category } from '../../models/category.model';
import { CategoryCardComponent } from '../category-card/category-card.component';

@Component({
  selector: 'app-category-grid',
  standalone: true,
  imports: [CommonModule, CategoryCardComponent],
  templateUrl: './category-grid.component.html',
  styleUrl: './category-grid.component.css'
})
export class CategoryGridComponent {
  @Input({ required: true }) categories: Category[] = [];
  @Output() categoryClick = new EventEmitter<Category>();

  onCategoryClick(category: Category) {
    this.categoryClick.emit(category);
  }
}
