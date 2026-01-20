export interface UserDto {
  id: number;
  username: string;
  email: string;
  name: string;
  surname: string;
  role: string;
  isActive: boolean;
  isFollowedByMe?: boolean;
}

export interface CreateUserDto {
  username: string;
  password: string;
  email: string;
  name: string;
  surname: string;
  role: string;
  isActive: boolean;
}
