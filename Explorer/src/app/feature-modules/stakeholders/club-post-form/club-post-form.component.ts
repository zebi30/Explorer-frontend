import { Component, EventEmitter, Input, OnChanges, OnInit, Output, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { ClubPost, ResourceType } from '../model/club-post.model';
import { StakeholdersService } from '../stakeholders.service';
import { AuthService } from 'src/app/infrastructure/auth/auth.service';
import { User } from 'src/app/infrastructure/auth/model/user.model';

@Component({
  selector: 'xp-club-post-form',
  templateUrl: './club-post-form.component.html',
  styleUrls: ['./club-post-form.component.css']
})
export class ClubPostFormComponent implements OnChanges, OnInit {
  @Input() clubId: number;
  @Input() post: ClubPost | null = null;
  @Input() shouldEdit: boolean = false;
  @Output() postUpdated = new EventEmitter<null>();
  @Output() cancelEdit = new EventEmitter<null>();

  clubPostForm: FormGroup;
  user: User;
  resourceTypes = [ResourceType.TOUR, ResourceType.BLOG];
  ResourceTypeEnum = ResourceType;

  constructor(
    private stakeholdersService: StakeholdersService,
    private authService: AuthService
  ) {
    this.clubPostForm = new FormGroup({
      text: new FormControl('', [Validators.required, Validators.maxLength(280)]),
      resourceId: new FormControl(null),
      resourceType: new FormControl(null)
    });
  }

  ngOnInit(): void {
    this.authService.user$.subscribe(user => {
      this.user = user;
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['post'] && this.post) {
      this.clubPostForm.patchValue(this.post);
    }
  }

  savePost(): void {
    if (this.clubPostForm.valid) {
      const currentTime = new Date();
      if (this.shouldEdit) {
        const updatedPost: ClubPost = {
          id: this.post!.id,
          authorId: this.user.id,
          clubId: this.clubId,
          text: this.clubPostForm.value.text || '',
          resourceId: this.clubPostForm.value.resourceId,
          resourceType: this.clubPostForm.value.resourceType,
          createdAt: this.post!.createdAt,
          updatedAt: currentTime
        };
        this.stakeholdersService.updateClubPost(this.clubId, updatedPost.id!, updatedPost).subscribe({
          next: () => {
            this.postUpdated.emit();
          },
          error: (err) => {
            console.error('Error updating club post:', err);
          }
        });
      } else {
        const newPost: ClubPost = {
          authorId: this.user.id,
          clubId: this.clubId,
          text: this.clubPostForm.value.text || '',
          resourceId: this.clubPostForm.value.resourceId,
          resourceType: this.clubPostForm.value.resourceType,
          createdAt: currentTime
        };
        console.log("Sending post object:", newPost);
        this.stakeholdersService.createClubPost(this.clubId, newPost).subscribe({
          next: () => {
            this.postUpdated.emit();
          },
          error: (err) => {
            console.error('Error creating club post:', err);
          }
        });
      }
    }
  }

  onCancel(): void {
    this.cancelEdit.emit();
    this.clubPostForm.reset();
  }
}
