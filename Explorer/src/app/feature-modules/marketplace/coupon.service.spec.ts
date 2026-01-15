import { TestBed } from '@angular/core/testing';
import { CouponService } from './coupon.service';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { Coupon, CreateCouponDto } from './model/coupon.model';

describe('CouponService', () => {
  let service: CouponService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [CouponService]
    });

    service = TestBed.inject(CouponService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should create a coupon', (done) => {
    const mockDto: CreateCouponDto = {
      discountPercent: 20,
      tourId: 1,
      validUntil: new Date()
    };

    const mockCoupon: Coupon = {
      id: 1,
      code: 'ABC12345',
      discountPercent: 20,
      validUntil: new Date(),
      tourId: 1,
      authorId: 1,
      createdAt: new Date()
    };

    service.createCoupon(1, mockDto).subscribe(coupon => {
      expect(coupon.id).toBe(1);
      expect(coupon.discountPercent).toBe(20);
      done();
    });

    const req = httpMock.expectOne(request => request.url.includes('coupons'));
    expect(req.request.method).toBe('POST');
    req.flush(mockCoupon);
  });

  it('should validate expired coupon', () => {
    const expiredCoupon: Coupon = {
      id: 1,
      code: 'EXPIRED01',
      discountPercent: 30,
      validUntil: new Date(Date.now() - 86400000), // 1 day ago
      tourId: undefined,
      authorId: 1,
      createdAt: new Date()
    };

    // Frontend validation: coupon is expired
    const isExpired = expiredCoupon.validUntil && expiredCoupon.validUntil < new Date();
    expect(isExpired).toBe(true);
  });

  it('should validate non-expired coupon', () => {
    const validCoupon: Coupon = {
      id: 1,
      code: 'VALID001',
      discountPercent: 15,
      validUntil: new Date(Date.now() + 86400000), // 1 day in future
      tourId: 2,
      authorId: 1,
      createdAt: new Date()
    };

    // Frontend validation: coupon is valid
    const isExpired = validCoupon.validUntil && validCoupon.validUntil < new Date();
    expect(isExpired).toBe(false);
  });

  it('should handle coupon without expiry date', () => {
    const permanentCoupon: Coupon = {
      id: 1,
      code: 'PERM0001',
      discountPercent: 10,
      validUntil: undefined, // No expiry
      tourId: undefined,
      authorId: 1,
      createdAt: new Date()
    };

    // Frontend validation: coupon without expiry is always valid
    const isExpired = permanentCoupon.validUntil && permanentCoupon.validUntil < new Date();
    expect(isExpired).toBe(false);
  });

  it('should validate coupon application to specific tour', () => {
    const tourSpecificCoupon: Coupon = {
      id: 1,
      code: 'TOUR0001',
      discountPercent: 20,
      validUntil: new Date(Date.now() + 86400000),
      tourId: 5, // Specific tour
      authorId: 1,
      createdAt: new Date()
    };

    // Frontend validation: coupon applies only to tour 5
    const appliesToTour5 = !tourSpecificCoupon.tourId || tourSpecificCoupon.tourId === 5;
    expect(appliesToTour5).toBe(true);

    const appliesToTour10 = !tourSpecificCoupon.tourId || tourSpecificCoupon.tourId === 10;
    expect(appliesToTour10).toBe(false);
  });

  it('should validate coupon for all tours', () => {
    const allToursCoupon: Coupon = {
      id: 1,
      code: 'ALL00001',
      discountPercent: 15,
      validUntil: undefined,
      tourId: undefined, // Applies to all tours
      authorId: 1,
      createdAt: new Date()
    };

    // Frontend validation: coupon applies to all tours
    const appliesToAnyTour = !allToursCoupon.tourId;
    expect(appliesToAnyTour).toBe(true);
  });
});
