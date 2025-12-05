import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Blog } from './model/blog.model';
import { environment } from 'src/env/environment';
import { map, Observable } from 'rxjs';
import { VoteResponse } from './model/vote-response.model';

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

  voteBlog(blogId: number, type: 1 | -1): Observable<VoteResponse> {
    return this.http.post<VoteResponse>(`${environment.apiHost}blogs/${blogId}/vote`, type, { headers: { 'Content-Type': 'application/json' } });
  }

  getVotes(blogId: number): Observable<VoteResponse> {
    return this.http.get<VoteResponse>(`${environment.apiHost}blogs/${blogId}/votes`);
  }
}
