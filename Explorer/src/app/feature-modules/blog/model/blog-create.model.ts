import { BlogStatus } from "./blog-status.enum";

export interface BlogCreate {
  title: string;
  description: string;
  status: BlogStatus;
}