/**
 * Bluetooth medical-device bridge (01 §10). The UI only shows connection state and an optional
 * "Read from device" action. The native BLE protocol is a follow-up: until it is implemented the
 * bridge never connects, so Bluetooth shows "not connected" and vitals are typed in by hand.
 */
import { signal, type Provider, type Signal } from '@angular/core';
import type { VitalKey } from '@contracts';

export type DeviceStatus = 'disconnected' | 'connecting' | 'connected';

export abstract class DeviceBridge {
  abstract readonly status: Signal<DeviceStatus>;
  abstract connect(): Promise<void>;
  abstract disconnect(): Promise<void>;
  abstract read(kind: VitalKey): Promise<number>;
}

/** Placeholder for the native BLE plugin (Capacitor). */
export class BleDeviceBridge extends DeviceBridge {
  readonly status = signal<DeviceStatus>('disconnected').asReadonly();
  connect(): Promise<void> {
    return Promise.reject(new Error('NotImplemented: native BLE bridge is a Capacitor follow-up'));
  }
  disconnect(): Promise<void> {
    return Promise.resolve();
  }
  read(): Promise<number> {
    return Promise.reject(new Error('NotImplemented'));
  }
}

export function provideDeviceBridge(): Provider {
  return { provide: DeviceBridge, useClass: BleDeviceBridge };
}
