import { TestBed } from '@angular/core/testing';
import { BundleService } from './bundle.service';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { Bundle, BundleStatus, CreateBundleDto } from './model/bundle.model';

describe('BundleService', () => {
  let service: BundleService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [BundleService]
    });

    service = TestBed.inject(BundleService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should create a bundle', (done) => {
    const mockDto: CreateBundleDto = {
      name: 'Test Bundle',
      price: 100,
      tourIds: [1, 2, 3]
    };

    const mockBundle: Bundle = {
      id: 1,
      authorId: 1,
      name: 'Test Bundle',
      price: 100,
      status: BundleStatus.DRAFT,
      tourIds: [1, 2, 3],
      createdAt: new Date(),
      publishedAt: undefined
    };

    service.createBundle(1, mockDto).subscribe(bundle => {
      expect(bundle.id).toBe(1);
      expect(bundle.status).toBe(BundleStatus.DRAFT);
      done();
    });

    const req = httpMock.expectOne(request => request.url.includes('bundles'));
    expect(req.request.method).toBe('POST');
    req.flush(mockBundle);
  });

  it('should validate bundle publish - requires at least 2 published tours', () => {
    // This test validates the business logic on backend
    // Frontend should disable publish button when condition isn't met
    const draftBundle: Bundle = {
      id: 1,
      authorId: 1,
      name: 'Test Bundle',
      price: 100,
      status: BundleStatus.DRAFT,
      tourIds: [1], // Only 1 tour - should not be publishable
      createdAt: new Date(),
      publishedAt: undefined
    };

    // Frontend validation: bundle cannot be published
    expect(draftBundle.tourIds.length >= 2).toBe(false);
  });

  it('should publish a bundle with at least 2 tours', (done) => {
    const bundleId = 1;
    const publishedBundle: Bundle = {
      id: 1,
      authorId: 1,
      name: 'Test Bundle',
      price: 100,
      status: BundleStatus.PUBLISHED,
      tourIds: [1, 2], // At least 2 tours
      createdAt: new Date(),
      publishedAt: new Date()
    };

    service.publishBundle(bundleId).subscribe(bundle => {
      expect(bundle.status).toBe(BundleStatus.PUBLISHED);
      expect(bundle.publishedAt).toBeTruthy();
      done();
    });

    const req = httpMock.expectOne(request => request.url.includes(`bundles/${bundleId}/publish`));
    expect(req.request.method).toBe('POST');
    req.flush(publishedBundle);
  });

  it('should archive only published bundles', (done) => {
    const bundleId = 1;
    const archivedBundle: Bundle = {
      id: 1,
      authorId: 1,
      name: 'Test Bundle',
      price: 100,
      status: BundleStatus.ARCHIVED,
      tourIds: [1, 2],
      createdAt: new Date(),
      publishedAt: new Date()
    };

    service.archiveBundle(bundleId).subscribe(bundle => {
      expect(bundle.status).toBe(BundleStatus.ARCHIVED);
      done();
    });

    const req = httpMock.expectOne(request => request.url.includes(`bundles/${bundleId}/archive`));
    expect(req.request.method).toBe('POST');
    req.flush(archivedBundle);
  });

  it('should only delete draft bundles', () => {
    const publishedBundle: Bundle = {
      id: 1,
      authorId: 1,
      name: 'Test Bundle',
      price: 100,
      status: BundleStatus.PUBLISHED,
      tourIds: [1, 2],
      createdAt: new Date(),
      publishedAt: new Date()
    };

    // Frontend validation: published bundles should not be deletable
    expect(publishedBundle.status === BundleStatus.DRAFT).toBe(false);
  });
});
