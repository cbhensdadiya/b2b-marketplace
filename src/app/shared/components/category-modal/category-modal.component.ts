import { Component, Input, Output, EventEmitter, signal, ElementRef, ViewChildren, QueryList, inject, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Category, Subcategory } from '../../../features/categories/models/category.model';
import { BuyerAuthService } from '../../../features/auth/buyer/services/buyer-auth.service';
import { CategoryService } from '../../../features/categories/services/category.service';
import { FirebaseService } from '../../../services/firebase.service';
import { environment } from '../../../../environments/environment';

@Component({
    selector: 'app-category-modal',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './category-modal.component.html',
    styleUrl: './category-modal.component.css'
})
export class CategoryModalComponent implements OnInit, OnDestroy {
    @Input() category: Category | null = null;
    @Output() close = new EventEmitter<void>();
    @ViewChildren('otpInput') otpInputs!: QueryList<ElementRef>;

    private authService = inject(BuyerAuthService);
    private categoryService = inject(CategoryService);
    private firebaseService = inject(FirebaseService);
    private http = inject(HttpClient);

    currentStep = signal<'form' | 'success'>('form');
    
    contactForm: FormGroup;
    
    // Auth state
    isLoggedIn = this.authService.isAuthenticated;
    currentBuyer = this.authService.buyer;
    
    // OTP state
    showOtpFields = signal(false);
    otpSent = signal(false);
    otpVerified = signal(false);
    otpValues = signal<string[]>(['', '', '', '', '', '']);
    otpError = signal('');
    isVerifyingOtp = signal(false);
    isSendingOtp = signal(false);

    // Subcategory search
    subcategorySearchTerm = signal('');
    showSubcategoryDropdown = signal(false);
    filteredSubcategories = signal<Subcategory[]>([]);
    allSubcategories = signal<Subcategory[]>([]); // Store all subcategories
    selectedSubcategory = signal<Subcategory | null>(null);
    isLoadingSubcategories = signal(false);

    constructor(private fb: FormBuilder) {
        this.contactForm = this.fb.group({
            name: ['', [Validators.required, Validators.minLength(2)]],
            email: ['', [Validators.required, Validators.email]],
            phone: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
            subcategory: ['', [Validators.required]]
        });
    }

    ngOnInit() {
        // Auto-fill form if user is logged in
        if (this.isLoggedIn() && this.currentBuyer()) {
            const buyer = this.currentBuyer()!;
            this.contactForm.patchValue({
                name: buyer.name || '',
                email: buyer.email || '',
                phone: buyer.mobile || ''
            });
            
            // Disable fields for logged-in users
            this.contactForm.get('name')?.disable();
            this.contactForm.get('email')?.disable();
            this.contactForm.get('phone')?.disable();
            
            // Skip OTP verification for logged-in users
            this.otpVerified.set(true);
        } else {
            // Setup Firebase reCAPTCHA for non-logged-in users
            setTimeout(() => {
                if (this.firebaseService.isInitialized()) {
                    this.firebaseService.setupRecaptcha('recaptcha-container-modal')
                        .then(() => {
                            console.log('✅ Firebase reCAPTCHA setup complete for modal');
                        })
                        .catch((error) => {
                            console.error('❌ Firebase reCAPTCHA setup failed:', error);
                        });
                }
            }, 1500);
        }

        // Load subcategories
        this.loadSubcategories();
    }

    ngOnDestroy(): void {
        // Clean up Firebase resources if not logged in
        if (!this.isLoggedIn()) {
            this.firebaseService.clearRecaptcha();
            this.firebaseService.resetConfirmation();
        }
    }

    /**
     * Load subcategories - fetch from API if not available in category object
     */
    private loadSubcategories() {
        if (this.category?.subcategories && this.category.subcategories.length > 0) {
            // Use subcategories from category object
            this.allSubcategories.set(this.category.subcategories);
            this.filteredSubcategories.set(this.category.subcategories);
        } else if (this.category?.id) {
            // Fetch subcategories from API
            this.isLoadingSubcategories.set(true);
            this.categoryService.getSubcategories(this.category.id).subscribe({
                next: (subcategories) => {
                    this.allSubcategories.set(subcategories);
                    this.filteredSubcategories.set(subcategories);
                    this.isLoadingSubcategories.set(false);
                },
                error: (error) => {
                    console.error('Error loading subcategories:', error);
                    this.isLoadingSubcategories.set(false);
                }
            });
        }
    }

    onSubcategorySearch(event: Event) {
        const searchTerm = (event.target as HTMLInputElement).value.toLowerCase();
        this.subcategorySearchTerm.set(searchTerm);
        
        // Filter from all subcategories
        const allSubs = this.allSubcategories();
        
        if (allSubs.length > 0) {
            const filtered = allSubs.filter(sub =>
                sub.name.toLowerCase().includes(searchTerm)
            );
            this.filteredSubcategories.set(filtered);
        }
        
        this.showSubcategoryDropdown.set(true);
    }

    onSelectSubcategory(subcategory: Subcategory) {
        this.selectedSubcategory.set(subcategory);
        this.subcategorySearchTerm.set(subcategory.name);
        this.contactForm.patchValue({ subcategory: subcategory.id });
        this.showSubcategoryDropdown.set(false);
    }

    onSubcategoryFocus() {
        // Show all subcategories when focused
        const allSubs = this.allSubcategories();
        if (allSubs.length > 0) {
            this.filteredSubcategories.set(allSubs);
        }
        this.showSubcategoryDropdown.set(true);
    }

    onSubcategoryBlur() {
        // Delay to allow click on dropdown item
        setTimeout(() => {
            this.showSubcategoryDropdown.set(false);
        }, 200);
    }

    onPhoneChange() {
        // Skip OTP verification if user is logged in
        if (this.isLoggedIn()) {
            return;
        }

        const phoneControl = this.contactForm.get('phone');
        if (phoneControl?.valid && phoneControl.value.length === 10) {
            // Show OTP fields when phone number is valid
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
        const phoneControl = this.contactForm.get('phone');
        if (phoneControl?.valid) {
            this.isSendingOtp.set(true);
            this.otpError.set('');

            const mobile = phoneControl.value;
            const phoneNumber = mobile.startsWith('+') ? mobile : `+91${mobile}`;

            console.log('📱 Sending OTP via Firebase to:', phoneNumber);

            // Send OTP via Firebase
            this.firebaseService.sendOTP(phoneNumber).then(result => {
                this.isSendingOtp.set(false);
                
                if (result.success) {
                    console.log('✅ Firebase OTP sent successfully');
                    this.otpSent.set(true);
                    this.otpError.set('');
                    
                    // Focus first OTP input
                    setTimeout(() => {
                        const firstInput = this.otpInputs.first;
                        if (firstInput) {
                            firstInput.nativeElement.focus();
                        }
                    }, 100);
                } else {
                    console.error('❌ Firebase OTP send failed:', result.message);
                    this.otpError.set(result.message);
                    
                    // Try to reinitialize reCAPTCHA on error
                    if (result.message.includes('reCAPTCHA') || result.message.includes('setup')) {
                        this.firebaseService.setupRecaptcha('recaptcha-container-modal')
                            .then(() => {
                                this.otpError.set('Please try sending OTP again.');
                            })
                            .catch((error) => {
                                console.error('❌ reCAPTCHA reinit failed:', error);
                            });
                    }
                }
            }).catch(error => {
                this.isSendingOtp.set(false);
                console.error('❌ Firebase OTP error:', error);
                this.otpError.set('Failed to send OTP. Please try again.');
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
        
        if (otpString.length === 6) {
            this.isVerifyingOtp.set(true);
            this.otpError.set('');

            console.log('🔐 Verifying OTP with Firebase...');

            // Verify OTP with Firebase
            this.firebaseService.verifyOTP(otpString).then(result => {
                if (result.success && result.uid) {
                    console.log('✅ Firebase OTP verified successfully');
                    console.log('🔑 Firebase UID:', result.uid);
                    
                    this.isVerifyingOtp.set(false);
                    this.otpVerified.set(true);
                    this.otpError.set('');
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

    onSubmitForm() {
        // Get form values including disabled fields for logged-in users
        const formValue = this.isLoggedIn() 
            ? { ...this.contactForm.getRawValue() } // getRawValue() includes disabled fields
            : this.contactForm.value;

        if (this.contactForm.valid && this.otpVerified()) {
            // Prepare quote request data
            const quoteRequestData = {
                category_id: this.category?.id,
                subcategory_id: formValue.subcategory,
                buyer_id: this.isLoggedIn() ? this.currentBuyer()?.id : null,
                name: formValue.name,
                email: formValue.email,
                phone: formValue.phone
            };

            // Submit to API
            this.http.post(`${environment.apiUrl}/public/quote-requests`, quoteRequestData).subscribe({
                next: (response) => {
                    console.log('Quote request submitted:', response);
                    this.currentStep.set('success');
                },
                error: (error) => {
                    console.error('Error submitting quote request:', error);
                    alert('Failed to submit quote request. Please try again.');
                }
            });
        }
    }

    isFormValid(): boolean {
        // For logged-in users, only check subcategory selection
        if (this.isLoggedIn()) {
            return this.contactForm.get('subcategory')?.valid || false;
        }
        // For non-logged-in users, check all fields and OTP
        return this.contactForm.valid && this.otpVerified();
    }

    onClose() {
        this.close.emit();
    }
}
