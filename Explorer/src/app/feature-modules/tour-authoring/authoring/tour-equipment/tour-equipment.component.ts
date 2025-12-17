import { Component, Input, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { TourAuthoringService } from '../../tour-authoring.service';
import { AdministrationService } from 'src/app/feature-modules/administration/administration.service';
import { Equipment } from 'src/app/feature-modules/administration/model/equipment.model';

@Component({
  selector: 'xp-tour-equipment',
  templateUrl: './tour-equipment.component.html',
  styleUrls: ['./tour-equipment.component.css']
})
export class TourEquipmentComponent {
  /** Optional: parent may pass existing lists */
  @Input() added: Equipment[] = [];
  @Input() available: Equipment[] = [];

  /** Optional: parent may pass a tour id; component will fetch data itself */
  @Input() tourId?: number;

  private loading = false;
  processingIds = new Set<number | undefined>();

  constructor(
    private tourService: TourAuthoringService,
    private adminService: AdministrationService
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    // Only react when tourId is set or changed. This avoids duplicate loads
    if (changes['tourId']) {
      const cur = changes['tourId'].currentValue;
      if (cur != null) {
        this.loadForTour(cur);
      }
    } else if (changes['added'] || changes['available']) {
      // parent-provided lists changed — no automatic loading
    }
  }

  private loadIfNeeded(): void {
    // kept for backward compatibility but not used — prefer explicit loadForTour
  }

  private loadForTour(tourId: number): void {
    if (this.loading) { return; }
    this.loading = true;

    this.tourService.getTour(tourId).subscribe({
      next: (t: any) => {
        this.added = (t && (t.equipment || t.equipments || t.items)) ? (t.equipment || t.equipments || t.items) : [];
        this.adminService.getAuthorEquipment().subscribe({
          next: (all: Equipment[]) => {
            const addedIds = new Set((this.added || []).map((e: Equipment) => e.id));
            this.available = (all || []).filter(a => !addedIds.has(a.id));
            this.loading = false;
          },
          error: (err) => {
            console.error('Failed to load equipment list', err);
            this.available = [];
            this.loading = false;
          }
        });
      },
      error: (err) => {
        console.error('Failed to load tour', err);
        this.loading = false;
      }
    });
  }

  addToTour(e: Equipment): void {
    if (!this.tourId || !e || e.id == null) { return; }
    const id = e.id;
    if (this.processingIds.has(id)) { return; }
    this.processingIds.add(id);
    this.tourService.addEquipmentToTour(this.tourId, id).subscribe({
      next: () => {
        // move from available to added
        this.available = (this.available || []).filter(a => a.id !== id);
        this.added = [...(this.added || []), e];
      },
      error: (err) => { console.error('Failed to add equipment to tour', err); },
      complete: () => { this.processingIds.delete(id); }
    });
  }

  removeFromTour(e: Equipment): void {
    if (!this.tourId || !e || e.id == null) { return; }
    const id = e.id;
    if (this.processingIds.has(id)) { return; }
    this.processingIds.add(id);
    this.tourService.removeEquipmentFromTour(this.tourId, id).subscribe({
      next: () => {
        // move from added to available
        this.added = (this.added || []).filter(a => a.id !== id);
        this.available = [...(this.available || []), e];
      },
      error: (err) => { console.error('Failed to remove equipment from tour', err); },
      complete: () => { this.processingIds.delete(id); }
    });
  }
}
