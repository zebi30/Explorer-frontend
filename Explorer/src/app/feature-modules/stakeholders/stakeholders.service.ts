import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, forkJoin } from 'rxjs';
import { map } from 'rxjs/operators';
import { Achievement } from './model/achievement.model';
import { UserProfileDto } from './model/user-profile.model';
import { environment } from 'src/env/environment';
import { PagedResults } from 'src/app/shared/model/paged-results.model';
import { Club } from './model/club.model';
import { UserDto } from './user-model';
import { ProfilePost, ProfilePostCommand } from './model/profile-post.model';
import { ClubPost, ResourceType } from './model/club-post.model';
import { Tour } from '../tour-authoring/authoring/model/tour.model';
import { RecentTourExecution } from '../tour-execution/model/tour-execution.model';
import { ClubMember, InviteMemberRequest, ChangeStatusRequest } from './model/club-member.model';
import { ClubMembershipRequest } from './model/club-membership-request.model';

@Injectable({
  providedIn: 'root'
})
export class StakeholdersService {
  constructor(private http: HttpClient) {}

  getProfile(): Observable<UserProfileDto> {
    return this.http.get<UserProfileDto>(environment.apiHost + 'profile');
  }

  getUsersProfile(userId: number): Observable<UserProfileDto> {
    return this.http.get<UserProfileDto>(environment.apiHost + `profile/${userId}`);
  }

  getUser(userId: number): Observable<UserDto> {
    return this.http.get<UserDto>(environment.apiHost + `users/${userId}`);
  }

  updateProfile(profile: UserProfileDto): Observable<UserProfileDto> {
    return this.http.put<UserProfileDto>(environment.apiHost + 'profile', profile);
  }

  getProfilePosts(page: number, pageSize: number): Observable<PagedResults<ProfilePost>> {
    return this.http.get<PagedResults<ProfilePost>>(environment.apiHost + 'profile/posts', {
      params: { page, pageSize }
    });
  }
  getUsersProfilePosts(page: number, pageSize: number, userId: number): Observable<PagedResults<ProfilePost>> {
    return this.http.get<PagedResults<ProfilePost>>(environment.apiHost + `profile/posts/${userId}`, {
      params: { page, pageSize }
    });
  }

  getAuthorsRecentTours(userId: number): Observable<Tour[]> {
    return this.http.get<Tour[]>(environment.apiHost + `recent-tours/author/${userId}`, {
      params: { limit: 4 }
    });
  }

  getTouristsRecentTours(userId: number): Observable<RecentTourExecution[]> {
    return this.http.get<any[]>(environment.apiHost + `recent-tours/tourist/${userId}`, {
      params: { limit: 4 }
    }).pipe(map((items: any[]) => (items || []).map(i => {
      const imageRaw = i?.firstKeyPoint?.imagePath ?? '';
      let imageUrl: string | null = null;
      if (imageRaw) {
        let s = String(imageRaw).trim();
        try {
          const parsed = JSON.parse(s);
          if (parsed && (parsed.url || parsed.image_url)) {
            s = parsed.url || parsed.image_url;
          }
        } catch (_) {
        }
        s = s.replace(/^\{"url":\"?/, '').replace(/\"?\}$/, '').replace(/^\"|\"$/g, '').trim();
        if (s) imageUrl = s;
      }
      const out: RecentTourExecution = Object.assign({}, i, { imageUrl });
      return out;
    })));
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

  getPublicTour(id: number) {
    return this.http.get<any>(environment.apiHost + `public/tours/${id}`);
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
  
  getFollowers(userId: number): Observable<UserProfileDto[]> {
      return this.http.get<UserProfileDto[]>(environment.apiHost + `following/profiles-followers/${userId}`);
  }

  getFollowing(userId: number): Observable<UserProfileDto[]> {
      return this.http.get<UserProfileDto[]>(environment.apiHost + `following/profiles-following/${userId}`);
  }

 
  getFollowingUsers(userId: number): Observable<UserDto[]> {
    return this.http.get<UserDto[]>(environment.apiHost + `following/following/${userId}`);
  }

  getAllAchievements(): Observable<Achievement[]> {
    return this.http.get<Achievement[]>(environment.apiHost + 'achievements');
  }

  getTouristAchievements(): Observable<Achievement[]> {
    return this.getAllAchievements().pipe(
      map(list => (list || []).filter(a => {
        const roles = (a as any).userRole ?? (a as any).role ?? [];
        if (!Array.isArray(roles)) return false;
        const rs = roles.map((r: any) => String(r).toLowerCase());
        return rs.includes('tourist') || rs.includes('2');
      }))
    );
  }

  getAuthorAchievements(): Observable<Achievement[]> {
    return this.getAllAchievements().pipe(
      map(list => (list || []).filter(a => {
        const roles = (a as any).userRole ?? (a as any).role ?? [];
        if (!Array.isArray(roles)) return false;
        const rs = roles.map((r: any) => String(r).toLowerCase());
        return rs.includes('author') || rs.includes('1');
      }))
    );
  }

  getUsersAchievements(userId: number): Observable<Achievement[]> {
    return this.http.get<Achievement[]>(environment.apiHost + `profile/${userId}/achievements`);
  }

  searchResources(query: string, type: number): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiHost}community/clubs/1/posts/search-resources`, {
        params: { query, type }
    });
  }

  searchUsers(query: string): Observable<UserDto[]> {
    return this.http.get<UserDto[]>(`${environment.apiHost}users/search`, {
      params: { query, limit: '10' }
    });
  }

  // Club Management Methods

  changeClubStatus(clubId: number, status: 'Active' | 'Closed'): Observable<Club> {
    const body: ChangeStatusRequest = { status };
    return this.http.patch<Club>(`${environment.apiHost}tourist/clubs/${clubId}/status`, body);
  }

  getClubMembers(clubId: number): Observable<ClubMember[]> {
    return this.http.get<ClubMember[]>(`${environment.apiHost}tourist/clubs/${clubId}/members`);
  }

  inviteMember(clubId: number, username: string): Observable<ClubMember> {
    const body: InviteMemberRequest = { username };
    return this.http.post<ClubMember>(`${environment.apiHost}tourist/clubs/${clubId}/members`, body);
  }

  removeMember(clubId: number, memberId: number): Observable<void> {
    return this.http.delete<void>(`${environment.apiHost}tourist/clubs/${clubId}/members/${memberId}`);
  }
  // Membership Request Methods 

sendMembershipRequest(clubId: number): Observable<ClubMembershipRequest> {
  return this.http.post<ClubMembershipRequest>(`${environment.apiHost}community/membership-requests/${clubId}`, {});
}

withdrawMembershipRequest(requestId: number): Observable<void> {
  return this.http.delete<void>(`${environment.apiHost}community/membership-requests/${requestId}/withdraw`);
}

getPendingRequests(clubId: number): Observable<ClubMembershipRequest[]> {
  return this.http.get<ClubMembershipRequest[]>(`${environment.apiHost}community/membership-requests/club/${clubId}`);
}

acceptMembershipRequest(requestId: number): Observable<void> {
  return this.http.post<void>(`${environment.apiHost}community/membership-requests/${requestId}/accept`, {});
}

rejectMembershipRequest(requestId: number): Observable<void> {
  return this.http.post<void>(`${environment.apiHost}community/membership-requests/${requestId}/reject`, {});
}

}
