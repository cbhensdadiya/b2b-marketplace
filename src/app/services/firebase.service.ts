import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { initializeApp, FirebaseApp } from 'firebase/app';
import { 
    getAuth, 
    Auth, 
    RecaptchaVerifier, 
    signInWithPhoneNumber, 
    ConfirmationResult
} from 'firebase/auth';
import { firebaseConfig } from '../../environments/firebase.config';

@Injectable({
    providedIn: 'root'
})
export class FirebaseService {
    private app: FirebaseApp | null = null;
    private auth: Auth | null = null;
    private recaptchaVerifier: RecaptchaVerifier | null = null;
    private confirmationResult: ConfirmationResult | null = null;
    private platformId = inject(PLATFORM_ID);
    private isBrowser = isPlatformBrowser(this.platformId);

    constructor() {
        if (this.isBrowser) {
            this.initializeFirebase();
        }
    }

    /**
     * Initialize Firebase
     */
    private initializeFirebase(): void {
        try {
            // Check if already initialized
            if (this.app && this.auth) {
                console.log('✅ Firebase already initialized');
                return;
            }

            this.app = initializeApp(firebaseConfig);
            this.auth = getAuth(this.app);
            
            // Set language to English
            this.auth.languageCode = 'en';
            
            console.log('✅ Firebase initialized successfully');
            console.log('📱 Firebase Auth ready for phone authentication');
        } catch (error: any) {
            // Check if already initialized error
            if (error.code === 'app/duplicate-app') {
                console.log('✅ Firebase already initialized (duplicate app)');
            } else {
                console.error('❌ Error initializing Firebase:', error);
            }
        }
    }

    /**
     * Setup reCAPTCHA verifier
     * @param containerId - ID of the HTML element for reCAPTCHA
     */
    setupRecaptcha(containerId: string): Promise<void> {
        return new Promise((resolve, reject) => {
            if (!this.isBrowser || !this.auth) {
                console.error('Firebase Auth not available');
                reject(new Error('Firebase Auth not available'));
                return;
            }

            try {
                // Clear existing verifier
                if (this.recaptchaVerifier) {
                    try {
                        this.recaptchaVerifier.clear();
                    } catch (e) {
                        console.warn('Could not clear existing verifier:', e);
                    }
                    this.recaptchaVerifier = null;
                }

                // Check if container exists
                const container = document.getElementById(containerId);
                if (!container) {
                    console.error(`❌ Container with id '${containerId}' not found`);
                    reject(new Error(`Container with id '${containerId}' not found`));
                    return;
                }

                // Create new verifier
                this.recaptchaVerifier = new RecaptchaVerifier(this.auth, containerId, {
                    size: 'invisible',
                    callback: () => {
                        console.log('✅ reCAPTCHA verified');
                    },
                    'expired-callback': () => {
                        console.warn('⚠️ reCAPTCHA expired');
                    }
                });

                // Render the reCAPTCHA
                this.recaptchaVerifier.render().then(() => {
                    console.log('✅ reCAPTCHA verifier setup and rendered successfully');
                    resolve();
                }).catch((error) => {
                    console.error('❌ Error rendering reCAPTCHA:', error);
                    reject(error);
                });

            } catch (error) {
                console.error('❌ Error setting up reCAPTCHA:', error);
                reject(error);
            }
        });
    }

    /**
     * Send OTP to phone number
     * @param phoneNumber - Phone number with country code (e.g., +919876543210)
     */
    async sendOTP(phoneNumber: string): Promise<{ success: boolean; message: string }> {
        if (!this.isBrowser || !this.auth) {
            return {
                success: false,
                message: 'Firebase not initialized'
            };
        }

        if (!this.recaptchaVerifier) {
            console.warn('⚠️ reCAPTCHA not setup, attempting to setup now...');
            try {
                await this.setupRecaptcha('recaptcha-container');
            } catch (error) {
                return {
                    success: false,
                    message: 'Failed to setup reCAPTCHA. Please refresh the page.'
                };
            }
        }

        try {
            // Ensure phone number has country code
            const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+91${phoneNumber}`;
            
            console.log('📱 Sending OTP to:', formattedPhone);

            this.confirmationResult = await signInWithPhoneNumber(
                this.auth,
                formattedPhone,
                this.recaptchaVerifier!
            );

            console.log('✅ OTP sent successfully');

            return {
                success: true,
                message: 'OTP sent successfully'
            };
        } catch (error: any) {
            console.error('❌ Error sending OTP:', error);
            console.error('Error details:', {
                code: error.code,
                message: error.message,
                stack: error.stack
            });
            
            // Reset reCAPTCHA on error for retry
            if (this.recaptchaVerifier) {
                try {
                    this.recaptchaVerifier.clear();
                    this.recaptchaVerifier = null;
                } catch (e) {
                    console.warn('Could not clear verifier:', e);
                }
            }

            return {
                success: false,
                message: this.getErrorMessage(error)
            };
        }
    }

    /**
     * Verify OTP
     * @param otp - 6-digit OTP code
     */
    async verifyOTP(otp: string): Promise<{ success: boolean; message: string; uid?: string }> {
        if (!this.confirmationResult) {
            return {
                success: false,
                message: 'No OTP request found. Please request OTP first.'
            };
        }

        try {
            console.log('🔐 Verifying OTP...');

            const result = await this.confirmationResult.confirm(otp);
            const uid = result.user.uid;

            console.log('✅ OTP verified successfully. UID:', uid);

            return {
                success: true,
                message: 'Phone number verified successfully',
                uid: uid
            };
        } catch (error: any) {
            console.error('❌ Error verifying OTP:', error);

            return {
                success: false,
                message: this.getErrorMessage(error)
            };
        }
    }

    /**
     * Get user-friendly error message
     */
    private getErrorMessage(error: any): string {
        const errorCode = error.code;

        switch (errorCode) {
            case 'auth/invalid-phone-number':
                return 'Invalid phone number format';
            case 'auth/missing-phone-number':
                return 'Phone number is required';
            case 'auth/quota-exceeded':
                return 'SMS quota exceeded. Please try again later';
            case 'auth/invalid-verification-code':
                return 'Invalid OTP. Please check and try again';
            case 'auth/code-expired':
                return 'OTP has expired. Please request a new one';
            case 'auth/too-many-requests':
                return 'Too many attempts. Please try again later';
            case 'auth/captcha-check-failed':
                return 'reCAPTCHA verification failed. Please try again';
            default:
                return error.message || 'An error occurred. Please try again';
        }
    }

    /**
     * Clear reCAPTCHA verifier
     */
    clearRecaptcha(): void {
        if (this.recaptchaVerifier) {
            try {
                this.recaptchaVerifier.clear();
            } catch (error) {
                console.warn('Error clearing reCAPTCHA:', error);
            }
            this.recaptchaVerifier = null;
        }
    }

    /**
     * Reset confirmation result
     */
    resetConfirmation(): void {
        this.confirmationResult = null;
    }

    /**
     * Get Firebase Auth instance
     */
    getAuth(): Auth | null {
        return this.auth;
    }

    /**
     * Check if Firebase is initialized
     */
    isInitialized(): boolean {
        return !!(this.app && this.auth);
    }
}
