import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Journal } from './journal.model'; 

@Injectable({
  providedIn: 'root'
})
export class JournalService {
    
    private readonly apiHost = 'https://localhost:44333/'; 
    
    private readonly apiUrl = this.apiHost + 'api/tours/journals'; 

    constructor(private http: HttpClient) { }

    createJournal(journal: Journal): Observable<Journal> {
        const journalToCreate = { 
            ...journal, 
            status: 'Draft',
        };
        
        return this.http.post<Journal>(this.apiUrl, journalToCreate);
    }
    
    getJournals(): Observable<Journal[]> {
        return this.http.get<Journal[]>(this.apiUrl);
    }

    getJournal(journalId: number): Observable<Journal> {
        return this.http.get<Journal>(`${this.apiUrl}/${journalId}`);
    }

    updateJournal(journal: Journal): Observable<Journal> {
        return this.http.put<Journal>(`${this.apiUrl}/${journal.id}`, journal);
    }

    deleteJournal(journalId: number): Observable<void> {
        return this.http.delete<void>(`${this.apiUrl}/${journalId}`);
    }
    
    searchJournals(query: string): Observable<Journal[]> {
    return this.http.get<Journal[]>(`${this.apiUrl}/search/${query}`);
    }


}