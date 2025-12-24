import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { StakeholdersService } from '../stakeholders.service';
import { UserDto } from '../user-model';

@Component({
  selector: 'xp-user-profile',
  templateUrl: './user-profile.component.html',
  styleUrls: ['./user-profile.component.css']
})
export class UserProfileComponent implements OnInit {
  userId: number;
  isFollowing: boolean = false;
  followersCount: number = 0;
  followingCount: number = 0;

  constructor(private route: ActivatedRoute, private stakeholdersService: StakeholdersService) {}

  ngOnInit(): void {
    this.userId = Number(this.route.snapshot.paramMap.get('id'));
    
    if (this.userId) {
      this.loadData();
    }
  }

  loadData(): void {
    this.stakeholdersService.checkIfFollowing(this.userId).subscribe(res => {
        this.isFollowing = res;
    });

    this.stakeholdersService.getFollowersCount(this.userId).subscribe(count => this.followersCount = count);
    this.stakeholdersService.getFollowingCount(this.userId).subscribe(count => this.followingCount = count);
  }

  onFollow(): void {
    this.stakeholdersService.follow(this.userId).subscribe(() => {
      this.isFollowing = true;
      this.stakeholdersService.getFollowersCount(this.userId).subscribe(count => this.followersCount = count);
    });
  }

  onUnfollow(): void {
    this.stakeholdersService.unfollow(this.userId).subscribe(() => {
      this.isFollowing = false;
      this.stakeholdersService.getFollowersCount(this.userId).subscribe(count => this.followersCount = count);
    });
  }

}