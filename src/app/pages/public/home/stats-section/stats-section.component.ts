import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

interface Stat {
  icon: string;
  number: string;
  label: string;
}

@Component({
  selector: 'app-stats-section',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './stats-section.component.html',
  styleUrl: './stats-section.component.css'
})
export class StatsSectionComponent {
  stats: Stat[] = [
    {
      icon: 'bi-box-seam',
      number: '500K+',
      label: 'Orders Delivered'
    },
    {
      icon: 'bi-people',
      number: '2 Million+',
      label: 'SMEs Empowered'
    },
    {
      icon: 'bi-geo-alt',
      number: '26 States+',
      label: 'PAN India Reach'
    },
    {
      icon: 'bi-globe',
      number: '15+',
      label: 'Countries Served'
    }
  ];
}
