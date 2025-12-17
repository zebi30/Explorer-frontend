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

  getUserBlogs(): Observable<Blog[]> {
    return this.http.get<Blog[]>(environment.apiHost + 'blogs/my-blogs');
  }

  addBlog(blogFormData: FormData): Observable<Blog> {
    return this.http.post<Blog>(environment.apiHost + 'blogs', blogFormData);
  }

  updateBlog(blog: Blog): Observable<Blog> {
    return this.http.put<Blog>(environment.apiHost + `blogs/${blog.id}`, blog);
  }

  getBlogById(id: number): Observable<Blog> {
    return this.http.get<Blog>(environment.apiHost + `blogs/${id}`);
  }

  deleteBlog(id: number): Observable<Blog> {
    return this.http.delete<Blog>(environment.apiHost + `blogs/${id}`);
  }

}
