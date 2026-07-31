import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AdminReportDetailPage } from './admin-report-detail.page';

describe('AdminReportDetailPage', () => {
  let component: AdminReportDetailPage;
  let fixture: ComponentFixture<AdminReportDetailPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(AdminReportDetailPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
