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
import { CheckpointPlan } from '../../model/checkpoint-plan.model';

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

  allTourKeyPoints: KeyPoint[] = [];
  selectedTourKeyPoints: KeyPoint[] = [];
  scheduledCheckpointPlans: CheckpointPlan[] = [];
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
    events: [],
    eventReceive: (info: any) => this.handleEventReceive(info),
    eventDrop: (info: any) => this.handleEventDrop(info),
    eventContent: (arg: any) => this.renderEventContent(arg),
    eventDidMount: (info: any) => this.handleEventDidMount(info),
    eventResize: (info: any) => this.handleEventDrop(info),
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
      this.scheduledCheckpointPlans = [];
      this.allTourKeyPoints = [];
      this.initDetailCalendar(this.item);
      this.loadData();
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
      error: (err: any) => console.error('Failed to delete', err)
    });
  }

  refreshPopout(): void {
    this.loadData();
  }

  private loadData(): void {
    if (!this.item) return;

    // 1. Get scheduled plans
    this.tourPlannerService.getAllCheckpointPlansForPlannerTour(this.item.id).subscribe({
      next: (plans: CheckpointPlan[]) => {
                    this.scheduledCheckpointPlans = plans;
                    
                    this.scheduledCheckpointPlans.forEach(plan => {
                      if (plan.id) { 
                        const durationStr = localStorage.getItem(`checkpoint-duration-${plan.id}`);
                        if (durationStr) {
                          plan.durationInMinutes = parseInt(durationStr, 10);
                        }
                      }
                    });
        // 2. Get all key points for the tour
        this.tourPlannerService.getTourKeyPoints(this.item!.tourId).subscribe({
          next: (keyPoints: KeyPoint[]) => {
            this.allTourKeyPoints = keyPoints || [];
            
            // 3. Filter available key points
            const scheduledKeyPointIds = new Set(this.scheduledCheckpointPlans.map(p => p.keyPointId));
            this.selectedTourKeyPoints = this.allTourKeyPoints.filter(kp => !scheduledKeyPointIds.has(kp.id ?? null));
            
            this.keyPointPage = 1;
            this.refreshKeyPointDraggable();
            
            // 4. Update calendar with correct titles
            this.updateDetailCalendarEvents();
          },
          error: (err: any) => {
            console.error('Failed to load key points', err);
            
            this.updateDetailCalendarEvents();
          }
        });
      },
      error: (err: any) => {
        console.error('Failed to load scheduled checkpoint plans', err);
       
        this.tourPlannerService.getTourKeyPoints(this.item!.tourId).subscribe({
          next: (keyPoints: KeyPoint[]) => {
            this.allTourKeyPoints = keyPoints || [];
            this.selectedTourKeyPoints = this.allTourKeyPoints;
            this.keyPointPage = 1;
            this.refreshKeyPointDraggable();
          }
        });
      }
    });
  }

  private updateDetailCalendarEvents(): void {
    const events = this.scheduledCheckpointPlans.map(plan => {
      const start = new Date(plan.plannedAt); 
      const duration = plan.durationInMinutes || 60;
      const end = new Date(start.getTime() + duration * 60 * 1000);

      return {
        id: plan.id?.toString(),
        title: this.getCheckpointPlanTitle(plan),
        start: start,
        end: end,
        extendedProps: {
          checkpointPlanId: plan.id,
          keyPointId: plan.keyPointId,
          plannerId: plan.plannerId
        }
      };
    });
    this.detailCalendarOptions = { ...this.detailCalendarOptions, events };
  }

  private getCheckpointPlanTitle(plan: CheckpointPlan): string {
    if (plan.keyPointId === null) return 'Self point';
    const keyPoint = this.allTourKeyPoints.find(kp => kp.id === plan.keyPointId);
    return keyPoint ? keyPoint.name : 'Unknown Key Point';
  }

  handleEventReceive(info: any): void {
    if (!this.item) {
      info.revert();
      return;
    }
    const keyPointId = info.event.extendedProps['keyPointId'] === undefined ? null : info.event.extendedProps['keyPointId'];
    const plannedAt = info.event.start;

    this.tourPlannerService.createCheckpointPlan(this.item.id, keyPointId, plannedAt).subscribe({
      next: (newPlan: CheckpointPlan) => {
        info.event.setProp('id', newPlan.id?.toString());
        info.event.setExtendedProp('checkpointPlanId', newPlan.id);
        info.event.setExtendedProp('keyPointId', newPlan.keyPointId);
        info.event.setExtendedProp('plannerId', newPlan.plannerId);
        
       
        newPlan.durationInMinutes = 60; 
        if (newPlan.id) {
          localStorage.setItem(`checkpoint-duration-${newPlan.id}`, newPlan.durationInMinutes.toString());
        }
        
        this.scheduledCheckpointPlans.push(newPlan);

        
        const eventApi = info.event;
        const endDate = new Date(new Date(newPlan.plannedAt).getTime() + (newPlan.durationInMinutes || 60) * 60 * 1000);
        eventApi.setEnd(endDate);

        if (newPlan.keyPointId) {
          this.selectedTourKeyPoints = this.selectedTourKeyPoints.filter(
            (kp) => kp.id !== newPlan.keyPointId
          );
          this.refreshKeyPointDraggable();
        }
        this.updateDetailCalendarEvents(); 
      },
      error: (err: any) => {
        console.error('Failed to create checkpoint plan', err);
        info.revert();
      }
    });
  }

  handleEventDrop(info: any): void {
    const checkpointPlanId = info.event.extendedProps['checkpointPlanId'];
    if (!checkpointPlanId) {
      console.error('CheckpointPlan ID not found for event drop', info.event);
      info.revert();
      return;
    }
    const plannedAt = info.event.start;

    this.tourPlannerService.updateCheckpointPlan(checkpointPlanId, plannedAt).subscribe({
      next: () => {
        const index = this.scheduledCheckpointPlans.findIndex(p => p.id === checkpointPlanId);
        if (index !== -1) {
          this.scheduledCheckpointPlans[index].plannedAt = plannedAt;
          
         
          const endAt = info.event.end;
          let duration = 60; 
          if (endAt && plannedAt) {
            const diff = endAt.getTime() - plannedAt.getTime();
            duration = Math.round(diff / (1000 * 60));
          }
          this.scheduledCheckpointPlans[index].durationInMinutes = duration;
          if (checkpointPlanId) { 
            localStorage.setItem(`checkpoint-duration-${checkpointPlanId}`, duration.toString());
          }
        }
        this.updateDetailCalendarEvents();
        this.attachDeleteListener(info.el, info.event); 
      },
      error: (err: any) => {
        console.error('Failed to update checkpoint plan', err);
        info.revert();
      }
    });
  }

  renderEventContent(arg: any): { html: string } {
    const title = arg.event.title;
    const startTime = arg.timeText;

    return {
      html: `
        <div class="checkpoint-event-content">
          <div class="checkpoint-event-title">${startTime} - ${title}</div>
          <button class="checkpoint-event-delete-btn" data-checkpoint-plan-id="${arg.event.extendedProps['checkpointPlanId']}">❌</button>
        </div>
      `
    };
  }

  private attachDeleteListener(eventEl: HTMLElement, eventApi: any): void {
    requestAnimationFrame(() => {
      const deleteButton = eventEl.querySelector('.checkpoint-event-delete-btn');
      if (deleteButton) {
        const oldListener = (deleteButton as any)['__deleteClickListener'];
        if (oldListener) {
          deleteButton.removeEventListener('click', oldListener);
        }

        const newListener = (event: Event) => {
          event.stopPropagation();
          const checkpointPlanId = eventApi.extendedProps['checkpointPlanId'];
          if (checkpointPlanId) {
            this.deleteCheckpointPlanEvent(checkpointPlanId);
          }
        };
        deleteButton.addEventListener('click', newListener);
        (deleteButton as any)['__deleteClickListener'] = newListener;
      }
    });
  }

  handleEventDidMount(info: any): void {
    this.attachDeleteListener(info.el, info.event);
  }

  deleteCheckpointPlanEvent(checkpointPlanId: number): void {
    if (!confirm('Are you sure you want to delete this checkpoint from the plan?')) return;

    const planToDelete = this.scheduledCheckpointPlans.find(p => p.id === checkpointPlanId);

    this.tourPlannerService.deleteCheckpointPlan(checkpointPlanId).subscribe({
      next: () => {
        this.scheduledCheckpointPlans = this.scheduledCheckpointPlans.filter(
          (plan) => plan.id !== checkpointPlanId
        );
        this.updateDetailCalendarEvents();
        // Remove duration from localStorage
        localStorage.removeItem(`checkpoint-duration-${checkpointPlanId}`);

        if (planToDelete && planToDelete.keyPointId) {
          const keyPointToAdd = this.allTourKeyPoints.find(kp => kp.id === planToDelete.keyPointId);
          if (keyPointToAdd) {
            this.selectedTourKeyPoints.push(keyPointToAdd);
            this.selectedTourKeyPoints.sort((a, b) => (a.id ?? 0) - (b.id ?? 0)); // maintain order
            this.refreshKeyPointDraggable();
          }
        }
      },
      error: (err: any) => console.error('Failed to delete checkpoint plan', err)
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