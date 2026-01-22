import {
  Component,
  Input,
  Output,
  EventEmitter,
  AfterViewInit,
  ElementRef,
  ViewChild,
  HostListener,
  OnChanges,
  SimpleChanges,
  OnDestroy
} from '@angular/core';
import { CalendarOptions } from '@fullcalendar/core';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin, { Draggable } from '@fullcalendar/interaction';
import { TourPlannerService } from '../../tour-planner.service';
import { TourPlannerItem } from '../../model/tour-planner.model';
import { KeyPoint } from '../../authoring/model/key-point.model';
import { environment } from 'src/env/environment';
import { MapComponent } from 'src/app/shared/map/map.component';

@Component({
  selector: 'xp-tour-planner-popout',
  templateUrl: './popout.component.html',
  styleUrls: ['./popout.component.css']
})
export class PopoutComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() item: TourPlannerItem | null = null;
  @Input() tourName = 'Tour';
  @Output() closed = new EventEmitter<void>();
  @Output() deleted = new EventEmitter<number>();

  selectedTourKeyPoints: KeyPoint[] = [];
  keyPointPageSize = 5;
  keyPointPage = 1;
  private detailRangeStart: Date | null = null;
  private detailRangeEnd: Date | null = null;
  selectedKeyPoint: KeyPoint | null = null;
  selectedKeyPointFallbackTitle = '';
  selectedKeyPointFallbackDescription = '';
  isKeyPointDetailOpen = false;
  mapCenter: [number, number] = [45.2396, 19.8227];
  mapZoom = 14;

  detailCalendarOptions: CalendarOptions = {
    plugins: [timeGridPlugin, interactionPlugin],
    initialView: 'timeGridThreeDay',
    height: '100%',
    contentHeight: 'auto',
    expandRows: true,
    droppable: true,
    editable: true,
    allDaySlot: false,
    slotMinTime: '00:00:00',
    slotMaxTime: '24:00:00',
    slotDuration: '01:00:00',
    slotLabelInterval: '02:00:00',
    slotLabelFormat: {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      hourCycle: 'h23'
    },
    slotLabelContent: (arg: any) => {
      const text = arg.date.toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        hourCycle: 'h23'
      });
      return { html: text };
    },
    views: {
      timeGridThreeDay: {
        type: 'timeGrid',
        duration: { days: 3 }
      }
    },
    headerToolbar: {
      left: 'prev,next',
      center: 'title',
      right: 'timeGridThreeDay,timeGridDay'
    },
    buttonText: {
      timeGridThreeDay: '3-day view',
      timeGridDay: '1-day view'
    },
    viewClassNames: (arg: any) => (arg.view?.type === 'timeGridThreeDay' ? ['planner-three-day-view'] : []),
    dayHeaderClassNames: (arg: any) => this.getRangeClass(arg.date),
    slotLaneClassNames: (arg: any) => this.getRangeClass(arg.date),
    eventAllow: (dropInfo: any) => this.isInRange(dropInfo.start),
    events: []
  };

  @ViewChild('keypointList') keypointList?: ElementRef<HTMLDivElement>;
  @ViewChild('detailCalendarHost') detailCalendarHost?: ElementRef<HTMLDivElement>;
  @ViewChild('keyPointMap') keyPointMap?: MapComponent;
  private keyPointDraggable?: Draggable;

  constructor(private tourPlannerService: TourPlannerService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['item'] && this.item) {
      this.keyPointPage = 1;
      this.selectedTourKeyPoints = [];
      this.initDetailCalendar(this.item);
      this.loadKeyPoints(this.item.tourId);
      setTimeout(() => this.syncDetailCalendarHeight(), 0);
    }
  }

  ngAfterViewInit(): void {
    if (this.item) {
      setTimeout(() => this.syncDetailCalendarHeight(), 0);
    }
  }

  ngOnDestroy(): void {
    this.keyPointDraggable?.destroy();
    this.keyPointDraggable = undefined;
  }

  closePopout(): void {
    this.closed.emit();
  }

  closeKeyPointDetail(): void {
    this.isKeyPointDetailOpen = false;
    this.selectedKeyPoint = null;
    this.selectedKeyPointFallbackTitle = '';
    this.selectedKeyPointFallbackDescription = '';
  }

  deleteSelectedPlannerItem(): void {
    if (!this.item) return;
    const plannerId = this.item.id;
    if (!confirm('Are you sure you want to remove this tour from the schedule?')) return;
    this.tourPlannerService.delete(plannerId).subscribe({
      next: () => {
        this.deleted.emit(plannerId);
      },
      error: (err) => console.error('Failed to delete', err)
    });
  }

  loadKeyPoints(tourId: number): void {
    this.tourPlannerService.getTourKeyPoints(tourId).subscribe({
      next: (keyPoints) => {
        this.selectedTourKeyPoints = keyPoints || [];
        this.keyPointPage = 1;
        this.refreshKeyPointDraggable();
      },
      error: (err) => {
        console.error('Failed to load key points', err);
        this.selectedTourKeyPoints = [];
      }
    });
  }

  private initDetailCalendar(item: TourPlannerItem): void {
    const start = new Date(item.startDate);
    const end = new Date(item.endDate);
    const endPlusOne = new Date(end);
    endPlusOne.setDate(endPlusOne.getDate() + 1);
    this.detailRangeStart = this.normalizeDate(start);
    const endInclusive = new Date(end);
    endInclusive.setHours(23, 59, 59, 999);
    this.detailRangeEnd = endInclusive;

    this.detailCalendarOptions = {
      ...this.detailCalendarOptions,
      initialDate: start,
      validRange: { start, end: endPlusOne }
    };
  }

  private syncDetailCalendarHeight(): void {
    const host = this.detailCalendarHost?.nativeElement;
    if (!host) return;
    const toolbar = host.querySelector('.fc-toolbar') as HTMLElement | null;
    const header = host.querySelector('.fc-col-header') as HTMLElement | null;
    const toolbarHeight = toolbar ? toolbar.offsetHeight : 0;
    const headerHeight = header ? header.offsetHeight : 0;
    const height = Math.max(240, host.clientHeight - toolbarHeight - headerHeight - 24);
    this.detailCalendarOptions = {
      ...this.detailCalendarOptions,
      height: 'auto',
      contentHeight: height
    };
  }

  @HostListener('window:resize')
  handleResize(): void {
    this.syncDetailCalendarHeight();
  }

  private refreshKeyPointDraggable(): void {
    setTimeout(() => this.initKeyPointDraggable());
  }

  private initKeyPointDraggable(): void {
    if (!this.keypointList) return;
    this.keyPointDraggable?.destroy();
    this.keyPointDraggable = new Draggable(this.keypointList.nativeElement, {
      itemSelector: '.planner-keypoint-item',
      eventData: (eventEl: HTMLElement) => {
        const type = eventEl.getAttribute('data-keypoint-type') ?? 'keypoint';
        const name = eventEl.getAttribute('data-keypoint-name') ?? (type === 'self' ? 'Self point' : 'Key point');
        const keyPointIdRaw = eventEl.getAttribute('data-keypoint-id');
        const keyPointId = keyPointIdRaw ? Number(keyPointIdRaw) : null;
        return {
          title: name,
          extendedProps: {
            keyPointId,
            type
          }
        };
      }
    });
  }

  openKeyPointDetail(keyPoint: KeyPoint, event?: Event): void {
    event?.stopPropagation();
    this.selectedKeyPoint = keyPoint;
    this.selectedKeyPointFallbackTitle = '';
    this.selectedKeyPointFallbackDescription = '';
    this.mapCenter = [keyPoint.latitude, keyPoint.longitude];
    this.isKeyPointDetailOpen = true;
    this.scheduleKeyPointMapUpdate();
  }

  openSelfPointDetail(event?: Event): void {
    event?.stopPropagation();
    this.selectedKeyPoint = null;
    this.selectedKeyPointFallbackTitle = 'Self point';
    this.selectedKeyPointFallbackDescription = 'Self point: pause, coffee, or your own stop.';
    this.isKeyPointDetailOpen = true;
  }

  onKeyPointMapReady(): void {
    this.scheduleKeyPointMapUpdate();
  }

  private scheduleKeyPointMapUpdate(): void {
    setTimeout(() => this.applyKeyPointMap(), 0);
  }

  private applyKeyPointMap(): void {
    if (!this.keyPointMap || !this.selectedKeyPoint) return;
    const { latitude, longitude, name, description } = this.selectedKeyPoint;
    this.keyPointMap.setSimpleMarkers(
      [
        {
          latitude,
          longitude,
          name,
          description
        }
      ],
      false
    );
    this.keyPointMap.map?.setView([latitude, longitude], this.mapZoom);
  }

  getKeyPointImage(path?: string): string {
    if (!path) return '';
    let resolvedPath = path;
    if (resolvedPath.includes('{"url":') || resolvedPath.includes('url":')) {
      try {
        const parsed = JSON.parse(resolvedPath);
        if (parsed.url) {
          resolvedPath = parsed.url;
        }
      } catch (e) {
        const match = resolvedPath.match(/"url":"(.*?)"/);
        if (match && match[1]) {
          resolvedPath = match[1];
        }
      }
    }

    if (resolvedPath.startsWith('http')) return resolvedPath;
    if (resolvedPath.startsWith('/')) return `${environment.apiRoot}${resolvedPath}`;
    return `${environment.apiRoot}/${resolvedPath}`;
  }

  get keyPointTotalPages(): number {
    return Math.max(1, Math.ceil(this.selectedTourKeyPoints.length / this.keyPointPageSize));
  }

  get pagedKeyPoints(): KeyPoint[] {
    const startIndex = (this.keyPointPage - 1) * this.keyPointPageSize;
    return this.selectedTourKeyPoints.slice(startIndex, startIndex + this.keyPointPageSize);
  }

  previousKeyPointPage(): void {
    if (this.keyPointPage > 1) {
      this.keyPointPage -= 1;
      this.refreshKeyPointDraggable();
    }
  }

  nextKeyPointPage(): void {
    if (this.keyPointPage < this.keyPointTotalPages) {
      this.keyPointPage += 1;
      this.refreshKeyPointDraggable();
    }
  }

  private normalizeDate(date: Date): Date {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  private isInRange(date: Date | null): boolean {
    if (!date || !this.detailRangeStart || !this.detailRangeEnd) return true;
    return date >= this.detailRangeStart && date <= this.detailRangeEnd;
  }

  private getRangeClass(date: Date | null): string[] {
    return this.isInRange(date) ? [] : ['planner-out-of-range'];
  }
}
