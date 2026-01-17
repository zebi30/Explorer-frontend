import { Component, OnInit, AfterViewInit } from '@angular/core';
import { CalendarOptions, EventContentArg, EventInput } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin, { Draggable } from '@fullcalendar/interaction';
import timeGridPlugin from '@fullcalendar/timegrid';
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

  calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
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
      right: 'dayGridMonth,timeGridWeek,timeGridDay'
    },
    events: [],
    eventContent: (arg: EventContentArg) => this.renderEventContent(arg),
 
    eventReceive: (info: any) => {
      this.handleEventReceive(info);
    },

    eventDrop: (info: any) => {
      this.handleEventChange(info); 
    }, 

    eventResize: (info: any) => {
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
    this.tourPlannerService.getAllForUser().subscribe(items => {
      this.scheduledTours = items;
      this.updateCalendarEvents();
      this.loadPurchasedTours();
    });
  }

  loadPurchasedTours(): void {
    this.purchasedToursService.getPurchasedTours(1, 100).subscribe(pagedResult => {
      this.purchasedTours = pagedResult.results;
      this.filterAvailableTours();
      this.updateCalendarEvents();
    });
  }

  handleEventReceive(info: any) {
    const event = info.event;
    const tourId = event.extendedProps['tourId'];
    const start = event.start;
    const end = event.end || event.start; 

    this.tourPlannerService.create(tourId, start, end).subscribe({
      next: (newItem) => {
        event.setProp('id', newItem.id.toString());
        event.setProp('title', this.getTourName(tourId)); 
        
        this.scheduledTours.push(newItem);
        this.filterAvailableTours(); 
      },
      error: (err) => {
        info.revert();
        console.error('Failed to schedule tour', err);
      }
    });
  }

  handleEventChange(info: any) {
    const event = info.event;
    const plannerId = parseInt(event.id); 
    const start = event.start;
    const end = event.end || event.start; 

    this.tourPlannerService.update(plannerId, start, end).subscribe({
        next: () => { console.log('Termin uspešno ažuriran!'); },
        error: (err) => {
            console.error('Greška pri ažuriranju:', err);
            info.revert(); 
        }
    });
  }

  handleEventClick(info: any) {
    const event = info.event;
    const plannerId = parseInt(event.id);

    if (confirm('Are you sure you want to remove this tour from the schedule?')) {
      this.tourPlannerService.delete(plannerId).subscribe({
        next: () => {
          event.remove();

          this.scheduledTours = this.scheduledTours.filter(t => t.id !== plannerId);

          this.filterAvailableTours();
        },
        error: (err) => console.error('Failed to delete', err)
      });
    }
  }

  private updateCalendarEvents() {
    const events = this.scheduledTours.map(item => this.mapItemToEvent(item));
    this.calendarOptions = {
      ...this.calendarOptions,
      events
    };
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
}
