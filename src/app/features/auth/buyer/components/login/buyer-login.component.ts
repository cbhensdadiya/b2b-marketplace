import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { BuyerAuthService } from '../../services/buyer-auth.service';

@Component({
    selector: 'app-buyer-login',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule, RouterLink],
    templateUrl: './buyer-login.component.html',
    styleUrl: './buyer-login.component.css'
})
export class BuyerLoginComponent {
    loginForm: FormGroup;
    isLoading = signal(false);
    errorMessage = signal('');
    successMessage = signal('');
    showPassword = signal(false);
    returnUrl: string = '/buyer/dashboard';

    constructor(
        private fb: FormBuilder,
        private authService: BuyerAuthService,
        private router: Router,
        private route: ActivatedRoute
    ) {
        this.loginForm = this.fb.group({
            email: ['', [Validators.required, Validators.email]],
            password: ['', [Validators.required, Validators.minLength(6)]]
        });

        // Get return url from route parameters or default to dashboard
        this.returnUrl = this.route.snapshot.queryParams['returnUrl'] || '/buyer/dashboard';
        
        // Check for success message from signup
        const message = this.route.snapshot.queryParams['message'];
        if (message) {
            this.successMessage.set(message);
        }
    }

    onSubmit(): void {
        if (this.loginForm.invalid) {
            this.loginForm.markAllAsTouched();
            return;
        }

        this.isLoading.set(true);
        this.errorMessage.set('');

        this.authService.login(this.loginForm.value).subscribe({
            next: (response) => {
                this.isLoading.set(false);
                console.log('Login successful:', response);
                this.router.navigate([this.returnUrl]);
            },
            error: (error) => {
                this.isLoading.set(false);
                this.errorMessage.set(
                    error.error?.message || 'Login failed. Please check your credentials.'
                );
            }
        });
    }

    togglePasswordVisibility(): void {
        this.showPassword.set(!this.showPassword());
    }

    getFieldError(fieldName: string): string {
        const field = this.loginForm.get(fieldName);
        if (field?.hasError('required')) {
            return `${this.getFieldLabel(fieldName)} is required`;
        }
        if (field?.hasError('email')) {
            return 'Please enter a valid email address';
        }
        if (field?.hasError('minlength')) {
            return `${this.getFieldLabel(fieldName)} must be at least 6 characters`;
        }
        return '';
    }

    private getFieldLabel(fieldName: string): string {
        const labels: { [key: string]: string } = {
            email: 'Email',
            password: 'Password'
        };
        return labels[fieldName] || fieldName;
    }

    isFieldInvalid(fieldName: string): boolean {
        const field = this.loginForm.get(fieldName);
        return !!(field && field.invalid && field.touched);
    }
}
