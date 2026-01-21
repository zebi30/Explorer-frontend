import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { StakeholdersService } from '../stakeholders.service';
import { UserProfileDto } from '../model/user-profile.model';
import { Location } from '@angular/common';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';

@Component({
  selector: 'xp-user-follows',
  templateUrl: './user-follows.component.html',
  styleUrls: ['./user-follows.component.css']
})
export class UserFollowsComponent implements OnInit {
  users: UserProfileDto[] = [];
  title: string = '';
  userId: number;
  loggedInUserId: number;

  constructor(
    private route: ActivatedRoute,
    private service: StakeholdersService,
    private authService: AuthService,
    private router: Router,
    private location: Location
  ) { }

  ngOnInit(): void {
    this.authService.user$.subscribe(user => {
      if (user) {
        this.loggedInUserId = user.id;
      }
    }); 

    this.userId = Number(this.route.snapshot.paramMap.get('id'));

    this.route.queryParams.subscribe(params => {
      if (params['tab'] === 'following') {
        this.title = 'Following';
        this.loadFollowing();
      } else {
        this.title = 'Followers';
        this.loadFollowers();
      }
    });
  }

  loadFollowers(): void {
    this.service.getFollowers(this.userId).subscribe(res => this.users = res);
  }

  loadFollowing(): void {
    this.service.getFollowing(this.userId).subscribe(res => this.users = res);
  }

  onToggleFollow(targetId: number, isFollowed: boolean): void {
    const request = isFollowed ? this.service.unfollow(targetId) : this.service.follow(targetId);
    request.subscribe(() => {
      if (this.title === 'Following') this.loadFollowing();
      else this.loadFollowers();
    });
  }

  goToProfile(id: number): void {
    if (id === this.loggedInUserId) {
      this.router.navigate(['/profile']);
    } else {
      this.router.navigate(['/user-profile', id]);
    }
  }

  goBack(): void {
    this.location.back();
  }
}