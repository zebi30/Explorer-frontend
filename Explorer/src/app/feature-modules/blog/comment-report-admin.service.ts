import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from 'src/env/environment';
import { PagedResult, CommentReportDto, CommentReportReviewDto, AdminReportStatusDto } from './model/comment-report-admin.model';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AdminCommentReportsService {
  private base = environment.apiHost;

  constructor(private http: HttpClient) {}

  getByStatus(status: AdminReportStatusDto, page = 1, pageSize = 10): Observable<PagedResult<CommentReportDto>> {
    const params = new HttpParams()
      .set('status', status.toString())          
      .set('page', page.toString())
      .set('pageSize', pageSize.toString());

    return this.http.get<PagedResult<CommentReportDto>>(
      `${this.base}admin/comment-reports/by-status`,
      { params }
    );
  }

  approve(reportId: number, dto: CommentReportReviewDto): Observable<void> {
    return this.http.patch<void>(
      `${this.base}admin/comment-reports/${reportId}/approve`,
      dto
    );
  }

  dismiss(reportId: number, dto: CommentReportReviewDto): Observable<void> {
    return this.http.patch<void>(
      `${this.base}admin/comment-reports/${reportId}/dismiss`,
      dto
    );
  }
}