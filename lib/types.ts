export interface ParkingSession {
  id: string;
  parkingLotId: string;
  plateNumber: string;
  entryTime: string;
  exitTime: string | null;
  rateAtEntry: number;
  totalCharge: number | null;
  status: 'ACTIVE' | 'COMPLETED' | 'DISPUTED' | 'CANCELLED';
  paymentStatus: 'NA' | 'PENDING' | 'PAID' | 'FAILED' | null;
  razorpayPaymentId: string | null;
  note: string | null;
  vehicleType?: 'CAR' | 'BIKE' | null;
  location?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  customerEmail?: string | null;
  customerAddress?: string | null;
  parkingLotName?: string | null;
}

export interface ParkingLot {
  id: string;
  name: string;
  location: string;
  parkingArea?: string;
  totalSlots: number;
  carSlots: number;
  bikeSlots: number;
  occupiedSlots: number;
  carOccupied?: number;
  bikeOccupied?: number;
  hourlyRate: number;
  carRate: number;
  bikeRate: number;
  bufferMinutes: number;
  gracePeriod: number;
  ownerId?: string | null;
  sessions?: ParkingSession[];
  lastHeartbeat?: string;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string | null;
  profilePicture?: string | null;
  createdAt?: string;
}

export interface CustomerBooking {
  id: string;
  customerId: string;
  parkingLotId: string;
  vehiclePlate: string;
  parkingArea?: string;
  vehicleType: 'CAR' | 'BIKE';
  entryTime: string;
  exitTime: string | null;
  fromTime?: string;
  toTime?: string;
  advancePayment?: number;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
  razorpaySignature?: string | null;
  duration: number;
  totalCharge: number;
  status: 'PENDING' | 'BOOKED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  createdAt?: string;
  parkingLotName?: string; // For UI display
  parkingLotLocation?: string; // For UI display
  latitude?: number;
  longitude?: number;
}

export interface ActionResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  redirectTo?: string;
}
