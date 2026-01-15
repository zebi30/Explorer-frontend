import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { SearchItem } from '../model/search-item.model';
import { environment } from 'src/env/environment';

@Injectable({
  providedIn: 'root'
})
export class SearchService {
  private readonly apiHost = environment.apiHost;

  constructor(private http: HttpClient) { }

  search(query: string, types: number[]): Observable<SearchItem[]> {
    let params = new HttpParams().set('query', query || '');
    types.forEach(t => params = params.append('types', String(t)));
    return this.http.get<SearchItem[]>(`${this.apiHost}search`, { params });
  }
}
