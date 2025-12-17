import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Blog, Comment } from './model/blog.model';
import { environment } from 'src/env/environment';
import { Observable } from 'rxjs';
import { BlogCreate } from './model/blog-create.model';
import { VoteResponse, VoteTypeDto } from './model/vote-response.model';

@Injectable({
  providedIn: 'root'
})
export class BlogService {

  constructor(private http: HttpClient) { }

  getAllBlogs(): Observable<Blog[]> {
    return this.http.get<Blog[]>(environment.apiHost + 'blogs');
  }

  getUserBlogs(): Observable<Blog[]> {
    return this.http.get<Blog[]>(environment.apiHost + 'blogs/my-blogs');
  }

  addBlog(blogFormData: FormData): Observable<Blog> {
    return this.http.post<Blog>(environment.apiHost + 'blogs', blogFormData);
  }

  updateBlog(blog: Blog): Observable<Blog> {
    return this.http.put<Blog>(environment.apiHost + `blogs/${blog.id}`, blog);
  }

  updateBlogDescription(id: number, description: string): Observable<Blog> {
    // Uses a lightweight partial update; backend can map it to description update.
    return this.http.patch<Blog>(environment.apiHost + `blogs/${id}`, { description });
  }

  getBlogById(id: number): Observable<Blog> {
    return this.http.get<Blog>(environment.apiHost + `blogs/${id}`);
  }

  deleteBlog(id: number): Observable<Blog> {
    return this.http.delete<Blog>(environment.apiHost + `blogs/${id}`);
  }

  archiveBlog(id: number): Observable<void> {
    return this.http.post<void>(environment.apiHost + `blogs/${id}/archive`, {});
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

}
