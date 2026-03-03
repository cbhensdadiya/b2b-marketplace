import { Component, HostListener, signal, computed, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { BuyerAuthService } from '../../../../features/auth/buyer/services/buyer-auth.service';
import { CategoryService } from '../../../../features/categories/services/category.service';
import { Category, Subcategory } from '../../../../features/categories/models/category.model';

interface SearchSuggestion {
    type: 'category' | 'subcategory';
    id: string;
    name: string;
    categoryName?: string;
    icon?: string;
}

@Component({
    selector: 'app-main-header',
    standalone: true,
    imports: [CommonModule, RouterLink, FormsModule],
    templateUrl: './main-header.component.html',
    styleUrl: './main-header.component.css'
})
export class MainHeaderComponent implements OnInit {
    private authService = inject(BuyerAuthService);
    private categoryService = inject(CategoryService);
    private router = inject(Router);
    
    isSticky = signal(false);
    showProfileMenu = signal(false);
    
    // Search functionality
    searchQuery = signal('');
    showSearchSuggestions = signal(false);
    searchSuggestions = signal<SearchSuggestion[]>([]);
    categories = signal<Category[]>([]);
    isLoadingSearch = signal(false);

    // Auth state from service
    isAuthenticated = this.authService.isAuthenticated;
    currentBuyer = this.authService.buyer;

    // Computed values
    buyerInitials = computed(() => {
        const buyer = this.currentBuyer();
        if (!buyer) return '';
        const names = buyer.name.split(' ');
        if (names.length >= 2) {
            return names[0][0] + names[1][0];
        }
        return buyer.name.substring(0, 2);
    });

    ngOnInit(): void {
        this.loadCategories();
    }

    loadCategories(): void {
        this.categoryService.getCategories$().subscribe({
            next: (categories) => {
                this.categories.set(categories);
            },
            error: (error) => {
                console.error('Error loading categories:', error);
            }
        });
    }

    @HostListener('window:scroll')
    onWindowScroll() {
        this.isSticky.set(window.scrollY > 100);
    }

    @HostListener('document:click', ['$event'])
    onDocumentClick(event: MouseEvent) {
        const target = event.target as HTMLElement;
        if (!target.closest('.profile-section')) {
            this.showProfileMenu.set(false);
        }
        if (!target.closest('.search-box')) {
            this.showSearchSuggestions.set(false);
        }
    }

    onSearchInput(event: Event): void {
        const query = (event.target as HTMLInputElement).value;
        this.searchQuery.set(query);

        if (query.trim().length < 2) {
            this.showSearchSuggestions.set(false);
            this.searchSuggestions.set([]);
            return;
        }

        this.performSearch(query);
    }

    performSearch(query: string): void {
        const lowerQuery = query.toLowerCase().trim();
        const suggestions: SearchSuggestion[] = [];

        // Search in categories
        this.categories().forEach(category => {
            if (category.name.toLowerCase().includes(lowerQuery)) {
                suggestions.push({
                    type: 'category',
                    id: category.id,
                    name: category.name,
                    icon: category.icon
                });
            }

            // Search in subcategories
            if (category.subcategories) {
                category.subcategories.forEach(subcategory => {
                    if (subcategory.name.toLowerCase().includes(lowerQuery)) {
                        suggestions.push({
                            type: 'subcategory',
                            id: subcategory.id,
                            name: subcategory.name,
                            categoryName: category.name,
                            icon: subcategory.icon
                        });
                    }
                });
            }
        });

        // Limit to 8 suggestions
        this.searchSuggestions.set(suggestions.slice(0, 8));
        this.showSearchSuggestions.set(suggestions.length > 0);
    }

    selectSuggestion(suggestion: SearchSuggestion): void {
        this.showSearchSuggestions.set(false);
        
        if (suggestion.type === 'category') {
            // Navigate to category page
            this.router.navigate(['/categories', suggestion.id]);
        } else {
            // Navigate to subcategory page or search results
            this.router.navigate(['/search'], {
                queryParams: {
                    subcategory: suggestion.id,
                    q: suggestion.name
                }
            });
        }
        
        this.searchQuery.set('');
    }

    onSearchSubmit(event: Event): void {
        event.preventDefault();
        const query = this.searchQuery().trim();
        
        if (query.length < 2) {
            return;
        }

        this.showSearchSuggestions.set(false);
        
        // Navigate to search results page
        this.router.navigate(['/search'], {
            queryParams: { q: query }
        });
        
        this.searchQuery.set('');
    }

    clearSearch(): void {
        this.searchQuery.set('');
        this.showSearchSuggestions.set(false);
        this.searchSuggestions.set([]);
    }

    toggleProfileMenu() {
        this.showProfileMenu.update(show => !show);
    }

    navigateToDashboard() {
        this.showProfileMenu.set(false);
        this.router.navigate(['/buyer/dashboard']);
    }

    logout() {
        this.showProfileMenu.set(false);
        this.authService.logout();
        this.router.navigate(['/']);
    }
}
