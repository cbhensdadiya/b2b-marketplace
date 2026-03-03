import { ComponentFixture, TestBed } from '@angular/core/testing';

import { QuoteRequests } from './quote-requests';

describe('QuoteRequests', () => {
  let component: QuoteRequests;
  let fixture: ComponentFixture<QuoteRequests>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [QuoteRequests]
    })
    .compileComponents();

    fixture = TestBed.createComponent(QuoteRequests);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
