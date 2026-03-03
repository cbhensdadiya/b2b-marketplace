import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface PaginatedResponse<T> {
    success: boolean;
    data: T[];
    total: number;
    page: number;
    page_size: number;
    total_pages: number;
}

export interface DashboardStats {
    success: boolean;
    data: {
        users: {
            total: number;
            active: number;
            verified: number;
            inactive: number;
        };
        categories: {
            total: number;
            active: number;
            subcategories: number;
        };
        logins_last_30_days: {
            successful: number;
            failed: number;
            total: number;
        };
        signups_last_30_days: {
            total: number;
            verified: number;
            pending: number;
        };
        recent_activity: any[];
    };
}

@Injectable({
    providedIn: 'root'
})
export class AdminApiService {
    private readonly API_URL = `${environment.apiUrl}/admin`;

    constructor(private http: HttpClient) {}

    // Dashboard
    getDashboardStats(): Observable<DashboardStats> {
        return this.http.get<DashboardStats>(`${this.API_URL}/dashboard/stats`);
    }

    // Users
    getUsers(page: number = 1, pageSize: number = 10, filters?: any): Observable<PaginatedResponse<any>> {
        let params = new HttpParams()
            .set('page', page.toString())
            .set('page_size', pageSize.toString());

        if (filters?.role) params = params.set('role', filters.role);
        if (filters?.is_active !== undefined) params = params.set('is_active', filters.is_active);
        if (filters?.search) params = params.set('search', filters.search);

        return this.http.get<PaginatedResponse<any>>(`${this.API_URL}/users`, { params });
    }

    getUser(userId: string): Observable<any> {
        return this.http.get(`${this.API_URL}/users/${userId}`);
    }

    activateUser(userId: string): Observable<any> {
        return this.http.patch(`${this.API_URL}/users/${userId}/activate`, {});
    }

    deactivateUser(userId: string): Observable<any> {
        return this.http.patch(`${this.API_URL}/users/${userId}/deactivate`, {});
    }

    updateUser(userId: string, data: any): Observable<any> {
        return this.http.put(`${this.API_URL}/users/${userId}`, data);
    }

    deleteUser(userId: string): Observable<any> {
        return this.http.delete(`${this.API_URL}/users/${userId}`);
    }

    // Categories
    getCategories(page: number = 1, pageSize: number = 10, filters?: any): Observable<PaginatedResponse<any>> {
        let params = new HttpParams()
            .set('page', page.toString())
            .set('page_size', pageSize.toString());

        if (filters?.is_active !== undefined) params = params.set('is_active', filters.is_active);
        if (filters?.search) params = params.set('search', filters.search);

        return this.http.get<PaginatedResponse<any>>(`${this.API_URL}/categories`, { params });
    }

    createCategory(data: any): Observable<any> {
        return this.http.post(`${this.API_URL}/categories`, data);
    }

    updateCategory(categoryId: string, data: any): Observable<any> {
        return this.http.put(`${this.API_URL}/categories/${categoryId}`, data);
    }

    deleteCategory(categoryId: string): Observable<any> {
        return this.http.delete(`${this.API_URL}/categories/${categoryId}`);
    }

    uploadCategoriesExcel(formData: FormData): Observable<any> {
        return this.http.post(`${this.API_URL}/categories/upload-excel`, formData);
    }

    // Subcategories
    getSubcategories(categoryId?: string, page: number = 1, pageSize: number = 10): Observable<PaginatedResponse<any>> {
        let params = new HttpParams()
            .set('page', page.toString())
            .set('page_size', pageSize.toString());

        if (categoryId) params = params.set('category_id', categoryId);

        return this.http.get<PaginatedResponse<any>>(`${this.API_URL}/subcategories`, { params });
    }

    createSubcategory(data: any): Observable<any> {
        return this.http.post(`${this.API_URL}/subcategories`, data);
    }

    updateSubcategory(subcategoryId: string, data: any): Observable<any> {
        return this.http.put(`${this.API_URL}/subcategories/${subcategoryId}`, data);
    }

    deleteSubcategory(subcategoryId: string): Observable<any> {
        return this.http.delete(`${this.API_URL}/subcategories/${subcategoryId}`);
    }

    uploadSubcategoriesExcel(formData: FormData): Observable<any> {
        return this.http.post(`${this.API_URL}/subcategories/upload-excel`, formData);
    }

    // Reports
    getLoginHistory(page: number = 1, pageSize: number = 20): Observable<any> {
        const params = new HttpParams()
            .set('page', page.toString())
            .set('page_size', pageSize.toString());

        return this.http.get(`${this.API_URL}/login-history`, { params });
    }

    getSignupRecords(page: number = 1, pageSize: number = 20): Observable<any> {
        const params = new HttpParams()
            .set('page', page.toString())
            .set('page_size', pageSize.toString());

        return this.http.get(`${this.API_URL}/signup-records`, { params });
    }

    getAuditLogs(page: number = 1, pageSize: number = 20, filters?: any): Observable<any> {
        let params = new HttpParams()
            .set('page', page.toString())
            .set('page_size', pageSize.toString());

        if (filters?.action) params = params.set('action', filters.action);
        if (filters?.entity_type) params = params.set('entity_type', filters.entity_type);

        return this.http.get(`${this.API_URL}/audit-logs`, { params });
    }

    // Quote Requests
    getQuoteRequests(status?: string): Observable<any[]> {
        let params = new HttpParams();
        if (status) params = params.set('status', status);

        return this.http.get<any[]>(`${this.API_URL}/quote-requests`, { params });
    }

    getQuoteRequestDetails(requestId: string): Observable<any> {
        return this.http.get(`${this.API_URL}/quote-requests/${requestId}`);
    }

    createFollowup(requestId: string, data: any): Observable<any> {
        return this.http.post(`${this.API_URL}/quote-requests/${requestId}/followups`, data);
    }

    getFollowups(requestId: string): Observable<any[]> {
        return this.http.get<any[]>(`${this.API_URL}/quote-requests/${requestId}/followups`);
    }
}
