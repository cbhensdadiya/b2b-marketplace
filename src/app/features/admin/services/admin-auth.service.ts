import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface AdminUser {
    id: string;
    name: string;
    email: string;
    mobile: string;
    role: string;
    is_verified: boolean;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface AdminLoginResponse {
    success: boolean;
    message: string;
    access_token: string;
    token_type: string;
    user: AdminUser;
}

@Injectable({
    providedIn: 'root'
})
export class AdminAuthService {
    private readonly API_URL = `${environment.apiUrl}/admin/auth`;
    private readonly TOKEN_KEY = 'admin_access_token';
    private readonly USER_KEY = 'admin_user';

    currentUser = signal<AdminUser | null>(null);
    isAuthenticated = signal<boolean>(false);

    constructor(
        private http: HttpClient,
        private router: Router
    ) {
        // Load user from storage immediately (synchronously)
        this.loadUserFromStorage();
    }

    login(email: string, password: string): Observable<AdminLoginResponse> {
        return this.http.post<AdminLoginResponse>(`${this.API_URL}/login`, {
            email,
            password
        }).pipe(
            tap(response => {
                if (response.success) {
                    this.setSession(response);
                }
            }),
            catchError(error => {
                console.error('Login error:', error);
                return throwError(() => error);
            })
        );
    }

    private setSession(response: AdminLoginResponse): void {
        if (typeof window !== 'undefined' && window.localStorage) {
            try {
                localStorage.setItem(this.TOKEN_KEY, response.access_token);
                localStorage.setItem(this.USER_KEY, JSON.stringify(response.user));
                this.currentUser.set(response.user);
                this.isAuthenticated.set(true);
                console.log('✅ Admin session saved:', response.user.email);
            } catch (e) {
                console.error('❌ Error saving admin session:', e);
            }
        }
    }

    private loadUserFromStorage(): void {
        if (typeof window !== 'undefined' && window.localStorage) {
            try {
                const token = localStorage.getItem(this.TOKEN_KEY);
                const userStr = localStorage.getItem(this.USER_KEY);

                console.log('📦 Loading admin auth from localStorage...');
                console.log('  Token exists:', !!token);
                console.log('  User data exists:', !!userStr);

                if (token && userStr) {
                    const user = JSON.parse(userStr);
                    this.currentUser.set(user);
                    this.isAuthenticated.set(true);
                    console.log('✅ Admin session restored:', user.email);
                    console.log('  isAuthenticated:', this.isAuthenticated());
                } else {
                    this.isAuthenticated.set(false);
                    console.log('⚠️ No admin session found in localStorage');
                }
            } catch (e) {
                console.error('❌ Error loading admin session:', e);
                this.clearSession();
            }
        } else {
            console.log('⚠️ localStorage not available (SSR mode)');
        }
    }

    private clearSession(): void {
        if (typeof window !== 'undefined' && window.localStorage) {
            localStorage.removeItem(this.TOKEN_KEY);
            localStorage.removeItem(this.USER_KEY);
        }
        this.currentUser.set(null);
        this.isAuthenticated.set(false);
    }

    logout(): void {
        this.clearSession();
        this.router.navigate(['/admin/login']);
    }

    getToken(): string | null {
        if (typeof window !== 'undefined' && window.localStorage) {
            return localStorage.getItem(this.TOKEN_KEY);
        }
        return null;
    }

    isLoggedIn(): boolean {
        console.log('🔍 Checking if admin is logged in...');
        
        // First check if we have a token in localStorage
        if (typeof window !== 'undefined' && window.localStorage) {
            const token = localStorage.getItem(this.TOKEN_KEY);
            const userStr = localStorage.getItem(this.USER_KEY);
            
            console.log('  Token in localStorage:', !!token);
            console.log('  User in localStorage:', !!userStr);
            console.log('  isAuthenticated signal:', this.isAuthenticated());
            
            if (token && userStr) {
                // If we have token but signal is false, restore the session
                if (!this.isAuthenticated()) {
                    try {
                        const user = JSON.parse(userStr);
                        this.currentUser.set(user);
                        this.isAuthenticated.set(true);
                        console.log('✅ Session restored on isLoggedIn check');
                    } catch (e) {
                        console.error('❌ Error restoring session:', e);
                        this.clearSession();
                        return false;
                    }
                }
                console.log('✅ Admin is logged in');
                return true;
            }
        }

        console.log('❌ Admin is NOT logged in');
        return false;
    }

    // Method to refresh auth state from storage
    refreshAuthState(): void {
        console.log('🔄 Refreshing admin auth state...');
        this.loadUserFromStorage();
    }
}
