const HISTORY_KEY = 'parking_availability_history';
const MAX_HISTORY_POINTS = 50;

interface HistoryRecord {
  timestamp: number;
  slots: number;
}

interface HistoryData {
  [parkingId: string]: HistoryRecord[];
}

interface TrendResult {
  trend: 'increasing' | 'decreasing' | 'stable';
  label: string;
  delta: number;
}

export const historyService = {
  /**
   * Loads history from localStorage
   */
  loadHistory(): HistoryData {
    if (typeof window === 'undefined') return {};
    try {
      const stored = localStorage.getItem(HISTORY_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch (e) {
      console.error('Error loading history:', e);
      return {};
    }
  },

  /**
   * Saves history to localStorage
   */
  saveHistory(history: HistoryData): void {
    if (typeof window === 'undefined') return;
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch (e) {
      console.error('Error saving history:', e);
    }
  },

  /**
   * Adds a new record for a parking location
   */
  addRecord(parkingId: string, slots: number): HistoryRecord[] {
    const history = this.loadHistory();
    const now = Date.now();

    if (!history[parkingId]) {
      history[parkingId] = [];
    }

    // Add new point
    history[parkingId].push({ timestamp: now, slots });

    // Keep only the most recent points
    if (history[parkingId].length > MAX_HISTORY_POINTS) {
      history[parkingId] = history[parkingId].slice(-MAX_HISTORY_POINTS);
    }

    this.saveHistory(history);
    return history[parkingId];
  },

  /**
   * Calculates trend for a specific parking
   * Returns: { trend: 'increasing' | 'decreasing' | 'stable', label: string, delta: number }
   */
  calculateTrend(parkingId: string): TrendResult {
    const history = this.loadHistory();
    const records = history[parkingId] || [];

    if (records.length < 2) {
      return { trend: 'stable', label: 'Stable', delta: 0 };
    }

    // Use up to last 5 points for immediate trend
    const recent = records.slice(-5);
    const first = recent[0];
    const last = recent[recent.length - 1];
    
    // Slots per minute change (approx)
    const timeFrameMinutes = (last.timestamp - first.timestamp) / 60000 || 1;
    const delta = (last.slots - first.slots) / timeFrameMinutes;

    let trend: 'increasing' | 'decreasing' | 'stable' = 'stable';
    let label = 'Stable';

    if (delta > 0.5) {
      trend = 'increasing';
      label = 'Likely Available Soon';
    } else if (delta < -1.5) {
      trend = 'decreasing';
      label = 'Filling Fast';
    } else if (last.slots <= 2) {
      // Check if it's been near zero for a while
      const allLow = recent.every(r => r.slots <= 5);
      if (allLow) {
        trend = 'stable';
        label = 'Usually Full';
      }
    }

    return { trend, label, delta };
  }
};
