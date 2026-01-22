import { Component, Input, Output, EventEmitter } from '@angular/core';
import { TouristXpProfileDto } from '../social-encounter.model';

@Component({
  selector: 'app-social-encounter-completion',
  templateUrl: './social-encounter-completion.component.html',
  styleUrls: ['./social-encounter-completion.component.css']
})
export class SocialEncounterCompletionComponent {
  @Input() isVisible = false;
  @Input() challengeTitle = '';
  @Input() xpAwarded = 0;
  @Input() profile?: TouristXpProfileDto;
  @Input() leveledUp = false;
  @Input() newLevel?: number;
  
  @Output() close = new EventEmitter<void>();

  onClose(): void {
    this.close.emit();
  }
}