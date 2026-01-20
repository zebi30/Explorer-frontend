import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { StakeholdersService } from '../stakeholders.service';
import { UserProfileDto } from '../model/user-profile.model';

@Component({
  selector: 'xp-user-follows',
  templateUrl: './user-follows.component.html',
  styleUrls: ['./user-follows.component.css']
})
export class UserFollowsComponent implements OnInit {
  users: UserProfileDto[] = [];
  title: string = '';
  userId: number;

  constructor(
    private route: ActivatedRoute,
    private service: StakeholdersService,
    private router: Router
  ) { }

  ngOnInit(): void {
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
    this.router.navigate(['/user-profile', id]);
  }
}