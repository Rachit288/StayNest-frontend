export interface User {
    _id: string;
    username: string;
    email: string;
}

export interface Listing {
    _id: string;
    title: string;
    description: string;
    image: { url: string; filename: string };
    gallery: { url: string; filename: string }[];
    price: number;
    location: string;
    country: string;
    reviews: any[]; // We can refine this later
    averageRating: number;
    totalReviews: number;
    owner: User;
    geometry: {
        type: string;
        coordinates: [number, number]; // [longitude, latitude]
    };
    category: string;
    maxGuests: number;
    amenities: string[];
}

export interface Booking {
  _id: string;
  listing: Listing; // Populated listing object
  user: User | string; // User object if populated, otherwise ID string
  startDate: string; // ISO Date String coming from DB
  endDate: string;   // ISO Date String
  guestCount: number;
  totalPrice: number;
  status: 'pending' | 'confirmed' | 'cancelled';
  paymentIntentId?: string; // Optional, might not exist for old/manual bookings
  createdAt: string;
  updatedAt: string;
}