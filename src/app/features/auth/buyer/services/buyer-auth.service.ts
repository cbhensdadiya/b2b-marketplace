import { Injectable, signal, computed, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import {
    Buyer,
    LoginRequest,
    LoginResponse,
    SignupRequest,
    SignupResponse,
    OtpVerificationRequest,
    OtpVerificationResponse,
    AuthState
} from '../models/buyer.model';

/**
 * Buyer Authentication Service
 * 
 * Connected to Python FastAPI Backend
 * - Backend URL: http://localhost:8000/api/buyer/auth
 * - JWT token-based authentication
 * - Real OTP verification via SMS
 * 
 * DEMO MODE: Set to false - Using real backend API
 */
@Injectable({
    providedIn: 'root'
})
export class BuyerAuthService {
    private readonly API_URL = `${environment.apiUrl}/buyer/auth`;
    private readonly TOKEN_KEY = 'buyer_auth_token';
    private readonly BUYER_KEY = 'buyer_data';
    private readonly DEMO_MODE = false; // Connected to real backend
    private platformId = inject(PLATFORM_ID);
    private isBrowser = isPlatformBrowser(this.platformId);

    // Signals for state management
    private authState = signal<AuthState>({
        buyer: this.getBuyerFromStorage(),
        token: this.getTokenFromStorage(),
        isAuthenticated: !!this.getTokenFromStorage()
    });

    // Computed signals
    buyer = computed(() => this.authState().buyer);
    token = computed(() => this.authState().token);
    isAuthenticated = computed(() => this.authState().isAuthenticated);

    constructor(
        private http: HttpClient,
        private router: Router
    ) {
        this.initializeAuth();
    }

    /**
     * Initialize authentication state from storage
     */
    private initializeAuth(): void {
        if (!this.isBrowser) return;

        const token = this.getTokenFromStorage();
        const buyer = this.getBuyerFromStorage();

        if (token && buyer) {
            this.authState.set({
                buyer,
                token,
                isAuthenticated: true
            });
        }
    }

    /**
     * Login buyer
     */
    login(credentials: LoginRequest): Observable<LoginResponse> {
        // Demo mode - simulate API response
        if (this.DEMO_MODE) {
            console.log('DEMO MODE: Login credentials:', credentials);
            return new Observable(observer => {
                setTimeout(() => {
                    // Create demo buyer
                    const demoBuyer: Buyer = {
                        id: 'demo_buyer_123',
                        name: 'Demo Buyer',
                        email: credentials.email,
                        mobile: '1234567890',
                        role: 'Buyer',
                        isVerified: true,
                        createdAt: new Date()
                    };

                    const response: LoginResponse = {
                        token: 'demo_token_' + Date.now(),
                        buyer: demoBuyer
                    };

                    observer.next(response);
                    observer.complete();
                }, 1000);
            });
        }

        return this.http.post<LoginResponse>(`${this.API_URL}/login`, credentials).pipe(
            tap(response => {
                this.setAuthData(response.token, response.buyer);
            }),
            catchError(error => {
                console.error('Login error:', error);
                return throwError(() => error);
            })
        );
    }

    /**
     * Signup new buyer
     */
    signup(data: SignupRequest): Observable<SignupResponse> {
        // Automatically set role as Buyer
        const signupData: SignupRequest = {
            ...data,
            role: 'Buyer'
        };

        // Demo mode - simulate API response
        if (this.DEMO_MODE) {
            console.log('DEMO MODE: Signup data:', signupData);
            return new Observable(observer => {
                setTimeout(() => {
                    observer.next({
                        message: 'Signup successful. OTP sent to mobile.',
                        buyerId: 'demo_buyer_' + Date.now(),
                        mobile: signupData.mobile
                    });
                    observer.complete();
                }, 1000);
            });
        }

        return this.http.post<SignupResponse>(`${this.API_URL}/signup`, signupData).pipe(
            catchError(error => {
                console.error('Signup error:', error);
                return throwError(() => error);
            })
        );
    }

    /**
     * Verify OTP
     */
    verifyOtp(data: OtpVerificationRequest): Observable<OtpVerificationResponse> {
        // Demo mode - simulate API response
        if (this.DEMO_MODE) {
            console.log('DEMO MODE: Verifying OTP:', data);
            return new Observable(observer => {
                setTimeout(() => {
                    // Accept any 6-digit OTP in demo mode
                    if (data.otp.length === 6) {
                        observer.next({
                            message: 'Mobile number verified successfully',
                            success: true
                        });
                    } else {
                        observer.error({
                            error: { message: 'Invalid OTP. Please try again.' }
                        });
                    }
                    observer.complete();
                }, 1000);
            });
        }

        return this.http.post<OtpVerificationResponse>(`${this.API_URL}/verify-otp`, data).pipe(
            catchError(error => {
                console.error('OTP verification error:', error);
                return throwError(() => error);
            })
        );
    }

    /**
     * Resend OTP
     */
    resendOtp(mobile: string): Observable<{ message: string }> {
        // Demo mode - simulate API response
        if (this.DEMO_MODE) {
            console.log('DEMO MODE: Resending OTP to:', mobile);
            return new Observable(observer => {
                setTimeout(() => {
                    observer.next({
                        message: 'OTP resent successfully'
                    });
                    observer.complete();
                }, 1000);
            });
        }

        return this.http.post<{ message: string }>(`${this.API_URL}/resend-otp`, { mobile }).pipe(
            catchError(error => {
                console.error('Resend OTP error:', error);
                return throwError(() => error);
            })
        );
    }

    /**
     * Logout buyer
     */
    logout(): void {
        this.clearAuthData();
        this.router.navigate(['/']);
    }

    /**
     * Set authentication data
     */
    private setAuthData(token: string, buyer: Buyer): void {
        if (!this.isBrowser) return;

        try {
            localStorage.setItem(this.TOKEN_KEY, token);
            localStorage.setItem(this.BUYER_KEY, JSON.stringify(buyer));

            this.authState.set({
                buyer,
                token,
                isAuthenticated: true
            });
        } catch (error) {
            console.error('Error setting auth data:', error);
        }
    }

    /**
     * Clear authentication data
     */
    private clearAuthData(): void {
        if (!this.isBrowser) return;

        try {
            localStorage.removeItem(this.TOKEN_KEY);
            localStorage.removeItem(this.BUYER_KEY);

            this.authState.set({
                buyer: null,
                token: null,
                isAuthenticated: false
            });
        } catch (error) {
            console.error('Error clearing auth data:', error);
        }
    }

    /**
     * Get token from storage
     */
    private getTokenFromStorage(): string | null {
        if (!this.isBrowser) return null;
        
        try {
            return localStorage.getItem(this.TOKEN_KEY);
        } catch (error) {
            console.error('Error getting token from storage:', error);
            return null;
        }
    }

    /**
     * Get buyer from storage
     */
    private getBuyerFromStorage(): Buyer | null {
        if (!this.isBrowser) return null;
        
        try {
            const buyerData = localStorage.getItem(this.BUYER_KEY);
            if (!buyerData) return null;
            
            // Check if it's valid JSON before parsing
            const parsed = JSON.parse(buyerData);
            return parsed;
        } catch (error) {
            console.error('Error parsing buyer data from storage:', error);
            // Clear invalid data
            localStorage.removeItem(this.BUYER_KEY);
            return null;
        }
    }

    /**
     * Check if buyer is authenticated
     */
    isLoggedIn(): boolean {
        return this.isAuthenticated();
    }
}
