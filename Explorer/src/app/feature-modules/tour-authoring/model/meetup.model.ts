export interface Meetup {
  id?: number; 
  name: string;
  description: string;
  eventDate: Date;
  latitude: number;
  longitude: number;
  creatorId: number;
  lastModified: Date;
}
