import { Component, OnInit } from '@angular/core';
import { UserService } from 'src/app/feature-modules/stakeholders/user.service';
import { CreateUserDto, UserDto } from 'src/app/feature-modules/stakeholders/user-model';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';

@Component({
  selector: 'app-users-list',
  templateUrl: './users-list.component.html',
  styleUrls: ['./users-list.component.css']
})
export class UsersListComponent implements OnInit {

  users: UserDto[] = [];
  createForm: FormGroup;
  loading = false;
  errorMessage = '';

  constructor(private userService: UserService, private fb: FormBuilder) {
    this.createForm = this.fb.group({
      username: ['', Validators.required],
      password: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      name: ['', Validators.required],
      surname: ['', Validators.required],
      role: ['', Validators.required],
      isActive: [true]
    });
  }

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.userService.getAllUsers().subscribe({
      next: (users: UserDto[]) => this.users = users,
      error: () => this.errorMessage = 'Greška pri učitavanju korisnika'
    });
  }

  createUser(): void {
    if (this.createForm.invalid) return;

    const dto: CreateUserDto = this.createForm.value;

    this.userService.createUser(dto).subscribe({
      next: (user: UserDto) => {
        this.users.push(user);
        this.createForm.reset({ role: 'Author', isActive: true });
      },
      error: () => this.errorMessage = 'Greška pri kreiranju korisnika'
    });
  }

  blockUser(user: UserDto): void {
    this.userService.blockUser(user.id).subscribe({
      next: () => {
        user.isActive = false;
        console.log('Korisnik uspešno blokiran');
      },
      error: (error) => {
        console.error('Greška pri blokiranju korisnika:', error);
        this.errorMessage = `Greška pri blokiranju korisnika: ${error.error?.message || error.message || 'Nepoznata greška'}`;
      }
    });
  }
}
