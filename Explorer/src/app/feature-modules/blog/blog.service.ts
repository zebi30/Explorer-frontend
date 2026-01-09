import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Blog, Comment } from './model/blog.model';
import { environment } from 'src/env/environment';
import { map, Observable } from 'rxjs';
import { VoteResponse, VoteTypeDto } from './model/vote-response.model';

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

  updateBlogDescription(id: number, description: string): Observable<Blog> {
    return this.http.patch<Blog>(environment.apiHost + `blogs/${id}/description`, { description });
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

  archiveBlog(id: number) {
    return this.http.patch<Blog>(environment.apiHost + `blogs/${id}/archive`, null); 
  }

  getComments(blogId: number): Observable<Comment[]> {
    return this.http.get<Comment[]>(environment.apiHost + `blogs/${blogId}/comments`);
  }

  addComment(blogId: number, dto: { text: string }): Observable<Comment> {
    return this.http.post<Comment>(environment.apiHost + `blogs/${blogId}/comments`, dto);
  }

  editComment(blogId: number, commentId: number, dto: { text: string }): Observable<Comment> {
    return this.http.put<Comment>(environment.apiHost + `blogs/${blogId}/comments/${commentId}`, dto);
  }

  deleteComment(blogId: number, commentId: number): Observable<void> {
    return this.http.delete<void>(environment.apiHost + `blogs/${blogId}/comments/${commentId}`);
  }

  getVotes(blogId: number): Observable<VoteResponse> {
    return this.http.get<VoteResponse>(environment.apiHost + `blogs/${blogId}/votes`);
  }

  voteBlog(blogId: number, type: 1 | -1): Observable<VoteResponse> {
    return this.http.post<VoteResponse>(environment.apiHost + `blogs/${blogId}/votes`, { type });
  }

  removeVote(blogId: number): Observable<VoteResponse> {
    return this.http.delete<VoteResponse>(environment.apiHost + `blogs/${blogId}/votes`);
  }

  getBlogsByQuality(status: string) {
    return this.http.get<Blog[]>(`${environment.apiHost}/blogs/filter-by-quality?status=${status}`);
  }
}
