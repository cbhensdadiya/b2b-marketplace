import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Category } from '../../models/category.model';

@Component({
  selector: 'app-category-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './category-card.component.html',
  styleUrl: './category-card.component.css'
})
export class CategoryCardComponent {
  @Input({ required: true }) category!: Category;
  @Output() cardClick = new EventEmitter<Category>();

  onCardClick() {
    this.cardClick.emit(this.category);
  }

  onImageError(event: Event) {
    // Hide broken image and show icon fallback
    const img = event.target as HTMLImageElement;
    img.style.display = 'none';
    console.warn(`Failed to load image for category: ${this.category.name}`);
  }
}
