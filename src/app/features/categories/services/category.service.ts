import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, forkJoin, switchMap } from 'rxjs';
import { Category, Subcategory } from '../models/category.model';
import { environment } from '../../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class CategoryService {
    private readonly API_URL = `${environment.apiUrl}/public`;
    private categories = signal<Category[]>([]);
    private isLoaded = signal(false);

    constructor(private http: HttpClient) {}

    /**
     * Load categories from API with subcategories
     */
    loadCategories(): Observable<Category[]> {
        return this.http.get<Category[]>(`${this.API_URL}/categories`).pipe(
            switchMap(categories => {
                if (categories.length === 0) {
                    return new Observable<Category[]>(observer => {
                        observer.next([]);
                        observer.complete();
                    });
                }

                // For each category, fetch its subcategories
                const categoryRequests = categories.map(category =>
                    this.http.get<Subcategory[]>(`${this.API_URL}/categories/${category.id}/subcategories`).pipe(
                        tap(subcategories => {
                            category.subcategories = subcategories;
                        })
                    )
                );
                
                // Wait for all subcategory requests to complete, then return categories
                return forkJoin(categoryRequests).pipe(
                    tap(() => {
                        this.categories.set(categories);
                        this.isLoaded.set(true);
                    }),
                    switchMap(() => new Observable<Category[]>(observer => {
                        observer.next(categories);
                        observer.complete();
                    }))
                );
            })
        );
    }

    /**
     * Get all categories (from cache if loaded, otherwise fetch)
     */
    getCategories(): Category[] {
        if (!this.isLoaded()) {
            this.loadCategories().subscribe();
        }
        return this.categories();
    }

    /**
     * Get categories as Observable
     */
    getCategories$(): Observable<Category[]> {
        if (this.isLoaded()) {
            return new Observable(observer => {
                observer.next(this.categories());
                observer.complete();
            });
        }
        return this.loadCategories();
    }

    /**
     * Get popular categories (first 12 by display order)
     */
    getPopularCategories(): Category[] {
        return this.categories()
            .sort((a, b) => a.display_order - b.display_order)
            .slice(0, 12);
    }

    /**
     * Get category by ID
     */
    getCategoryById(id: string): Category | undefined {
        return this.categories().find(cat => cat.id === id);
    }

    /**
     * Get category with subcategories from API
     */
    getCategoryWithSubcategories(categoryId: string): Observable<Category> {
        return this.http.get<Category>(`${this.API_URL}/categories/${categoryId}`);
    }

    /**
     * Get subcategories for a category
     */
    getSubcategories(categoryId: string): Observable<Subcategory[]> {
        return this.http.get<Subcategory[]>(`${this.API_URL}/categories/${categoryId}/subcategories`);
    }

    /**
     * Get categories for menu display
     */
    getMenuCategories(): Observable<Category[]> {
        return this.http.get<Category[]>(`${this.API_URL}/menu-categories`);
    }

    /**
     * Refresh categories from API
     */
    refreshCategories(): Observable<Category[]> {
        this.isLoaded.set(false);
        return this.loadCategories();
    }

    /**
     * Clear cache
     */
    clearCache(): void {
        this.categories.set([]);
        this.isLoaded.set(false);
    }
}
