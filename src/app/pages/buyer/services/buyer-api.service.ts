import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface QuoteRequest {
  id: string;
  category_id: string;
  subcategory_id: string | null;
  name: string;
  email: string;
  phone: string;
  status: 'pending' | 'in-process' | 'complete' | 'reject';
  created_at: string;
  updated_at: string;
  category_name: string;
  followup_count: number;
  latest_followup: {
    text: string;
    created_at: string;
  } | null;
}

export interface QuoteStatistics {
  total: number;
  pending: number;
  in_process: number;
  completed: number;
  rejected: number;
}

export interface QuotesResponse {
  quotes: QuoteRequest[];
  statistics: QuoteStatistics;
}

export interface QuoteFollowup {
  id: string;
  followup_text: string;
  status: string;
  created_at: string;
  admin_name: string;
}

export interface QuoteDetails extends QuoteRequest {
  followups: QuoteFollowup[];
}

@Injectable({
  providedIn: 'root'
})
export class BuyerApiService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/buyer`;

  constructor() {
    console.log('🔧 BuyerApiService initialized');
    console.log('🌐 API URL:', this.apiUrl);
  }

  getMyQuotes(): Observable<QuotesResponse> {
    const url = `${this.apiUrl}/my-quotes`;
    console.log('📡 Fetching quotes from:', url);
    return this.http.get<QuotesResponse>(url);
  }

  getQuoteDetails(quoteId: string): Observable<QuoteDetails> {
    const url = `${this.apiUrl}/my-quotes/${quoteId}`;
    console.log('📡 Fetching quote details from:', url);
    return this.http.get<QuoteDetails>(url);
  }
}
