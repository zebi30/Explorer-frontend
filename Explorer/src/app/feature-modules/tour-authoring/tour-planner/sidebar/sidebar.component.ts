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
  currentPage = 1;
  totalPages = 1;
  readonly pageSize = 5;
  private draggable?: Draggable;
  private subscription?: Subscription;

  constructor(private purchasedToursService: PurchasedToursService) {}

  ngOnInit(): void {
    this.loadPage(1);
  }

  loadPage(page: number): void {
    if (page < 1 || (this.totalPages > 0 && page > this.totalPages)) return;
    this.isLoading = true;
    this.subscription?.unsubscribe();
    this.subscription = this.purchasedToursService.getPurchasedTours(page, this.pageSize).subscribe({
      next: (tours) => {
        this.tours = tours.results;
        this.currentPage = page;
        this.totalPages = Math.max(1, Math.ceil(tours.totalCount / this.pageSize));
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      }
    });
  }

  goToPrevious(): void {
    if (this.currentPage <= 1) return;
    this.loadPage(this.currentPage - 1);
  }

  goToNext(): void {
    if (this.currentPage >= this.totalPages) return;
    this.loadPage(this.currentPage + 1);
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
