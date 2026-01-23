import { AfterViewInit, Component, ElementRef, Input, OnChanges, OnDestroy, ViewChild, SimpleChanges } from '@angular/core';
import { Draggable } from '@fullcalendar/interaction';
import { PlannerTour } from 'src/app/feature-modules/tour-authoring/model/tour-planner.model';

@Component({
  selector: 'xp-tour-planner-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent implements AfterViewInit, OnDestroy, OnChanges {
  @ViewChild('sidebarList') sidebarList?: ElementRef<HTMLDivElement>;

  @Input() tours: PlannerTour[] = [];
  
  pageSize = 5;
  currentPage = 1;

  private draggable?: Draggable;

  constructor() {}

  ngAfterViewInit(): void {
    if (!this.sidebarList) return;
    
    this.draggable = new Draggable(this.sidebarList.nativeElement, {
      itemSelector: '.planner-sidebar-item',
      eventData: (eventEl: HTMLElement) => {
        const tourId = Number(eventEl.getAttribute('data-tour-id'));
        const tourName = eventEl.getAttribute('data-tour-name') ?? 'Tour';
        const price = eventEl.getAttribute('data-tour-price');
        
        return {
          title: tourName,
          extendedProps: {
            tourId: tourId,
            price: price
          }
        };
      }
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['tours']) {
      this.currentPage = 1;
    }
  }

  ngOnDestroy(): void {
    this.draggable?.destroy();
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.tours.length / this.pageSize));
  }

  get pagedTours(): PlannerTour[] {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    return this.tours.slice(startIndex, startIndex + this.pageSize);
  }

  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage -= 1;
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage += 1;
    }
  }
}
