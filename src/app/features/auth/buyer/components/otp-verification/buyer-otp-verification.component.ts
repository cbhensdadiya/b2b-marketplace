import { Component, signal, ViewChildren, QueryList, ElementRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { BuyerAuthService } from '../../services/buyer-auth.service';

@Component({
    selector: 'app-buyer-otp-verification',
    standalone: true,
    imports: [CommonModule, RouterLink],
    templateUrl: './buyer-otp-verification.component.html',
    styleUrl: './buyer-otp-verification.component.css'
})
export class BuyerOtpVerificationComponent implements OnInit {
    @ViewChildren('otpInput') otpInputs!: QueryList<ElementRef>;

    mobile = signal('');
    otpValues = signal<string[]>(['', '', '', '', '', '']);
    isLoading = signal(false);
    isResending = signal(false);
    errorMessage = signal('');
    successMessage = signal('');

    constructor(
        private authService: BuyerAuthService,
        private router: Router
    ) {
        // Get mobile number from navigation state
        const navigation = this.router.getCurrentNavigation();
        const state = navigation?.extras?.state as { mobile: string };
        
        if (state?.mobile) {
            this.mobile.set(state.mobile);
        } else {
            // If no mobile number, redirect to signup
            this.router.navigate(['/buyer/signup']);
        }
    }

    ngOnInit(): void {
        // Focus first input after view init
        setTimeout(() => {
            const firstInput = this.otpInputs.first;
            if (firstInput) {
                firstInput.nativeElement.focus();
            }
        }, 100);
    }

    onOtpInput(event: Event, index: number): void {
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

        // Auto-verify if all fields are filled
        if (newOtpValues.every(v => v !== '')) {
            this.verifyOtp();
        }
    }

    onOtpKeyDown(event: KeyboardEvent, index: number): void {
        const input = event.target as HTMLInputElement;

        // Handle backspace
        if (event.key === 'Backspace' && !input.value && index > 0) {
            const prevInput = this.otpInputs.toArray()[index - 1];
            if (prevInput) {
                prevInput.nativeElement.focus();
            }
        }
    }

    onOtpPaste(event: ClipboardEvent): void {
        event.preventDefault();
        const pastedData = event.clipboardData?.getData('text');
        
        if (pastedData && /^\d{6}$/.test(pastedData)) {
            const digits = pastedData.split('');
            this.otpValues.set(digits);
            
            // Update input fields
            this.otpInputs.forEach((input, index) => {
                input.nativeElement.value = digits[index];
            });
            
            // Auto-verify
            this.verifyOtp();
        }
    }

    verifyOtp(): void {
        const otpString = this.otpValues().join('');
        
        if (otpString.length !== 6) {
            this.errorMessage.set('Please enter complete OTP');
            return;
        }

        this.isLoading.set(true);
        this.errorMessage.set('');
        this.successMessage.set('');

        this.authService.verifyOtp({
            mobile: this.mobile(),
            otp: otpString
        }).subscribe({
            next: (response) => {
                this.isLoading.set(false);
                this.successMessage.set('Mobile number verified successfully!');
                
                // Redirect to login after 2 seconds
                setTimeout(() => {
                    this.router.navigate(['/buyer/login']);
                }, 2000);
            },
            error: (error) => {
                this.isLoading.set(false);
                this.errorMessage.set(
                    error.error?.message || 'Invalid OTP. Please try again.'
                );
                
                // Clear OTP fields
                this.clearOtp();
            }
        });
    }

    resendOtp(): void {
        this.isResending.set(true);
        this.errorMessage.set('');
        this.successMessage.set('');

        this.authService.resendOtp(this.mobile()).subscribe({
            next: (response) => {
                this.isResending.set(false);
                this.successMessage.set('OTP resent successfully!');
                this.clearOtp();
            },
            error: (error) => {
                this.isResending.set(false);
                this.errorMessage.set(
                    error.error?.message || 'Failed to resend OTP. Please try again.'
                );
            }
        });
    }

    clearOtp(): void {
        this.otpValues.set(['', '', '', '', '', '']);
        this.otpInputs.forEach(input => {
            input.nativeElement.value = '';
        });
        
        // Focus first input
        const firstInput = this.otpInputs.first;
        if (firstInput) {
            firstInput.nativeElement.focus();
        }
    }

    getMaskedMobile(): string {
        const mobile = this.mobile();
        if (mobile.length === 10) {
            return `******${mobile.slice(-4)}`;
        }
        return mobile;
    }
}
