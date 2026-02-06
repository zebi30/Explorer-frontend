import { Component } from '@angular/core';
import { SearchItem } from '../model/search-item.model';
import { SearchService } from './search.service';

@Component({
  selector: 'app-search',
  templateUrl: './search.component.html',
  styleUrls: ['./search.component.scss']
})
export class SearchComponent {
  query = '';
  results: SearchItem[] = [];
  loading = false;
  placeholder = 'assets/avionTrip.jfif';

  constructor(private searchService: SearchService) {}

  search(): void {
    const types = this.filters.filter(f => f.selected).map(f => f.type);
    if (types.length === 0) {
      this.results = [];
      this.loading = false;
      return;
    }
    this.loading = true;
    this.searchService.search(this.query || '', types).subscribe({
      next: (res) => { this.results = res || []; this.loading = false; },
      error: () => { this.loading = false; this.results = []; }
    });
    console.log(this.results);
  }

  filters = [
    { label: 'Users', type: 2, selected: true },
    { label: 'Tours', type: 1, selected: false },
    { label: 'Blogs', type: 0, selected: false },
    { label: 'Clubs', type: 3, selected: false }
  ];

  toggleFilter(i: number): void {
    this.filters[i].selected = !this.filters[i].selected;
  }
  hasSelection(): boolean {
    return this.filters.some(f => f.selected);
  }
}
