export interface SavedTrip {
  id: string;
  name: string;
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  budget?: number;
  luggageType: string;
  activities: string[];
  createdAt: string;
  updatedAt: string;
}
