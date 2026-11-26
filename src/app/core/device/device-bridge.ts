/**
 * Bluetooth medical-device bridge (01 §10, 02 §9). The UI only shows connection state and an
 * optional "Read from device" action; real protocols are a Capacitor-phase follow-up.
 */
import { InjectionToken, signal, type Provider, type Signal } from '@angular/core';
import type { VitalKey } from '@contracts';

export type DeviceStatus = 'disconnected' | 'connecting' | 'connected';

export abstract class DeviceBridge {
  abstract readonly status: Signal<DeviceStatus>;
  abstract connect(): Promise<void>;
  abstract disconnect(): Promise<void>;
  abstract read(kind: VitalKey): Promise<number>;
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));
const PLAUSIBLE: Readonly<Record<VitalKey, [number, number]>> = {
  bpLow: [70, 90],
  bpHigh: [110, 140],
  sugarMgdl: [85, 160],
  temperatureF: [97, 99.5],
  spo2: [95, 99],
  pulseBpm: [65, 95],
  hemoglobin: [10, 14],
};

/** Default bridge: simulated connection and plausible readings after 600 ms. */
export class MockDeviceBridge extends DeviceBridge {
  private readonly state = signal<DeviceStatus>('disconnected');
  readonly status = this.state.asReadonly();

  async connect(): Promise<void> {
    this.state.set('connecting');
    await delay(600);
    this.state.set('connected');
  }
  async disconnect(): Promise<void> {
    this.state.set('disconnected');
  }
  async read(kind: VitalKey): Promise<number> {
    await delay(600);
    const [min, max] = PLAUSIBLE[kind];
    const value = min + Math.random() * (max - min);
    return kind === 'temperatureF' || kind === 'hemoglobin' || kind === 'sugarMgdl'
      ? Math.round(value * 10) / 10
      : Math.round(value);
  }
}

/** Placeholder for the native BLE plugin (Capacitor phase). */
export class BleDeviceBridge extends DeviceBridge {
  readonly status = signal<DeviceStatus>('disconnected').asReadonly();
  connect(): Promise<void> {
    return Promise.reject(
      new Error('NotImplemented: native BLE bridge is a Capacitor-phase follow-up'),
    );
  }
  disconnect(): Promise<void> {
    return Promise.resolve();
  }
  read(): Promise<number> {
    return Promise.reject(new Error('NotImplemented'));
  }
}

export const DEVICE_BRIDGE_KIND = new InjectionToken<'mock' | 'ble'>('DEVICE_BRIDGE_KIND');

export function provideDeviceBridge(kind: 'mock' | 'ble'): Provider {
  return {
    provide: DeviceBridge,
    useFactory: () => (kind === 'ble' ? new BleDeviceBridge() : new MockDeviceBridge()),
  };
}
