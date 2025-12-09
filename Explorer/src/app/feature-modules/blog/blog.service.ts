import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Blog, Comment } from './model/blog.model';
import { environment } from 'src/env/environment';
import { map, Observable } from 'rxjs';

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
  }

  addComment(id: number, dto: { text: string }): Observable<Comment>
  {
    return this.http.post<Comment>
    (
      environment.apiHost + `blogs/${id}/comments`, dto
    );
  }

  editComment(id: number, commentId: number, dto: { text: string }): Observable<Comment>
  {
    return this.http.put<Comment>
    (
      environment.apiHost + `blogs/${id}/comments/${commentId}`, dto
    );
  }

  deleteComment(id: number, commentId: number): Observable<Comment>
  {
    return this.http.delete<Comment>
    (
      environment.apiHost + `blogs/${id}/comments/${commentId}`
    );
  }

}
