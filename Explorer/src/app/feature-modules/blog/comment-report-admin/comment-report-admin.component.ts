import { Component, OnInit } from '@angular/core';
import { AdminCommentReportsService } from '../comment-report-admin.service';
import { CommentReportDto } from '../model/comment-report-admin.model';
import { AdminReportStatusDto, ReportTypeDto } from '../model/comment-report-admin.model';
import { finalize } from 'rxjs/operators';

@Component({
  selector: 'app-admin-comment-reports',
  templateUrl: './comment-report-admin.component.html',
  styleUrls: ['./comment-report-admin.component.css']
})
export class AdminCommentReportsComponent implements OnInit {
  reports: CommentReportDto[] = [];

  AdminReportStatusDto = AdminReportStatusDto;
  selectedStatus: AdminReportStatusDto = AdminReportStatusDto.OPEN;  

  page = 1;
  pageSize = 10;
  total = 0;

  loading = false;
  error?: string;

  noteByReportId: Record<number, string> = {};

  constructor(private service: AdminCommentReportsService) {}

  ngOnInit(): void {
    this.load();
  }

  onStatusChange(): void {
     this.page = 1;
     this.load();
  }

  load(): void {
    this.loading = true;
    this.error = undefined;

    this.service.getByStatus(this.selectedStatus, this.page, this.pageSize)
      .pipe(finalize(() => this.loading = false))
      .subscribe({
        next: (res: any) => {
          this.reports = res.results ?? res.items ?? [];
          this.total = res.totalCount ?? res.total ?? 0;
        },
        error: (err) => {
          console.error(err);
          this.error = err?.error?.message ?? 'Greška pri učitavanju prijava.';
        }
    });
  }

    statusLabel(s: AdminReportStatusDto): string {
        switch (s) {
            case AdminReportStatusDto.OPEN: return 'OPEN';
            case AdminReportStatusDto.APPROVED: return 'APPROVED';
            case AdminReportStatusDto.DISMISSED: return 'DISMISSED';
            default: return `${s}`;
        }
    }

  approve(r: CommentReportDto): void {
    const note = (this.noteByReportId[r.id] ?? '').trim();

    this.service.approve(r.id, { note }).subscribe({
      next: () => {
        this.reports = this.reports.filter(x => x.id !== r.id);
        this.total = Math.max(0, this.total - 1);
      },
      error: (err) => {
        this.error = err?.error?.message ?? 'Greška pri approve.';
      }
    });
  }

  dismiss(r: CommentReportDto): void {
    const note = (this.noteByReportId[r.id] ?? '').trim();

    this.service.dismiss(r.id, { note }).subscribe({
      next: () => {
        this.reports = this.reports.filter(x => x.id !== r.id);
        this.total = Math.max(0, this.total - 1);
      },
      error: (err) => {
        this.error = err?.error?.message ?? 'Greška pri dismiss.';
      }
    });
  }

  nextPage(): void {
    if (this.page * this.pageSize >= this.total) return;
    this.page++;
    this.load();
  }

  prevPage(): void {
    if (this.page <= 1) return;
    this.page--;
    this.load();
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.total / this.pageSize));
  }

  reasonLabel(reason: ReportTypeDto): string {
  switch (reason) {
    case ReportTypeDto.SPAM:
      return 'Spam';
    case ReportTypeDto.HATESPEECH:
      return 'Hate speech';
    case ReportTypeDto.HARASSMENT:
      return 'Harassment';
    case ReportTypeDto.VIOLENCE:
      return 'Violence';
    case ReportTypeDto.MISINFORMATION:
      return 'Misinformation';
    case ReportTypeDto.OTHER:
      return 'Other';
    default:
      return 'Unknown';
  }
}
}