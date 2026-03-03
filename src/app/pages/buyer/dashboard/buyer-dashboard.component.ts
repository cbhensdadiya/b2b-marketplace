import { Component, computed, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BuyerAuthService } from '../../../features/auth/buyer/services/buyer-auth.service';
import { BuyerApiService, QuoteRequest, QuoteStatistics, QuoteDetails } from '../services/buyer-api.service';

@Component({
    selector: 'app-buyer-dashboard',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './buyer-dashboard.component.html',
    styleUrl: './buyer-dashboard.component.css'
})
export class BuyerDashboardComponent implements OnInit {
    buyer = computed(() => this.authService.buyer());
    
    quotes = signal<QuoteRequest[]>([]);
    statistics = signal<QuoteStatistics>({
        total: 0,
        pending: 0,
        in_process: 0,
        completed: 0,
        rejected: 0
    });
    isLoading = signal(false);
    showQuotesList = signal(false);
    selectedQuote = signal<QuoteDetails | null>(null);
    showQuoteDetails = signal(false);

    constructor(
        private authService: BuyerAuthService,
        private buyerApiService: BuyerApiService
    ) {}

    ngOnInit() {
        this.loadQuotes();
    }

    loadQuotes() {
        console.log('🔄 Loading buyer quotes...');
        this.isLoading.set(true);
        this.buyerApiService.getMyQuotes().subscribe({
            next: (response) => {
                console.log('✅ Quotes loaded successfully:', response);
                console.log('📊 Statistics:', response.statistics);
                console.log('📝 Quotes count:', response.quotes.length);
                console.log('📋 Quotes data:', response.quotes);
                this.quotes.set(response.quotes);
                this.statistics.set(response.statistics);
                this.isLoading.set(false);
            },
            error: (error) => {
                console.error('❌ Error loading quotes:', error);
                console.error('Error status:', error.status);
                console.error('Error message:', error.message);
                console.error('Error details:', error.error);
                this.isLoading.set(false);
            }
        });
    }

    viewQuotes() {
        this.showQuotesList.set(true);
    }

    closeQuotesList() {
        this.showQuotesList.set(false);
    }

    viewQuoteDetails(quote: QuoteRequest) {
        this.isLoading.set(true);
        this.buyerApiService.getQuoteDetails(quote.id).subscribe({
            next: (details) => {
                this.selectedQuote.set(details);
                this.showQuoteDetails.set(true);
                this.isLoading.set(false);
            },
            error: (error) => {
                console.error('Error loading quote details:', error);
                this.isLoading.set(false);
            }
        });
    }

    closeQuoteDetails() {
        this.showQuoteDetails.set(false);
        this.selectedQuote.set(null);
    }

    formatDate(dateString: string): string {
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    getStatusBadgeClass(status: string): string {
        const statusMap: { [key: string]: string } = {
            'pending': 'badge-pending',
            'in-process': 'badge-in-process',
            'complete': 'badge-complete',
            'reject': 'badge-reject'
        };
        return statusMap[status] || 'badge-pending';
    }
}
