import { TestBed } from '@angular/core/testing';

import { AuthorProblemService } from './author-problem.service';

describe('AuthorProblemService', () => {
  let service: AuthorProblemService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AuthorProblemService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
