import { Component, OnInit } from '@angular/core';
import { Journal } from '../journal.model'; 
import { JournalService } from '../journal.service';
import { Router } from '@angular/router'; 
@Component({
  selector: 'app-journal-list',
  templateUrl: './journal-list.component.html',
  styleUrls: ['./journal-list.component.scss']
})
export class JournalListComponent implements OnInit {
  
  journals: Journal[] = [];
  searchTerm: string = '';

  
  constructor(private journalService: JournalService,private router: Router) { } 

  ngOnInit(): void {
    this.loadJournals();
  }

  loadJournals(): void {
    this.journalService.getJournals().subscribe({
      next: (result: Journal[]) => {
        this.journals = result;
      },
      error: (err: any) => { 
        console.error('Greška pri dobavljanju dnevnika:', err);
      }
    });
  }
 
  onDeleteJournal(journalId: number | undefined): void {
    if (!journalId) return;

    if (confirm(`Da li ste sigurni da želite da obrišete dnevnik ${journalId}?`)) {
      this.journalService.deleteJournal(journalId).subscribe({
        next: () => {
          alert('Dnevnik uspešno obrisan!');
          this.loadJournals(); 
        },
        error: (error: any) => { 
          console.error('Greška pri brisanju dnevnika:', error);
          alert('Brisanje dnevnika nije uspelo.');
        }
      });
    }
  }

  
  onEditJournal(journalId: number | undefined): void {
    if (journalId) {
      
      this.router.navigate(['/tour-execution/my-journals/edit', journalId]);
    }
  }
  search() {
  if (!this.searchTerm) {
    this.loadJournals();
    return;
  }

  this.journalService.searchJournals(this.searchTerm).subscribe(
    data => this.journals = data,
    error => console.error(error)
  );
}
onSearchChange() {
  if (!this.searchTerm) {
    this.loadJournals();
  } else {
    this.search();
  }
}

}
