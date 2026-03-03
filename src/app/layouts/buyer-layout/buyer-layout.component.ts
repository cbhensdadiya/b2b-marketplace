import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { TopHeaderComponent } from '../shared/header/top-header/top-header.component';
import { MainHeaderComponent } from '../shared/header/main-header/main-header.component';
import { FooterComponent } from '../shared/footer/footer.component';

@Component({
    selector: 'app-buyer-layout',
    standalone: true,
    imports: [
        CommonModule,
        RouterOutlet,
        TopHeaderComponent,
        MainHeaderComponent,
        FooterComponent
    ],
    template: `
        <div class="buyer-layout">
            <app-top-header />
            <app-main-header />
            <main class="buyer-content">
                <router-outlet />
            </main>
            <app-footer />
        </div>
    `,
    styles: [`
        .buyer-layout {
            display: flex;
            flex-direction: column;
            min-height: 100vh;
        }

        .buyer-content {
            flex: 1;
            padding-top: 20px;
        }
    `]
})
export class BuyerLayoutComponent {}
