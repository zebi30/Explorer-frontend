import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MeetupInfoComponent } from './meetup-info.component';

describe('MeetupInfoComponent', () => {
  let component: MeetupInfoComponent;
  let fixture: ComponentFixture<MeetupInfoComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [MeetupInfoComponent]
    });
    fixture = TestBed.createComponent(MeetupInfoComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
