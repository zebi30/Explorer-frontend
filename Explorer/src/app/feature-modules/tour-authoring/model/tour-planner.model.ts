export interface TourPlannerItem {
  id: number;
  userId: number;
  tourId: number;
  startDate: string;
  endDate: string;
}

export interface PlannerTour {
  tourId: number;
  name: string;
  price: number;
}
