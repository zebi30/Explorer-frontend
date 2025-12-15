import { TestBed } from '@angular/core/testing';

import { ProblemMessagingService } from './problem-messaging.service';

describe('ProblemMessagingService', () => {
  let service: ProblemMessagingService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ProblemMessagingService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
