import { registerPlugin } from '@capacitor/core';

export interface Watch {
  id: string;
  query: string;
  /** Högsta pris på Vinted (kr) – annonser över detta ignoreras */
  maxPrice?: number | null;
  /** Förväntat försäljningspris på Tradera (kr) – används för vinstuppskattning */
  sellPrice?: number | null;
  enabled: boolean;
}

export interface WatchHit {
  itemId: string;
  watchId: string;
  query: string;
  title: string;
  brand: string;
  size: string;
  url: string;
  photo: string;
  price?: number;
  sellPrice?: number;
  foundAt: number;
}

export interface WatchStatus {
  running: boolean;
  lastCheck: number;
  lastError: string | null;
  hits: WatchHit[];
  batteryOptimized: boolean;
}

interface WatchConfig {
  watches: Watch[];
  intervalSeconds: number;
}

export interface VintedWatcherPlugin {
  start(config: WatchConfig): Promise<WatchStatus>;
  update(config: WatchConfig): Promise<WatchStatus>;
  stop(): Promise<WatchStatus>;
  getStatus(): Promise<WatchStatus>;
  clearHits(): Promise<WatchStatus>;
  openBatterySettings(): Promise<void>;
}

/** Native i Android-appen (VintedWatcherPlugin.java). Finns inte i webbläsaren. */
export const VintedWatcher = registerPlugin<VintedWatcherPlugin>('VintedWatcher');
