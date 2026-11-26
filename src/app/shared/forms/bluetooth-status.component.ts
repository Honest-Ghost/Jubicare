/** Bluetooth device bridge status (CO-02): red "Bluetooth is not connected" until connected. */
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { LucideBluetooth, LucideBluetoothConnected, LucideDynamicIcon } from '@lucide/angular';
import { DeviceBridge } from '@core/device/device-bridge';

@Component({
  selector: 'app-bluetooth-status',
  imports: [MatButtonModule, LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button
      type="button"
      class="inline-flex items-center gap-1 rounded-full px-2 py-1 text-sm font-medium"
      [class]="bridge.status() === 'connected' ? 'text-success' : 'text-danger'"
      [attr.aria-label]="
        bridge.status() === 'connected'
          ? 'Bluetooth connected. Tap to disconnect'
          : 'Connect Bluetooth device'
      "
      (click)="toggle()"
    >
      <svg [lucideIcon]="bridge.status() === 'connected' ? connectedIcon : icon" [size]="18"></svg>
      @switch (bridge.status()) {
        @case ('connected') {
          Connected
        }
        @case ('connecting') {
          Connecting…
        }
        @default {
          Bluetooth is not connected
        }
      }
    </button>
  `,
})
export class BluetoothStatusComponent {
  protected readonly bridge = inject(DeviceBridge);
  protected readonly icon = LucideBluetooth;
  protected readonly connectedIcon = LucideBluetoothConnected;

  protected toggle(): void {
    void (this.bridge.status() === 'connected'
      ? this.bridge.disconnect()
      : this.bridge.connect().catch(() => undefined));
  }
}
