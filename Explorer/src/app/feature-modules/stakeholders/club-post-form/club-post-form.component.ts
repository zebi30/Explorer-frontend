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
  filteredResources: any[] = [];
  isLoading: boolean = false;

  constructor(
    private stakeholdersService: StakeholdersService,
    private authService: AuthService
  ) {
    this.clubPostForm = new FormGroup({
      text: new FormControl('', [Validators.required, Validators.maxLength(280)]),
      resourceId: new FormControl(null),
      resourceType: new FormControl(null),
      resourceSearchField: new FormControl('') 
    });
  }

  ngOnInit(): void {
    this.authService.user$.subscribe(user => {
      this.user = user;
    });

    this.clubPostForm.get('resourceType')?.valueChanges.subscribe(() => {
      this.filteredResources = [];
      this.clubPostForm.patchValue({ resourceId: null, resourceSearchField: '' }, { emitEvent: false });
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['post'] && this.post) {
      this.clubPostForm.patchValue({
        text: this.post.text,
        resourceId: this.post.resourceId,
        resourceType: this.post.resourceType,
        resourceSearchField: this.post.resourceId ? `Linked Resource ID: ${this.post.resourceId}` : ''
      });
    }
  }

  savePost(): void {
    if (this.clubPostForm.valid) {
      const currentTime = new Date();
      const formVal = this.clubPostForm.value;

      const postData: ClubPost = {
        id: this.shouldEdit ? this.post!.id : undefined,
        authorId: this.user.id,
        clubId: this.clubId,
        text: formVal.text || '',
        resourceId: formVal.resourceId, 
        resourceType: formVal.resourceType,
        createdAt: this.shouldEdit ? this.post!.createdAt : currentTime,
        updatedAt: this.shouldEdit ? currentTime : undefined
      };

      const request = this.shouldEdit 
        ? this.stakeholdersService.updateClubPost(this.clubId, postData.id!, postData)
        : this.stakeholdersService.createClubPost(this.clubId, postData);

      request.subscribe({
        next: () => {
          this.postUpdated.emit();
          this.clubPostForm.reset();
        },
        error: (err) => console.error('Error saving post:', err)
      });
    }
  }

  onCancel(): void {
    this.cancelEdit.emit();
    this.clubPostForm.reset();
  }

  onSearch(event: any): void {
    const query = event.target.value;
    const type = this.clubPostForm.value.resourceType;

    if (!query || query.length < 2 || type === null) {
        this.filteredResources = [];
        return;
    }

    this.isLoading = true;
    this.stakeholdersService.searchResources(query, type).subscribe(res => {
        this.filteredResources = res.map(item => {
            if (item.image && !item.image.startsWith('http')) {
                item.image = 'http://localhost:5000/images/' + item.image;
            }
            return item;
        });
        this.isLoading = false;
    });
  }

  selectResource(resource: any): void {
    if (resource) {
      this.clubPostForm.patchValue({
        resourceId: resource.id,
        resourceSearchField: resource.name
      }, { emitEvent: false });
    }
  }

  displayResourceName(res: any): string {
    return res && res.name ? res.name : (res || '');
  }
}