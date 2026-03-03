import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HeroSectionComponent } from './hero-section/hero-section.component';
import { StatsSectionComponent } from './stats-section/stats-section.component';
import { ServicesSectionComponent } from './services-section/services-section.component';
import { ExploreCategoriesSectionComponent } from './explore-categories-section/explore-categories-section.component';

@Component({
    selector: 'app-home',
    standalone: true,
    imports: [
        CommonModule,
        HeroSectionComponent,
        StatsSectionComponent,
        ServicesSectionComponent,
        ExploreCategoriesSectionComponent
    ],
    templateUrl: './home.component.html',
    styleUrl: './home.component.css'
})
export class HomeComponent {}
