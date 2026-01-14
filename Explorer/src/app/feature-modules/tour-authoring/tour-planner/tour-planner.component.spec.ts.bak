import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TourPlannerComponent } from './tour-planner.component';
import { TourPlannerService } from '../tour-planner.service';
import { of } from 'rxjs';

describe('TourPlannerComponent', () => {
  let component: TourPlannerComponent;
  let fixture: ComponentFixture<TourPlannerComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [TourPlannerComponent],
      providers: [
        {
          provide: TourPlannerService,
          useValue: { getAllForUser: () => of([]) }
        }
      ]
    });

    fixture = TestBed.createComponent(TourPlannerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
