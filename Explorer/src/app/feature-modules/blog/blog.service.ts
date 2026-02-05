import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Blog, Comment, CommentReportCreate, CommentReportStatus } from './model/blog.model';
import { environment } from 'src/env/environment';
import { map, Observable } from 'rxjs';
import { VoteResponse } from './model/vote-response.model';
import { BlogLocationId } from './model/blog-location.model';

@Injectable({
  providedIn: 'root'
})
export class BlogService {

  constructor(private http: HttpClient) { }

  getUsersBlogs(): Observable<Blog[]> {
    return this.http.get<Blog[]>(environment.apiHost + 'blogs/my-blogs');
  }

  addBlog(blogFormData: FormData): Observable<Blog> {
    return this.http.post<Blog>(environment.apiHost + 'blogs', blogFormData);
  }

  updateBlog(id: number, blogFormData: FormData): Observable<Blog> {
    return this.http.put<Blog>(environment.apiHost + `blogs/${id}`, blogFormData);
  }

  getBlogById(id: number): Observable<Blog> {
    return this.http.get<Blog>(environment.apiHost + `blogs/${id}`);
  }

  deleteBlog(id: number): Observable<Blog> {
    return this.http.delete<Blog>(environment.apiHost + `blogs/${id}`);
  }

  getAllBlogs(): Observable<Blog[]> {
      return this.http.get<any>(environment.apiHost + 'blogs/paged', {
    params: {
      page: 0,
      pageSize: 10
    }
    }).pipe(map((response: any) => response.results));
  }

  getPublicBlogs(): Observable<Blog[]> {
    return this.http.get<any>(environment.apiHost + 'blogs/public', {
      params: {
        page: 1,
        pageSize: 10
      }
    }).pipe(map((response: any) => response.results));
  }

  archiveBlog(id: number) {
    return this.http.patch<Blog>(environment.apiHost + `blogs/${id}/archive`, null); 
  }

  updateBlogDescription(id: number, newDescription: string) {
    return this.http.patch<Blog>(environment.apiHost + `blogs/${id}/description`, { newDescription });
  }

  getComments(id: number): Observable<Comment[]>
  {
    return this.http.get<Comment[]>
    (
      environment.apiHost + `blogs/${id}/comments`
    );
  updateBlogDescription(id: number, newDescription: string) {
    return this.http.patch<Blog>(environment.apiHost + `blogs/${id}/description`, { newDescription });
  }

  getComments(id: number): Observable<Comment[]>
  {
    return this.http.get<Comment[]>
    (
      environment.apiHost + `blogs/${id}/comments`
    );
  }

  addComment(id: number, dto: { text: string }): Observable<Comment>
  {
    return this.http.post<Comment>
    (
      environment.apiHost + `blogs/${id}/comments`, dto
    );
  addComment(id: number, dto: { text: string }): Observable<Comment>
  {
    return this.http.post<Comment>
    (
      environment.apiHost + `blogs/${id}/comments`, dto
    );
  }

  editComment(id: number, commentId: number, dto: { text: string }): Observable<void>
  {
    return this.http.put<void>
    (
      environment.apiHost + `blogs/${id}/comments/${commentId}`, dto
    );
  }

  deleteComment(id: number, commentId: number): Observable<void>
  {
    return this.http.delete<void>
    (
      environment.apiHost + `blogs/${id}/comments/${commentId}`
    );
  }

  voteBlog(blogId: number, type: 1 | -1 | null): Observable<VoteResponse> {
    const payload = { voteType: type };
    return this.http.post<VoteResponse>(
      `${environment.apiHost}blogs/${blogId}/vote`,
      payload,
      { headers: { 'Content-Type': 'application/json' } }
    );
  voteBlog(blogId: number, type: 1 | -1 | null): Observable<VoteResponse> {
    const payload = { voteType: type };
    return this.http.post<VoteResponse>(
      `${environment.apiHost}blogs/${blogId}/vote`,
      payload,
      { headers: { 'Content-Type': 'application/json' } }
    );
  }

  removeVote(blogId: number): Observable<VoteResponse> {
    return this.http.delete<VoteResponse>(`${environment.apiHost}blogs/${blogId}/vote`);
  }

  getVotes(blogId: number): Observable<VoteResponse> {
    return this.http.get<VoteResponse>(`${environment.apiHost}blogs/${blogId}/votes`);
  }

  getVotes(blogId: number): Observable<VoteResponse> {
    return this.http.get<VoteResponse>(`${environment.apiHost}blogs/${blogId}/votes`);
  }

  getLocations(): Observable<BlogLocationId[]> {
    return this.http.get<BlogLocationId[]>(`${environment.apiHost}blog-locations`);
  }

  getFilteredBlogs(filter: any): Observable<Blog[]> {
    let params = new HttpParams();

    Object.keys(filter).forEach((k) => {
      const v = filter[k];
      if (v !== null && v !== undefined && v !== '') {
        params = params.set(k, v);
      }
    });

    return this.http.get<Blog[]>(`${environment.apiHost}blogs/filter`, { params });
  }
  
  toggleCommentLike(blogId: number, commentId: number): Observable<{ liked: boolean; count: number }> {
    return this.http.post<{ liked: boolean; count: number }>(
      `${environment.apiHost}blogs/${blogId}/comments/${commentId}/like`,
      null
    );
  }

  reportComment(blogId: number, commentId: number, dto: CommentReportCreate)
  {
    return this.http.post<void>(
      `${environment.apiHost}blogs/${blogId}/comments/${commentId}/report`, dto
    );
  }

  getReportStatus(blogId: number, commentId: number)
  {
    return this.http.get<CommentReportStatus>(
      `${environment.apiHost}blogs/${blogId}/comments/${commentId}/report/status`
    );
  }

  getFollowingBlogs(): Observable<Blog[]> {
    return this.http.get<any>(environment.apiHost + 'blogs/following', {
      params: {
        page: 1,     
        pageSize: 10
      }
    }).pipe(
      map((response: any) => response.results)
    );
  }

  bookmarkBlog(id: number): Observable<void> {
    return this.http.post<void>(`${environment.apiHost}blogs/${id}/bookmark`, null);
  }

  removeBookmark(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiHost}blogs/${id}/bookmark`);
  }

  getSavedBlogs(): Observable<Blog[]> {
    return this.http.get<any>(`${environment.apiHost}blogs/saved`, {
      params: {
        page: 0,
        pageSize: 10
      }
    }).pipe(
      map((response: any) => response.results)
    );
  }
}
