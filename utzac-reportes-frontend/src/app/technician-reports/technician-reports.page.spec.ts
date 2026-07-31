import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TechnicianReportsPage } from './technician-reports.page';

describe('TechnicianReportsPage', () => {
  let component: TechnicianReportsPage;
  let fixture: ComponentFixture<TechnicianReportsPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(TechnicianReportsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
