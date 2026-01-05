import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { UserProfileDto } from './model/user-profile.model';
import { environment } from 'src/env/environment';
import { PagedResults } from 'src/app/shared/model/paged-results.model';
import { Club } from './model/club.model';
import { UserDto } from './user-model';
import { ProfilePost, ProfilePostCommand } from './model/profile-post.model';
import { ClubPost, ResourceType } from './model/club-post.model';

@Injectable({
  providedIn: 'root'
})
export class StakeholdersService {
  constructor(private http: HttpClient) {}

  getProfile(): Observable<UserProfileDto> {
    return this.http.get<UserProfileDto>(environment.apiHost + 'profile');
  }

  updateProfile(profile: UserProfileDto): Observable<UserProfileDto> {
    return this.http.put<UserProfileDto>(environment.apiHost + 'profile', profile);
  }

  getProfilePosts(page: number, pageSize: number): Observable<PagedResults<ProfilePost>> {
    return this.http.get<PagedResults<ProfilePost>>(environment.apiHost + 'profile/posts', {
      params: { page, pageSize }
    });
  }

  createProfilePost(payload: ProfilePostCommand): Observable<ProfilePost> {
    return this.http.post<ProfilePost>(environment.apiHost + 'profile/posts', payload);
  }

  updateProfilePost(id: number, payload: ProfilePostCommand): Observable<ProfilePost> {
    return this.http.put<ProfilePost>(`${environment.apiHost}profile/posts/${id}`, payload);
  }

  deleteProfilePost(id: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiHost}profile/posts/${id}`);
  }

  getClubs(): Observable<Club[]> {
    return this.http.get<Club[]>(environment.apiHost + 'community/clubs');
  }

  getClub(id: number): Observable<Club> {
    return this.http.get<Club>(environment.apiHost + 'community/clubs/' + id);
  }

  deleteClub(id: number): Observable<Club> {
    return this.http.delete<Club>(environment.apiHost + 'community/clubs/' + id);
  }

  addClub(club: Club): Observable<Club> {
    return this.http.post<Club>(environment.apiHost + 'community/clubs', club);
  }

  updateClub(club: Club): Observable<Club> {
    return this.http.put<Club>(environment.apiHost + 'community/clubs/' + club.id, club);
  }

  getClubPosts(clubId: number): Observable<ClubPost[]> {
    return this.http.get<ClubPost[]>(`${environment.apiHost}community/clubs/${clubId}/posts`);
  }

  createClubPost(clubId: number, post: ClubPost): Observable<ClubPost> {
    return this.http.post<ClubPost>(`${environment.apiHost}community/clubs/${clubId}/posts`, post);
  }

  updateClubPost(clubId: number, postId: number, post: ClubPost): Observable<ClubPost> {
    return this.http.put<ClubPost>(`${environment.apiHost}community/clubs/${clubId}/posts/${postId}`, post);
  }

  deleteClubPost(clubId: number, postId: number): Observable<any> {
    return this.http.delete<any>(`${environment.apiHost}community/clubs/${clubId}/posts/${postId}`);
  }

  uploadImage(file: File): Observable<{url: string}> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<{url: string}>(environment.apiHost + 'images', formData);
  }

  getFollowersCount(userId: number): Observable<number> {
    return this.http.get<number>(environment.apiHost + `following/followers-count/${userId}`);
  }

  getFollowingCount(userId: number): Observable<number> {
    return this.http.get<number>(environment.apiHost + `following/following-count/${userId}`);
  }

  follow(followedId: number): Observable<any> {
    return this.http.post(environment.apiHost + `following/follow/${followedId}`, {});
  }

  unfollow(followedId: number): Observable<any> {
    return this.http.delete(environment.apiHost + `following/unfollow/${followedId}`);
  }

  checkIfFollowing(followedId: number): Observable<boolean> {
    return this.http.get<boolean>(environment.apiHost + `following/is-following/${followedId}`);
  }

}
