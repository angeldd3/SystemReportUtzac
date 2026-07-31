import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TechnicianReportDetailPage } from './technician-report-detail.page';

describe('TechnicianReportDetailPage', () => {
  let component: TechnicianReportDetailPage;
  let fixture: ComponentFixture<TechnicianReportDetailPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(TechnicianReportDetailPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
