import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ManageRequestTypesPage } from './manage-request-types.page';

describe('ManageRequestTypesPage', () => {
  let component: ManageRequestTypesPage;
  let fixture: ComponentFixture<ManageRequestTypesPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(ManageRequestTypesPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
