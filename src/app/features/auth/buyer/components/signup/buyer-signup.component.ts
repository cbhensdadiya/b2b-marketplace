import { Component, signal, ElementRef, ViewChildren, QueryList, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { BuyerAuthService } from '../../services/buyer-auth.service';
import { FirebaseService } from '../../../../../services/firebase.service';

@Component({
    selector: 'app-buyer-signup',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterLink],
    templateUrl: './buyer-signup.component.html',
    styleUrl: './buyer-signup.component.css'
})
export class BuyerSignupComponent implements OnInit, OnDestroy {
    @ViewChildren('otpInput') otpInputs!: QueryList<ElementRef>;

    signupForm: FormGroup;
    isLoading = signal(false);
    errorMessage = signal('');
    showPassword = signal(false);

    // OTP state
    showOtpFields = signal(false);
    otpSent = signal(false);
    otpVerified = signal(false);
    otpValues = signal<string[]>(['', '', '', '', '', '']);
    otpError = signal('');
    isVerifyingOtp = signal(false);

    constructor(
        private fb: FormBuilder,
        private authService: BuyerAuthService,
        private firebaseService: FirebaseService,
        private router: Router
    ) {
        this.signupForm = this.fb.group({
            name: ['', [Validators.required, Validators.minLength(2)]],
            email: ['', [Validators.required, Validators.email]],
            mobile: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
            password: ['', [Validators.required, Validators.minLength(6)]]
        });
    }

    ngOnInit(): void {
        // Setup Firebase reCAPTCHA after view initializes
        setTimeout(() => {
            if (this.firebaseService.isInitialized()) {
                this.firebaseService.setupRecaptcha('recaptcha-container')
                    .then(() => {
                        console.log('✅ Firebase reCAPTCHA setup complete');
                    })
                    .catch((error) => {
                        console.error('❌ Firebase reCAPTCHA setup failed:', error);
                        this.errorMessage.set('Failed to initialize SMS verification. Please refresh the page.');
                    });
            } else {
                console.warn('⚠️ Firebase not initialized');
                this.errorMessage.set('Firebase not initialized. Please refresh the page.');
            }
        }, 1500); // Increased timeout for Angular 21
    }

    ngOnDestroy(): void {
        // Clean up Firebase resources
        this.firebaseService.clearRecaptcha();
        this.firebaseService.resetConfirmation();
    }

    onMobileChange() {
        const mobileControl = this.signupForm.get('mobile');
        if (mobileControl?.valid && mobileControl.value.length === 10) {
            // Show OTP fields when mobile number is valid
            if (!this.otpSent()) {
                this.showOtpFields.set(true);
            }
        } else {
            this.showOtpFields.set(false);
            this.otpSent.set(false);
            this.otpVerified.set(false);
            this.otpValues.set(['', '', '', '', '', '']);
        }
    }

    onSendOtp() {
        const mobileControl = this.signupForm.get('mobile');
        if (mobileControl?.valid) {
            this.isLoading.set(true);
            this.errorMessage.set('');
            this.otpError.set('');

            const mobile = mobileControl.value;
            const phoneNumber = mobile.startsWith('+') ? mobile : `+91${mobile}`;

            console.log('📱 Attempting to send OTP via Firebase to:', phoneNumber);

            // Send OTP via Firebase
            this.firebaseService.sendOTP(phoneNumber).then(result => {
                this.isLoading.set(false);
                
                if (result.success) {
                    console.log('✅ Firebase OTP sent successfully');
                    this.otpSent.set(true);
                    this.otpError.set('');
                    this.errorMessage.set('');
                    
                    // Don't register in backend yet - wait for OTP verification
                    // Backend registration will happen after Firebase OTP is verified
                    
                    // Focus first OTP input
                    setTimeout(() => {
                        const firstInput = this.otpInputs.first;
                        if (firstInput) {
                            firstInput.nativeElement.focus();
                        }
                    }, 100);
                } else {
                    console.error('❌ Firebase OTP send failed:', result.message);
                    this.errorMessage.set(result.message);
                    
                    // If reCAPTCHA issue, try to reinitialize
                    if (result.message.includes('reCAPTCHA') || result.message.includes('setup')) {
                        console.log('🔄 Attempting to reinitialize reCAPTCHA...');
                        this.firebaseService.setupRecaptcha('recaptcha-container')
                            .then(() => {
                                console.log('✅ reCAPTCHA reinitialized');
                                this.errorMessage.set('Please try sending OTP again.');
                            })
                            .catch((error) => {
                                console.error('❌ reCAPTCHA reinit failed:', error);
                            });
                    }
                }
            }).catch(error => {
                this.isLoading.set(false);
                console.error('❌ Firebase OTP error:', error);
                this.errorMessage.set('Failed to send OTP. Please refresh the page and try again.');
            });
        }
    }

    onOtpInput(event: Event, index: number) {
        const input = event.target as HTMLInputElement;
        const value = input.value;

        // Only allow numbers
        if (!/^\d*$/.test(value)) {
            input.value = '';
            return;
        }

        // Update OTP values
        const newOtpValues = [...this.otpValues()];
        newOtpValues[index] = value;
        this.otpValues.set(newOtpValues);

        // Move to next input if value entered
        if (value && index < 5) {
            const nextInput = this.otpInputs.toArray()[index + 1];
            if (nextInput) {
                nextInput.nativeElement.focus();
            }
        }

        // Check if all OTP fields are filled
        if (newOtpValues.every(v => v !== '')) {
            this.verifyOtp();
        }
    }

    onOtpKeyDown(event: KeyboardEvent, index: number) {
        const input = event.target as HTMLInputElement;

        // Handle backspace
        if (event.key === 'Backspace' && !input.value && index > 0) {
            const prevInput = this.otpInputs.toArray()[index - 1];
            if (prevInput) {
                prevInput.nativeElement.focus();
            }
        }
    }

    onOtpPaste(event: ClipboardEvent) {
        event.preventDefault();
        const pastedData = event.clipboardData?.getData('text');
        
        if (pastedData && /^\d{6}$/.test(pastedData)) {
            const digits = pastedData.split('');
            this.otpValues.set(digits);
            
            // Update input fields
            this.otpInputs.forEach((input, index) => {
                input.nativeElement.value = digits[index];
            });
            
            // Verify OTP
            this.verifyOtp();
        }
    }

    verifyOtp() {
        const otpString = this.otpValues().join('');
        const mobileControl = this.signupForm.get('mobile');
        
        if (otpString.length === 6 && mobileControl?.value) {
            this.isVerifyingOtp.set(true);
            this.otpError.set('');

            console.log('🔐 Verifying OTP with Firebase...');

            // Verify OTP with Firebase
            this.firebaseService.verifyOTP(otpString).then(result => {
                if (result.success && result.uid) {
                    console.log('✅ Firebase OTP verified successfully');
                    console.log('🔑 Firebase UID:', result.uid);

                    // Now register user in backend with Firebase UID
                    const signupData = {
                        ...this.signupForm.value,
                        role: 'Buyer' as const,
                        firebase_uid: result.uid
                    };

                    this.authService.signup(signupData).subscribe({
                        next: (response) => {
                            this.isVerifyingOtp.set(false);
                            console.log('✅ Backend user created:', response);
                            this.otpVerified.set(true);
                            this.otpError.set('');
                        },
                        error: (error) => {
                            this.isVerifyingOtp.set(false);
                            console.error('❌ Backend signup error:', error);
                            console.error('Error details:', {
                                status: error.status,
                                statusText: error.statusText,
                                error: error.error,
                                message: error.message
                            });
                            
                            // Check specific error types
                            if (error.status === 400) {
                                const detail = error.error?.detail || '';
                                if (detail.includes('Email already registered')) {
                                    this.otpError.set('Email already registered. Please use a different email.');
                                } else if (detail.includes('Mobile number already registered')) {
                                    this.otpError.set('Mobile number already registered. Please use a different number.');
                                } else {
                                    this.otpError.set(detail || 'Invalid signup data. Please check your information.');
                                }
                            } else if (error.status === 500) {
                                // Check if it's a database column error
                                const errorMsg = error.error?.detail || error.message || '';
                                if (errorMsg.includes('firebase_uid') || errorMsg.includes('column')) {
                                    this.otpError.set('Database not ready. Please run: apply_firebase_migration.bat');
                                } else {
                                    this.otpError.set('Server error. Please contact support.');
                                }
                            } else if (error.status === 0) {
                                this.otpError.set('Cannot connect to server. Please check if backend is running.');
                            } else {
                                this.otpError.set('Failed to create account. Please try again.');
                            }
                        }
                    });
                } else {
                    this.isVerifyingOtp.set(false);
                    this.otpVerified.set(false);
                    console.error('❌ Firebase OTP verification failed:', result.message);
                    this.otpError.set(result.message);
                }
            }).catch(error => {
                this.isVerifyingOtp.set(false);
                this.otpVerified.set(false);
                console.error('❌ Firebase OTP verification error:', error);
                this.otpError.set('Failed to verify OTP. Please try again.');
            });
        }
    }

    onResendOtp() {
        console.log('🔄 Resending OTP via Firebase');
        this.otpValues.set(['', '', '', '', '', '']);
        this.otpVerified.set(false);
        this.otpError.set('');
        this.otpSent.set(false);
        
        // Clear input fields
        this.otpInputs.forEach(input => {
            input.nativeElement.value = '';
        });
        
        // Reset Firebase confirmation
        this.firebaseService.resetConfirmation();
        
        // Send new OTP
        this.onSendOtp();
    }

    onSubmit(): void {
        if (this.signupForm.invalid || !this.otpVerified()) {
            this.signupForm.markAllAsTouched();
            if (!this.otpVerified()) {
                this.errorMessage.set('Please verify your mobile number with OTP');
            }
            return;
        }

        // Navigate to login page after successful verification
        this.router.navigate(['/buyer/login'], {
            queryParams: { message: 'Account created successfully. Please login.' }
        });
    }

    isFormValid(): boolean {
        return this.signupForm.valid && this.otpVerified();
    }

    togglePasswordVisibility(): void {
        this.showPassword.set(!this.showPassword());
    }

    getFieldError(fieldName: string): string {
        const field = this.signupForm.get(fieldName);
        if (field?.hasError('required')) {
            return `${this.getFieldLabel(fieldName)} is required`;
        }
        if (field?.hasError('email')) {
            return 'Please enter a valid email address';
        }
        if (field?.hasError('minlength')) {
            const minLength = field.errors?.['minlength'].requiredLength;
            return `${this.getFieldLabel(fieldName)} must be at least ${minLength} characters`;
        }
        if (field?.hasError('pattern') && fieldName === 'mobile') {
            return 'Please enter a valid 10-digit mobile number';
        }
        return '';
    }

    private getFieldLabel(fieldName: string): string {
        const labels: { [key: string]: string } = {
            name: 'Name',
            email: 'Email',
            mobile: 'Mobile Number',
            password: 'Password'
        };
        return labels[fieldName] || fieldName;
    }

    isFieldInvalid(fieldName: string): boolean {
        const field = this.signupForm.get(fieldName);
        return !!(field && field.invalid && field.touched);
    }
}
