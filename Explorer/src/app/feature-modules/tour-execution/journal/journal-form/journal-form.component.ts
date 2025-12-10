import { Component, OnInit } from '@angular/core';
import { Journal } from '../journal.model';
import { JournalService } from '../journal.service';
import { Router, ActivatedRoute } from '@angular/router'; 

@Component({
  selector: 'app-journal-form',
  templateUrl: './journal-form.component.html',
  styleUrls: ['./journal-form.component.css']
})
export class JournalFormComponent implements OnInit {
  
  
  journalId: number | undefined;
  isEditMode: boolean = false;

  
  travelDateString: string = ''; 

  
  journal: Journal = {
    touristId: 0, 
    name: '',
    location: '', 
    travelDate: new Date(), 
    status: 'Draft' as 'Draft'
  };

  constructor(
    private journalService: JournalService,
    private router: Router,
    private route: ActivatedRoute 
  ) { }

  ngOnInit(): void {
    
    
    this.route.paramMap.subscribe(params => {
        const idParam = params.get('journalId');
        if (idParam) {
            this.journalId = +idParam; 
            this.isEditMode = true;
            this.loadJournal(this.journalId);
        } else {
            
            this.journal.travelDate = new Date();
            this.travelDateString = this.journal.travelDate.toISOString().split('T')[0];
        }
    });
  }
  
  loadJournal(id: number): void {
      this.journalService.getJournal(id).subscribe({
          next: (result) => {
              this.journal = result;
              
              this.travelDateString = new Date(this.journal.travelDate).toISOString().split('T')[0];
          },
          error: (error) => {
              console.error('Failed to load journal for edit:', error);
              alert('Neuspešno učitavanje dnevnika.');
          }
      });
  }

  onStatusChange(newStatus: 'Draft' | 'Published') {
    this.journal.status = newStatus;
    }

  saveJournal(): void {
    
    this.journal.touristId = 1; 

    
    if (this.travelDateString) {
        this.journal.travelDate = new Date(this.travelDateString); 
    } else {
        alert("Travel Date is required!");
        return;
    }
    
    
    if (!this.journal.name) { 
      alert("Journal Name is required!");
      return;
    }

    if (this.isEditMode && this.journal.id) {
        
        this.journalService.updateJournal(this.journal).subscribe({
            next: (updatedJournal) => {
                alert('Journal successfully updated!');
                this.router.navigate(['/tour-execution/my-journals']);
            },
            error: (error) => {
                console.error('Error updating journal:', error);
                alert('Failed to update journal. Check console for details.');
            }
        });
    } else {
        
        this.journalService.createJournal(this.journal).subscribe({
            next: (createdJournal) => {
                alert('Journal successfully created!');
                this.router.navigate(['/tour-execution/my-journals']);
            },
            error: (error) => {
                console.error('Error creating journal:', error);
                alert('Failed to save journal. Check console for details.');
            }
        });
        
    }
    
  }
}