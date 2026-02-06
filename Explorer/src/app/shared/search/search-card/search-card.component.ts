import { Component, Input } from '@angular/core';
import { SearchItem } from '../../model/search-item.model';
import { environment } from 'src/env/environment';

@Component({
  selector: 'app-search-card',
  templateUrl: './search-card.component.html',
  styleUrls: ['./search-card.component.css']
})
export class SearchCardComponent {
  @Input() item!: SearchItem;
  placeholder = 'assets/avionTrip.jfif';

  getTypeLabel(type: number): string {
    const map: { [k: string]: string } = {
      '0': 'Blog',
      '1': 'Tour',
      '2': 'User',
      '3': 'Club',
      'blog': 'Blog',
      'tour': 'Tour',
      'user': 'User',
      'club': 'Club'
    };
    const key = typeof type === 'number' ? String(type) : ('' + (type || '')).toLowerCase();
    return map[key] || 'Item';
  }

  getPlaceholder(type: number): string {
    const key = typeof type === 'number' ? String(type) : ('' + (type || '')).toLowerCase();
    switch (key) {
      case '0':
      case 'blog':
      case 'Blog':
        return 'assets/blog2.jfif';
      case '2':
      case 'user':
      case 'User':
        return 'assets/images/default-avatar.png';
      case '1':
      case 'tour':
      case 'Tour':
        return 'assets/avionTrip.jfif';
      case '3':
      case 'club':
      case 'Club':
        return 'assets/istockphoto-1412778148-612x612.jfif';
      default:
        return this.placeholder;
    }
  }

  private parseImagePath(raw: any): string {
    if (!raw) return '';
    let s: any = raw;
    if (typeof s === 'object') {
      if (s.url) s = s.url;
      else s = JSON.stringify(s);
    }
    s = (s || '').toString().trim();
    s = s.replace(/\\/g, '/');
    try {
      const parsed = JSON.parse(s);
      if (parsed && parsed.url) s = parsed.url;
    } catch (_) { }
    s = s.replace(/^\{"url":"?/, '').replace(/"?}$/, '').replace(/^"|"$/g, '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    const root = (environment.apiRoot || '').replace(/\/$/, '');
    if (s.startsWith('/')) return root + s;
    return root + '/' + s;
  }

  getPhoto(item: SearchItem): string {
    if (item && item.photo) {
      const p = this.parseImagePath(item.photo);
      if (p) return p;
    }

    return this.getPlaceholder(item?.type as any) || this.placeholder;
  }
}
