import { Component, Input } from '@angular/core';

@Component({
  selector: 'xp-event-card',
  templateUrl: './event-card.component.html',
  styleUrls: ['./event-card.component.css']
})
export class EventCardComponent {
  @Input() title = '';
  @Input() startDate?: string | Date;
  @Input() endDate?: string | Date;

  get dateRange(): string {
    const start = this.formatDate(this.startDate);
    const end = this.formatDate(this.endDate);
    if (!start) return '';
    if (!end || start === end) return start;
    return `${start} - ${end}`;
  }

  private formatDate(value?: string | Date): string {
    if (!value) return '';
    const date = typeof value === 'string' ? new Date(value) : value;
    if (Number.isNaN(date.getTime())) return '';
    return date.toLocaleDateString();
  }
}
