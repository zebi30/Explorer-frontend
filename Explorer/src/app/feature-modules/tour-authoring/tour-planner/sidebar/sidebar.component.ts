import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Draggable } from '@fullcalendar/interaction';
import { PurchasedToursService } from '../../purchased-tours.service';
import { PurchasedTour } from '../../model/purchased-tour.model';
import { Subscription } from 'rxjs';

@Component({
  selector: 'xp-tour-planner-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('sidebarList', { static: true }) sidebarList?: ElementRef<HTMLDivElement>;
  tours: PurchasedTour[] = [];
  isLoading = true;
  private draggable?: Draggable;
  private subscription?: Subscription;

  constructor(private purchasedToursService: PurchasedToursService) {}

  ngOnInit(): void {
    this.subscription = this.purchasedToursService.getPurchasedTours().subscribe({
      next: (tours) => {
        const seen = new Set<number>();
        this.tours = tours.filter((tour) => {
          if (seen.has(tour.tourId)) return false;
          seen.add(tour.tourId);
          return true;
        });
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  ngAfterViewInit(): void {
    if (!this.sidebarList) return;
    this.draggable = new Draggable(this.sidebarList.nativeElement, {
      itemSelector: '.planner-sidebar-item',
      eventData: (eventEl) => {
        const tourId = Number(eventEl.getAttribute('data-tour-id'));
        const tourName = eventEl.getAttribute('data-tour-name') ?? 'Tour';
        return {
          title: tourName,
          allDay: true,
          extendedProps: {
            tourId
          }
        };
      }
    });
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
    this.draggable?.destroy();
  }
}
