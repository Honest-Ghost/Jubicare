/** SH-03 My Profile (read-only): fields differ by role (doctor adds Degree + Registration No). */
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ROLE_LABELS } from '@contracts';
import { AuthStore } from '@core/auth/auth.store';
import { EmptyStateComponent } from '@shared/ui/states.component';
import { ProfileCardComponent, type ProfileLine } from '@shared/ui/profile-card.component';

@Component({
  selector: 'app-profile',
  imports: [ProfileCardComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (profile(); as p) {
      <app-profile-card
        [name]="p.fullName"
        [subtitle]="roleLabel()"
        [imageUrl]="p.profileImageUrl"
        [lines]="lines()"
      />
    } @else {
      <app-empty-state title="Profile unavailable" hint="Please sign in again." />
    }
  `,
})
export class ProfileComponent {
  private readonly auth = inject(AuthStore);
  protected readonly profile = computed(() => this.auth.me()?.profile ?? null);
  protected readonly roleLabel = computed(() => ROLE_LABELS[this.auth.role() ?? 'COUNSELLOR']);
  protected readonly lines = computed<ProfileLine[]>(() => {
    const p = this.profile();
    if (!p) return [];
    const doctorLines =
      this.auth.role() === 'DOCTOR'
        ? [
            { label: 'Degree', value: p.degree },
            { label: 'Registration No', value: p.registrationNo },
          ]
        : [];
    return [
      { label: 'Contact Number', value: p.contactNo },
      ...doctorLines,
      { label: 'Address', value: p.address },
    ];
  });
}
