import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-services-section',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './services-section.component.html',
    styleUrl: './services-section.component.css'
})
export class ServicesSectionComponent {
    services = [
        {
            icon: 'bi-credit-card',
            title: 'Buy Now Pay Later',
            description: 'Flexible payment terms designed for B2B procurement needs.'
        },
        {
            icon: 'bi-cash-coin',
            title: 'Raw Material Financing',
            description: 'Get financing specifically for your raw material purchases.'
        },
        {
            icon: 'bi-briefcase',
            title: 'Working Capital',
            description: 'Boost your cash flow with our working capital solutions.'
        },
        {
            icon: 'bi-graph-up',
            title: 'Pre-Order Funding',
            description: 'Secure funds before you even place the order to suppliers.'
        },
        {
            icon: 'bi-percent',
            title: 'Competitive Rates',
            description: 'Competitive interest rates for all your trade finance needs.'
        },
        {
            icon: 'bi-globe-asia-australia',
            title: 'Trade Credit',
            description: 'Establish strong credit lines for international trade.'
        }
    ];
}
