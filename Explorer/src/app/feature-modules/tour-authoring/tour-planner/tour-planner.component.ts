import { Component, OnInit, AfterViewInit } from '@angular/core';
import { CalendarOptions, EventContentArg, EventInput } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin, { Draggable } from '@fullcalendar/interaction';
import { TourPlannerService } from '../tour-planner.service';
import { TourPlannerItem, PlannerTour } from '../model/tour-planner.model';
import { PurchasedToursService } from '../purchased-tours.service';
import { PurchasedTour } from '../model/purchased-tour.model';

@Component({
  selector: 'xp-tour-planner',
  templateUrl: './tour-planner.component.html',
  styleUrls: ['./tour-planner.component.css']
})
export class TourPlannerComponent implements OnInit, AfterViewInit {
 
  scheduledTours: TourPlannerItem[] = [];
  purchasedTours: PurchasedTour[] = [];
  availableTours: PlannerTour[] = [];

  isPopoutOpen = false;
  selectedPlannerItem: TourPlannerItem | null = null;
  private monthSpacingTimer?: number;

  calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, interactionPlugin],
    initialView: 'dayGridMonth',
    height: 'auto',
    contentHeight: 560,
    expandRows: true,
    droppable: true, 
    editable: true,  
    eventResizableFromStart: true,
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth'
    },
    events: [],
    eventContent: (arg: EventContentArg) => this.renderEventContent(arg),
    datesSet: () => this.scheduleMonthEventSpacing(),
    eventDidMount: () => this.scheduleMonthEventSpacing(),
    eventAllow: (dropInfo: any) => !this.isPastDateRange(dropInfo.start, dropInfo.end),
 
    eventReceive: (info: any) => {
      if (this.isPastDateRange(info.event.start, info.event.end)) {
        info.revert();
        return;
      }
      this.handleEventReceive(info);
    },

    eventDrop: (info: any) => {
      if (this.isPastDateRange(info.event.start, info.event.end)) {
        info.revert();
        return;
      }
      this.handleEventChange(info); 
    }, 

    eventResize: (info: any) => {
      if (this.isPastDateRange(info.event.start, info.event.end)) {
        info.revert();
        return;
      }
      this.handleEventChange(info);
    },

    eventClick: (info: any) => {
      this.handleEventClick(info);
    }
  };

  constructor(
    private tourPlannerService: TourPlannerService,
    private purchasedToursService: PurchasedToursService
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  ngAfterViewInit(): void {
    const containerEl = document.getElementById('external-events');
    if (containerEl) {
      new Draggable(containerEl, {
        itemSelector: '.fc-event',
        eventData: (eventEl: HTMLElement) => {
          return JSON.parse(eventEl.getAttribute('data-event') || '{}');
        }
      });
    }
  }

  loadData(): void {
    this.tourPlannerService.getAllForUser().subscribe((items: TourPlannerItem[]) => {
      this.scheduledTours = items;
      this.updateCalendarEvents();
      this.loadPurchasedTours();
    });
  }

  loadPurchasedTours(): void {
    this.purchasedToursService.getPurchasedTours(1, 100).subscribe((pagedResult: any) => {
      this.purchasedTours = pagedResult.results;
      this.filterAvailableTours();
      this.updateCalendarEvents();
    });
  }

  handleEventReceive(info: any): void {
    const event = info.event;
    const tourId = event.extendedProps['tourId'];
    const start = event.start;
    const end = event.end || event.start; 

    this.tourPlannerService.create(tourId, start, end).subscribe({
      next: (newItem: TourPlannerItem) => {
        event.setProp('id', newItem.id.toString());
        event.setProp('title', this.getTourName(tourId)); 
        
        this.scheduledTours.push(newItem);
        this.filterAvailableTours(); 
      },
      error: (err: any) => {
        info.revert();
        console.error('Failed to schedule tour', err);
      }
    });
  }

  handleEventChange(info: any): void {
    const event = info.event;
    const plannerId = parseInt(event.id); 
    const start = event.start;
    const end = event.end || event.start; 

    this.tourPlannerService.update(plannerId, start, end).subscribe({
        next: () => {
            const updated = {
              ...this.scheduledTours.find(t => t.id === plannerId),
              id: plannerId,
              startDate: start?.toISOString?.() ?? start,
              endDate: end?.toISOString?.() ?? end
            } as TourPlannerItem;

            this.scheduledTours = this.scheduledTours.map(t =>
              t.id === plannerId ? updated : t
            );

            if (this.selectedPlannerItem?.id === plannerId) {
              this.selectedPlannerItem = updated;
            }

            this.updateCalendarEvents();
            console.log('Termin uspešno ažuriran!');
        },
        error: (err: any) => {
            console.error('Greška pri ažuriranju:', err);
            info.revert(); 
        }
    });
  }

  handleEventClick(info: any): void {
    const event = info.event;
    const plannerId = parseInt(event.id);
    const item = this.scheduledTours.find(t => t.id === plannerId);
    if (!item) return;
    this.openPopout(item);
  }

  private updateCalendarEvents(): void {
    const events = this.scheduledTours.map(item => this.mapItemToEvent(item));
    this.calendarOptions = {
      ...this.calendarOptions,
      events
    };
    this.scheduleMonthEventSpacing();
  }

  private filterAvailableTours(): void {
    const scheduledIds = new Set(this.scheduledTours.map(t => t.tourId));
    this.availableTours = this.purchasedTours
      .filter(t => !scheduledIds.has(t.tourId))
      .map(t => ({ tourId: t.tourId, name: t.tourName, price: t.price }));
  }

  getTourName(tourId: number): string {
    const found = this.purchasedTours.find(t => t.tourId === tourId);
    return found ? found.tourName : `Tour ${tourId}`;
  }

  getEventData(tour: PlannerTour): string {
    return JSON.stringify({
      title: tour.name,
      id: null,
      extendedProps: { tourId: tour.tourId, price: tour.price }
    });
  }

  private mapItemToEvent(item: TourPlannerItem): EventInput {
    return {
      id: item.id.toString(), 
      title: this.getTourName(item.tourId), 
      start: item.startDate,
      end: item.endDate,
      allDay: true,
      extendedProps: {
        tourId: item.tourId
      }
    };
  }

  private renderEventContent(arg: EventContentArg): { html: string } {
    const tourId = arg.event.extendedProps['tourId'] ?? arg.event.title;
    const dateRange = this.formatDateRange(arg.event.start, arg.event.end);
    const title = this.getTourName(tourId); 

    return {
      html: `
        <div class="event-card">
          <div class="event-title">${title}</div>
          <div class="event-dates">${dateRange}</div>
        </div>
      `
    };
  }

  private formatDateRange(start: Date | null, end: Date | null): string {
    if (!start) return '';
    const startText = this.formatDate(start);
    const endText = end ? this.formatDate(end) : '';
    if (!endText || startText === endText) return startText;
    return `${startText} - ${endText}`;
  }

  private formatDate(date: Date): string {
    return date.toLocaleDateString();
  }

  private isPastDateRange(start: Date | null, end: Date | null): boolean {
    if (!start) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return start <= today;
  }

  openPopout(item: TourPlannerItem): void {
    this.selectedPlannerItem = item;
    this.isPopoutOpen = true;
  }

  closePopout(): void {
    this.isPopoutOpen = false;
    this.selectedPlannerItem = null;
  }

  handlePopoutDeleted(plannerId: number): void {
    this.scheduledTours = this.scheduledTours.filter(t => t.id !== plannerId);
    this.updateCalendarEvents();
    this.filterAvailableTours();
    this.closePopout();
  }

  private scheduleMonthEventSpacing(): void {
    if (this.monthSpacingTimer) {
      window.clearTimeout(this.monthSpacingTimer);
    }
    this.monthSpacingTimer = window.setTimeout(() => this.applyMonthEventSpacing(), 0);
  }

  private applyMonthEventSpacing(): void {
    const calendarHost = document.querySelector('.planner-main-calendar');
    if (!calendarHost) return;
    const dayCells = calendarHost.querySelectorAll('.fc-daygrid-day');
    dayCells.forEach(dayCell => {
      const eventsContainer = dayCell.querySelector('.fc-daygrid-day-events');
      if (!eventsContainer) return;
      const harnesses = Array.from(
        eventsContainer.querySelectorAll('.fc-daygrid-event-harness-abs')
      ) as HTMLElement[];
      if (harnesses.length === 0) return;

      const sorted = harnesses
        .map(harness => {
          const baseTop = harness.dataset['baseTop'];
          const currentTop = baseTop !== undefined ? Number(baseTop) : parseFloat(harness.style.top || '0');
          if (baseTop === undefined) {
            harness.dataset['baseTop'] = String(currentTop);
          }
          return { harness, baseTop: currentTop };
        })
        .sort((a, b) => a.baseTop - b.baseTop);

      sorted.forEach((item, index) => {
        const newTop = item.baseTop + index * 5;
        item.harness.style.top = `${newTop}px`;
      });

      const bottom = eventsContainer.querySelector('.fc-daygrid-day-bottom') as HTMLElement | null;
      if (bottom) {
        const baseMargin = bottom.dataset['baseMarginTop'];
        const currentMargin = baseMargin !== undefined ? Number(baseMargin) : parseFloat(bottom.style.marginTop || '0');
        if (baseMargin === undefined) {
          bottom.dataset['baseMarginTop'] = String(currentMargin);
        }
        bottom.style.marginTop = `${currentMargin + Math.max(0, sorted.length - 1) * 5}px`;
      }
    });
  }
}
