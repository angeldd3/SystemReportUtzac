import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ManageBuildingsPage } from './manage-buildings.page';

describe('ManageBuildingsPage', () => {
  let component: ManageBuildingsPage;
  let fixture: ComponentFixture<ManageBuildingsPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(ManageBuildingsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
