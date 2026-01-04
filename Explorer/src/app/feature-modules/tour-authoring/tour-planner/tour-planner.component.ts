import { Component, OnInit } from '@angular/core';
import { CalendarOptions, EventContentArg, EventInput } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import timeGridPlugin from '@fullcalendar/timegrid';
import { TourPlannerService } from '../tour-planner.service';
import { TourPlannerItem } from '../model/tour-planner.model';

@Component({
  selector: 'xp-tour-planner',
  templateUrl: './tour-planner.component.html',
  styleUrls: ['./tour-planner.component.css']
})
export class TourPlannerComponent implements OnInit {
  calendarOptions: CalendarOptions = {
    plugins: [dayGridPlugin, timeGridPlugin, interactionPlugin],
    initialView: 'dayGridMonth',
    height: 'auto',
    contentHeight: 560,
    expandRows: true,
    droppable: true,
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,timeGridDay'
    },
    events: [],
    eventContent: (arg) => this.renderEventContent(arg)
  };

  constructor(private tourPlannerService: TourPlannerService) {}

  ngOnInit(): void {
    this.tourPlannerService.getAllForUser().subscribe(items => {
      const events = items.map(item => this.mapItemToEvent(item));
      this.calendarOptions = {
        ...this.calendarOptions,
        events
      };
    });
  }

  private mapItemToEvent(item: TourPlannerItem): EventInput {
    return {
      title: `Tour ${item.tourId}`,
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
    const title = `Tour ${tourId}`;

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
