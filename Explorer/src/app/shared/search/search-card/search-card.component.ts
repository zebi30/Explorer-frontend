import { Component, Input } from '@angular/core';
import { SearchItem } from '../../model/search-item.model';

@Component({
  selector: 'app-search-card',
  templateUrl: './search-card.component.html',
  styleUrls: ['./search-card.component.css']
})
export class SearchCardComponent {
  @Input() item!: SearchItem;
  placeholder = 'assets/avionTrip.jfif';

  getTypeLabel(type: number): string {
    const labels = ['Blog', 'Tour', 'User', 'Club'];
    return labels[type] || 'Item';
  }

  getPlaceholder(type: number): string {

    switch (type) {
      case 0: return 'assets/blog2.jfif'; 
      case 1: return 'assets/avionTrip.jfif';   
      case 3: return 'assets/istockphoto-1412778148-612x612.jfif'; 
      default: return this.placeholder;
    }
  }
}
