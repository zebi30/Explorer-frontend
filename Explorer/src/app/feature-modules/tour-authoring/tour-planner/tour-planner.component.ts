import { Component, OnInit } from '@angular/core';
import { CalendarOptions, EventInput } from '@fullcalendar/core';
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
    height: '100%',
    expandRows: true,
    headerToolbar: {
      left: 'prev,next today',
      center: 'title',
      right: 'dayGridMonth,timeGridWeek,timeGridDay'
    },
    events: []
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
      allDay: true
    };
  }
}
