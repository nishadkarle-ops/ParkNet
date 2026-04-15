import { getAllConfirmParkings } from '@/app/actions/explore';

const CACHE_KEY = 'parking_data_cache';
const CACHE_TTL = 15 * 60 * 1000; // 15 minutes

export interface ParkingData {
  id: number | string;
  name: string;
  location: string;
  totalSlots: number;
  carSlots?: number;
  bikeSlots?: number;
  availableSlots: number;
  availableCarSlots?: number;
  availableBikeSlots?: number;
  pricePerHour: number;
  carRate?: number;
  bikeRate?: number;
  reservationPrice?: number;
  status: string;
}

interface CachedData {
  data: ParkingData[];
  timestamp: number;
}

interface FetchParkingsResponse {
  success: boolean;
  data?: ParkingData[] | null;
  fromCache?: boolean;
  isDemo?: boolean;
  timestamp?: string;
  isStale?: boolean;
  error?: string;
}

interface FetchParkingByIdResponse {
  success: boolean;
  data?: ParkingData;
  isStale?: boolean;
  error?: string;
}

const getCachedData = (): ParkingData[] | null => {
  if (typeof window === 'undefined') return null;
  const cached = localStorage.getItem(CACHE_KEY);
  if (!cached) return null;
  
  try {
    const { data, timestamp }: CachedData = JSON.parse(cached);
    if (Date.now() - timestamp > CACHE_TTL) {
      localStorage.removeItem(CACHE_KEY);
      return null;
    }
    return data;
  } catch (e) {
    return null;
  }
};

const setCachedData = (data: ParkingData[]): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(CACHE_KEY, JSON.stringify({
    data,
    timestamp: Date.now()
  }));
};

// Demo Mode Logic
const isDemoMode = (): boolean => {
  if (typeof window === 'undefined') return false;
  return localStorage.getItem('demo_mode') === 'true';
};

const generateDemoData = (originalData: ParkingData[] | null = null): ParkingData[] => {
  const baseData = originalData || [
    { id: 1, name: "City Center Plaza", location: "Downtown", totalSlots: 150, availableSlots: 45, pricePerHour: 5, status: "OPEN" },
    { id: 2, name: "North Station", location: "Midtown", totalSlots: 200, availableSlots: 12, pricePerHour: 4, status: "OPEN" },
    { id: 3, name: "West Gate Mall", location: "Westside", totalSlots: 300, availableSlots: 0, pricePerHour: 3, status: "FULL" },
    { id: 4, name: "Harbor View", location: "Waterfront", totalSlots: 100, availableSlots: 88, pricePerHour: 8, status: "OPEN" }
  ];

  return baseData.map(p => {
    // Randomly change slots by +/- 1 or 2
    const change = Math.floor(Math.random() * 5) - 2;
    let newSlots = Math.max(0, Math.min(p.totalSlots, (p.availableSlots || 0) + change));
    return { 
      ...p, 
      availableSlots: newSlots, 
      status: newSlots > 0 ? "OPEN" : "FULL" 
    };
  });
};

export async function fetchParkings(): Promise<FetchParkingsResponse> {
  // If Demo Mode is ON, return fake data
  if (isDemoMode()) {
    const cached = getCachedData() || generateDemoData();
    const demoData = generateDemoData(cached);
    setCachedData(demoData);
    return { success: true, data: demoData, fromCache: false, isDemo: true };
  }

  try {
    const result = await getAllConfirmParkings();

    if (!result.success || !result.data) throw new Error(result.error || 'Failed to fetch');
    
    // cast ID to string/number as needed, server returns string UUIDs usually, but interface says number|string
    const data: ParkingData[] = result.data.map(p => ({
        ...p,
        id: p.id,
        availableSlots: (p.availableCarSlots || 0) + (p.availableBikeSlots || 0),
        pricePerHour: p.carRate || 0
    })) as ParkingData[];

    setCachedData(data);
    return { success: true, data, timestamp: new Date().toISOString() };
  } catch (error) {
    const cached = getCachedData();
    if (cached) {
      return { success: true, data: cached, isStale: true, error: (error as Error).message };
    }
    return { success: false, error: (error as Error).message, data: null };
  }
}

export async function fetchParkingById(id: string | number): Promise<FetchParkingByIdResponse> {
  if (isDemoMode()) {
    const all = getCachedData() || generateDemoData();
    const p = all.find(item => item.id.toString() === id.toString());
    return p ? { success: true, data: p } : { success: false, error: "Not found" };
  }

  try {
    // Reuse getAllConfirmParkings for consistency and cache updating
    // Or we could make a specific server action. For now, fetch all is fine as it updates cache.
    const result = await getAllConfirmParkings();
    if (!result.success || !result.data) throw new Error(result.error || 'Failed to fetch');

    const data = result.data.find(p => p.id.toString() === id.toString());
    
    if (!data) throw new Error('Parking lot not found');

    const mappedData: ParkingData = {
        ...data,
        id: data.id,
        availableSlots: (data.availableCarSlots || 0) + (data.availableBikeSlots || 0),
        pricePerHour: data.carRate || 0
    } as any;

    return { success: true, data: mappedData };
  } catch (error) {
    const cached = getCachedData();
    const p = cached?.find(item => item.id.toString() === id.toString());
    if (p) return { success: true, data: p, isStale: true };
    return { success: false, error: (error as Error).message };
  }
}
