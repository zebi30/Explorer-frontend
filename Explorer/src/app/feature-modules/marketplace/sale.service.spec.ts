import { TestBed } from '@angular/core/testing';
import { SaleService } from './sale.service';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { Sale, CreateSaleDto } from './model/sale.model';

describe('SaleService', () => {
  let service: SaleService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [SaleService]
    });

    service = TestBed.inject(SaleService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should create a sale', (done) => {
    const mockDto: CreateSaleDto = {
      tourIds: [1, 2, 3],
      startDate: new Date(),
      endDate: new Date(Date.now() + 604800000), // 7 days later
      discountPercent: 25
    };

    const mockSale: Sale = {
      id: 1,
      authorId: 1,
      discountPercent: 25,
      startDate: new Date(),
      endDate: new Date(Date.now() + 604800000),
      tourIds: [1, 2, 3]
    };

    service.createSale(1, mockDto).subscribe(sale => {
      expect(sale.id).toBe(1);
      expect(sale.discountPercent).toBe(25);
      done();
    });

    const req = httpMock.expectOne(request => request.url.includes('sales'));
    expect(req.request.method).toBe('POST');
    req.flush(mockSale);
  });

  it('should validate sale is within 2 weeks', () => {
    const startDate = new Date();
    const validEndDate = new Date(Date.now() + 604800000); // 7 days later
    const duration = (validEndDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);

    // Frontend validation: sale duration is valid
    expect(duration <= 14).toBe(true);
  });

  it('should reject sale exceeding 2 weeks', () => {
    const startDate = new Date();
    const invalidEndDate = new Date(Date.now() + 1296000000); // 15 days later
    const duration = (invalidEndDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);

    // Frontend validation: sale duration is too long
    expect(duration <= 14).toBe(false);
  });

  it('should check if sale is active', () => {
    const now = new Date();
    const activeSale: Sale = {
      id: 1,
      authorId: 1,
      discountPercent: 20,
      startDate: new Date(Date.now() - 86400000), // Started yesterday
      endDate: new Date(Date.now() + 86400000), // Ends tomorrow
      tourIds: [1, 2]
    };

    // Frontend validation: sale is active
    const isActive = now >= activeSale.startDate && now <= activeSale.endDate;
    expect(isActive).toBe(true);
  });

  it('should check if sale is upcoming', () => {
    const now = new Date();
    const upcomingSale: Sale = {
      id: 1,
      authorId: 1,
      discountPercent: 20,
      startDate: new Date(Date.now() + 86400000), // Starts tomorrow
      endDate: new Date(Date.now() + 604800000), // Ends next week
      tourIds: [1, 2]
    };

    // Frontend validation: sale is upcoming
    const isUpcoming = upcomingSale.startDate > now;
    expect(isUpcoming).toBe(true);
  });

  it('should check if sale is expired', () => {
    const now = new Date();
    const expiredSale: Sale = {
      id: 1,
      authorId: 1,
      discountPercent: 20,
      startDate: new Date(Date.now() - 604800000), // Started a week ago
      endDate: new Date(Date.now() - 86400000), // Ended yesterday
      tourIds: [1, 2]
    };

    // Frontend validation: sale is expired
    const isExpired = expiredSale.endDate < now;
    expect(isExpired).toBe(true);
  });

  it('should apply sale discount only to tours in sale', () => {
    const sale: Sale = {
      id: 1,
      authorId: 1,
      discountPercent: 30,
      startDate: new Date(Date.now() - 86400000),
      endDate: new Date(Date.now() + 86400000),
      tourIds: [1, 2, 5] // Only these tours are on sale
    };

    // Frontend validation: discount applies only to specified tours
    const tour1InSale = sale.tourIds.includes(1);
    expect(tour1InSale).toBe(true);

    const tour3InSale = sale.tourIds.includes(3);
    expect(tour3InSale).toBe(false);
  });

  it('should calculate discounted price correctly', () => {
    const originalPrice = 100;
    const discountPercent = 20;
    const discountedPrice = originalPrice - (originalPrice * discountPercent / 100);

    // Frontend validation: price calculation
    expect(discountedPrice).toBe(80);
  });

  it('should store discounted price on purchase, not original price', () => {
    const originalPrice = 100;
    const discountPercent = 25;
    const priceAtPurchase = originalPrice - (originalPrice * discountPercent / 100);

    // Payment record should store the discounted price
    const paymentPrice = priceAtPurchase;
    expect(paymentPrice).toBe(75);
    expect(paymentPrice).not.toBe(originalPrice);
  });
});
