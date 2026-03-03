import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminApiService } from '../../services/admin-api.service';

@Component({
    selector: 'app-quote-requests',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './quote-requests.component.html',
    styleUrl: './quote-requests.component.css'
})
export class QuoteRequestsComponent implements OnInit {
    quoteRequests = signal<any[]>([]);
    isLoading = signal(false);
    selectedRequest = signal<any | null>(null);
    showFollowupModal = signal(false);
    followupText = signal('');
    followupStatus = signal('in-process');
    isSubmittingFollowup = signal(false);

    constructor(private apiService: AdminApiService) {}

    ngOnInit() {
        this.loadQuoteRequests();
    }

    loadQuoteRequests() {
        this.isLoading.set(true);
        console.log('🔄 Loading quote requests...');
        this.apiService.getQuoteRequests().subscribe({
            next: (requests) => {
                console.log('✅ Quote requests loaded:', requests);
                console.log('📊 Total requests:', requests.length);
                this.quoteRequests.set(requests);
                this.isLoading.set(false);
            },
            error: (error) => {
                console.error('❌ Error loading quote requests:', error);
                console.error('Error details:', error.error);
                console.error('Status:', error.status);
                this.isLoading.set(false);
                alert(`Failed to load quote requests: ${error.message || 'Unknown error'}`);
            }
        });
    }

    openFollowupModal(request: any) {
        this.selectedRequest.set(request);
        this.loadRequestDetails(request.id);
        this.showFollowupModal.set(true);
        this.followupText.set('');
        this.followupStatus.set('in-process');
    }

    loadRequestDetails(requestId: string) {
        this.apiService.getQuoteRequestDetails(requestId).subscribe({
            next: (details) => {
                this.selectedRequest.set(details);
            },
            error: (error) => {
                console.error('Error loading request details:', error);
            }
        });
    }

    closeFollowupModal() {
        this.showFollowupModal.set(false);
        this.selectedRequest.set(null);
        this.followupText.set('');
    }

    submitFollowup() {
        const request = this.selectedRequest();
        if (!request || !this.followupText().trim()) {
            return;
        }

        this.isSubmittingFollowup.set(true);
        
        const followupData = {
            followup_text: this.followupText(),
            status: this.followupStatus()
        };

        this.apiService.createFollowup(request.id, followupData).subscribe({
            next: (response) => {
                console.log('Followup created:', response);
                this.isSubmittingFollowup.set(false);
                this.followupText.set('');
                
                // Reload request details to show new followup
                this.loadRequestDetails(request.id);
                
                // Reload the list to update status
                this.loadQuoteRequests();
            },
            error: (error) => {
                console.error('Error creating followup:', error);
                this.isSubmittingFollowup.set(false);
                alert('Failed to create followup. Please try again.');
            }
        });
    }

    getStatusBadgeClass(status: string): string {
        switch (status) {
            case 'pending':
                return 'badge-warning';
            case 'in-process':
                return 'badge-info';
            case 'complete':
                return 'badge-success';
            case 'reject':
                return 'badge-danger';
            default:
                return 'badge-secondary';
        }
    }

    formatDate(date: string): string {
        return new Date(date).toLocaleString();
    }
}
