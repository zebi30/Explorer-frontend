import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { UserDto, CreateUserDto } from './user-model';
import { environment } from 'src/env/environment';

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private apiUrl = environment.apiHost + 'admin/users';

  constructor(private http: HttpClient) { }

  getAllUsers(): Observable<UserDto[]> {
    return this.http.get<UserDto[]>(this.apiUrl);
  }

  createUser(dto: CreateUserDto): Observable<UserDto> {
    return this.http.post<UserDto>(this.apiUrl, dto);
  }

  blockUser(userId: number | string): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${userId}/block`, {});
  }
}
