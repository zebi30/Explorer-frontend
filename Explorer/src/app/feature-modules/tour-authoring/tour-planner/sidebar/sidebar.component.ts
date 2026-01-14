import { AfterViewInit, Component, ElementRef, Input, OnChanges, OnDestroy, ViewChild, SimpleChanges } from '@angular/core';
import { Draggable } from '@fullcalendar/interaction';
import { Tour } from 'src/app/feature-modules/tour-authoring/authoring/model/tour.model'; 

@Component({
  selector: 'xp-tour-planner-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent implements AfterViewInit, OnDestroy, OnChanges {
  @ViewChild('sidebarList') sidebarList?: ElementRef<HTMLDivElement>;

  @Input() tours: Tour[] = [];
  
  private draggable?: Draggable;

  constructor() {}

  ngAfterViewInit(): void {
    if (!this.sidebarList) return;
    
    this.draggable = new Draggable(this.sidebarList.nativeElement, {
      itemSelector: '.planner-sidebar-item',
      eventData: (eventEl) => {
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

  }

  ngOnDestroy(): void {
    this.draggable?.destroy();
  }
}