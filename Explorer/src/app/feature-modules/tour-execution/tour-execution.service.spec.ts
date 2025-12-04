import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from 'src/env/environment';
import { TourSearchByDistanceRequest, TourSummary } from './model/tour-search.model';
import { TourExecutionService } from './tour-execution.service';

describe('TourExecutionService', () => {
  let service: TourExecutionService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [TourExecutionService],
    });

    service = TestBed.inject(TourExecutionService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should post search-by-distance request to the correct endpoint', () => {
    const payload: TourSearchByDistanceRequest = { latitude: 45.0, longitude: 19.8, distance: 10 };
    const mockResponse: TourSummary[] = [
      { id: 1, name: 'River Walk', description: 'Along the riverbank', difficulty: 0, tags: ['family'] },
    ];

    service.searchToursByDistance(payload).subscribe((result) => {
      expect(result).toEqual(mockResponse);
    });

    const req = httpMock.expectOne(environment.apiHost + 'tours/search-by-distance');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);

    req.flush(mockResponse);
  });
});
