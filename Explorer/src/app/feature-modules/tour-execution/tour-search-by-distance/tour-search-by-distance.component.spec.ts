import { Component, EventEmitter, Input, Output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { of } from 'rxjs';
import { MaterialModule } from 'src/app/infrastructure/material/material.module';
import { TourSearchByDistanceRequest, TourSummary } from '../model/tour-search.model';
import { TourExecutionService } from '../tour-execution.service';
import { TourSearchByDistanceComponent } from './tour-search-by-distance.component';

@Component({
  selector: 'app-map',
  template: '',
})
class MapStubComponent {
  @Input() center: any;
  @Input() zoom: any;
  @Input() singleMarkerMode: any;
  @Output() mapClick = new EventEmitter<{ lat: number; lng: number }>();
  @Output() addressFound = new EventEmitter<string>();
}

describe('TourSearchByDistanceComponent', () => {
  let component: TourSearchByDistanceComponent;
  let fixture: ComponentFixture<TourSearchByDistanceComponent>;
  let service: jasmine.SpyObj<TourExecutionService>;

  beforeEach(async () => {
    service = jasmine.createSpyObj('TourExecutionService', ['searchToursByDistance']);

    await TestBed.configureTestingModule({
      declarations: [TourSearchByDistanceComponent, MapStubComponent],
      imports: [ReactiveFormsModule, MaterialModule],
      providers: [{ provide: TourExecutionService, useValue: service }],
    }).compileComponents();

    fixture = TestBed.createComponent(TourSearchByDistanceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should call search service with form payload', () => {
    const request: TourSearchByDistanceRequest = { latitude: 45.0, longitude: 19.8, distance: 12 };
    service.searchToursByDistance.and.returnValue(of([]));

    component.searchForm.setValue(request);
    component.onSearch();

    expect(service.searchToursByDistance).toHaveBeenCalledWith(request);
  });

  it('should render tour cards when results are returned', () => {
    const mockTours: TourSummary[] = [
      { id: 1, name: 'Danube Walk', description: 'Along the river', difficulty: 0, tags: ['river'] },
      { id: 2, name: 'City Highlights', description: 'Old town sights', difficulty: 1, tags: ['city'] },
    ];
    service.searchToursByDistance.and.returnValue(of(mockTours));

    component.searchForm.setValue({ latitude: 45, longitude: 19, distance: 5 });
    component.onSearch();
    fixture.detectChanges();

    const cards = fixture.debugElement.queryAll(By.css('.tour-card'));
    expect(cards.length).toBe(mockTours.length);
    expect(cards[0].nativeElement.textContent).toContain('Danube Walk');
  });

  it('should show empty state when no tours are found', () => {
    service.searchToursByDistance.and.returnValue(of([]));
    component.searchForm.setValue({ latitude: 45, longitude: 19, distance: 5 });

    component.onSearch();
    fixture.detectChanges();

    const empty = fixture.debugElement.query(By.css('.empty'));
    expect(empty).toBeTruthy();
    expect(service.searchToursByDistance).toHaveBeenCalled();
  });

  it('should block search when location is missing', () => {
    service.searchToursByDistance.and.returnValue(of([]));
    component.searchForm.patchValue({ distance: 5 });

    component.onSearch();
    fixture.detectChanges();

    expect(service.searchToursByDistance).not.toHaveBeenCalled();
    const warning = fixture.debugElement.query(By.css('.feedback.warning'));
    expect(warning?.nativeElement.textContent).toContain('Please select a point on the map');
  });

  it('should show distance validation errors for invalid distance', () => {
    service.searchToursByDistance.and.returnValue(of([]));
    component.searchForm.patchValue({ latitude: 45, longitude: 19, distance: 0 });

    component.onSearch();
    fixture.detectChanges();

    expect(service.searchToursByDistance).not.toHaveBeenCalled();
    const error = fixture.debugElement.query(By.css('.form-group .error'));
    expect(error?.nativeElement.textContent).toContain('Distance');
  });
});
