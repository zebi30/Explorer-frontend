import { Component, OnInit, AfterViewInit } from '@angular/core';
import { CalendarOptions, EventContentArg, EventInput } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin, { Draggable } from '@fullcalendar/interaction';
import timeGridPlugin from '@fullcalendar/timegrid';
import { TourPlannerService } from '../tour-planner.service';
import { TourPlannerItem } from '../model/tour-planner.model';
import { MarketplaceService } from '../../marketplace/marketplace.service'; 
import { Tour } from 'src/app/feature-modules/tour-authoring/authoring/model/tour.model'; 

@Component({
  selector: 'xp-tour-planner',
  templateUrl: './tour-planner.component.html',
  styleUrls: ['./tour-planner.component.css']
})
export class TourPlannerComponent implements OnInit, AfterViewInit {
 
  scheduledTours: TourPlannerItem[] = [];
  availableTours: Tour[] = []; 
  allTours: Tour[] = []; 

  calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
    initialView: 'dayGridMonth',
    height: 'auto',
    contentHeight: 560,
    expandRows: true,
    droppable: true, 
    editable: true,  
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,timeGridDay'
    },
    events: [],
    eventContent: (arg) => this.renderEventContent(arg),

    eventReceive: (info) => {
      this.handleEventReceive(info);
    },

    eventDrop: (info) => {
      this.handleEventChange(info); 
    }, 

    eventResize: (info) => {
      this.handleEventChange(info);
    }
  };

  constructor(
    private tourPlannerService: TourPlannerService, 
    private marketplaceService: MarketplaceService
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  ngAfterViewInit(): void {
    const containerEl = document.getElementById('external-events');
    if (containerEl) {
      new Draggable(containerEl, {
        itemSelector: '.fc-event',
        eventData: (eventEl) => {
          return JSON.parse(eventEl.getAttribute('data-event') || '{}');
        }
      });
    }
  }

  loadData(): void {
    this.marketplaceService.getMarketplaceTours(0, 100).subscribe(pagedResult => {
      this.allTours = pagedResult.results;
 
      this.loadScheduledTours();
    });
  }
  loadScheduledTours() {
    this.tourPlannerService.getAllForUser().subscribe(items => {
      this.scheduledTours = items;
      this.refreshView();
    });
  }

   refreshView() {
    this.updateCalendarEvents();
    this.filterAvailableTours();
  }

  loadAvailableTours() {
    this.marketplaceService.getMarketplaceTours(1, 100).subscribe(pagedResult => {
      this.allTours = pagedResult.results;
      this.filterAvailableTours();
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
        next: () => {
            console.log('Termin uspešno ažuriran!');
        },
        error: (err) => {
            console.error('Greška pri ažuriranju:', err);
            info.revert(); 
        }
    });
  }

  private updateCalendarEvents() {
    const events = this.scheduledTours.map(item => this.mapItemToEvent(item));
    this.calendarOptions = {
      ...this.calendarOptions,
      events: events
    };
  }

  private filterAvailableTours() {
    const scheduledIds = this.scheduledTours.map(t => t.tourId);
     this.availableTours = this.allTours.filter(t => {
        return !scheduledIds.includes(Number(t.id));
    })
  }

  getEventData(tour: Tour): string {
    return JSON.stringify({
      title: tour.name, 
      id: null, 
      extendedProps: { 
        tourId: tour.id,
        price: tour.price 
      }
    });
  }

  getTourName(tourId: number): string {
      const found = this.allTours.find(t => t.id === tourId);
      return found ? found.name : `Tour ${tourId}`;
  }

  private mapItemToEvent(item: TourPlannerItem): EventInput {
    const foundTour = this.allTours.find(t => t.id === item.tourId);
    const title = foundTour ? foundTour.name : `Tour ${item.tourId}`;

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