/**
 * Original flat illustration: a Mobile Medical Unit on a village road (hills, huts, trees,
 * sunrise). Pure SVG, decorative only (aria-hidden by the parent). Colours sit on the
 * navy story panel; the van gently bobs unless the user prefers reduced motion.
 */
import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-village-scene',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block', '[class.fill]': 'fill()' },
  styles: `
    svg {
      display: block;
      width: 100%;
      height: auto;
    }
    /* fill: stretch to the parent's height, cropping sky (top) — never the road or the van. */
    :host(.fill),
    :host(.fill) svg {
      height: 100%;
    }
    .van {
      animation: bob 2.4s ease-in-out infinite;
      transform-origin: center;
    }
    .wheel {
      animation: spin 1.2s linear infinite;
      transform-box: fill-box;
      transform-origin: center;
    }
    @keyframes bob {
      50% {
        transform: translateY(-1.5px);
      }
    }
    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .van,
      .wheel {
        animation: none;
      }
    }
  `,
  template: `
    <svg
      viewBox="0 0 640 260"
      focusable="false"
      [attr.preserveAspectRatio]="fill() ? 'xMidYMax slice' : 'xMidYMid meet'"
    >
      <!-- sunrise: drawn first so the (opaque) hills cover its lower half -->
      <circle cx="520" cy="146" r="20" fill="#F6B940" />
      <!-- far hills -->
      <path
        d="M0 170 C80 120 150 130 220 150 S360 110 440 135 S580 120 640 140 V260 H0Z"
        fill="#15427A"
      />
      <!-- near hills -->
      <path
        d="M0 195 C90 165 170 175 260 185 S430 160 520 178 S600 182 640 175 V260 H0Z"
        fill="#1D5592"
      />
      <!-- fields -->
      <path d="M0 210 C160 196 300 200 640 205 V260 H0Z" fill="#2F8F6B" opacity="0.85" />
      <!-- trees -->
      <g fill="#1F7A5A">
        <circle cx="70" cy="178" r="16" />
        <rect x="67" y="190" width="6" height="18" fill="#5B3A1E" />
        <circle cx="100" cy="184" r="12" />
        <rect x="97" y="193" width="5" height="14" fill="#5B3A1E" />
        <circle cx="598" cy="176" r="15" />
        <rect x="595" y="188" width="6" height="18" fill="#5B3A1E" />
      </g>
      <!-- huts -->
      <g>
        <rect x="150" y="178" width="46" height="28" rx="2" fill="#F3E3C3" />
        <path d="M144 180 L173 158 L202 180Z" fill="#C0643B" />
        <rect x="167" y="190" width="12" height="16" fill="#8A5634" />
        <rect x="430" y="176" width="52" height="30" rx="2" fill="#F3E3C3" />
        <path d="M423 178 L456 154 L489 178Z" fill="#A9532F" />
        <rect x="449" y="188" width="13" height="18" fill="#8A5634" />
        <rect x="438" y="184" width="8" height="7" fill="#7FB6E0" />
      </g>
      <!-- road -->
      <path d="M0 236 C180 220 420 222 640 232 V260 H0Z" fill="#3A4A60" />
      <path
        d="M40 240 H90 M140 236 H190 M250 233 H300 M370 233 H420 M480 235 H530 M580 238 H620"
        stroke="#E8EEF6"
        stroke-width="3"
        stroke-linecap="round"
        opacity="0.7"
      />
      <!-- Mobile Medical Unit -->
      <g class="van">
        <rect x="262" y="176" width="120" height="44" rx="7" fill="#FFFFFF" />
        <path d="M382 186 H408 C414 186 418 189 421 194 L430 208 V220 H382Z" fill="#FFFFFF" />
        <path d="M388 192 H406 L414 205 H388Z" fill="#9CC9EE" />
        <rect x="262" y="206" width="168" height="5" fill="#E2554F" />
        <rect x="272" y="184" width="30" height="16" rx="3" fill="#9CC9EE" />
        <!-- red cross -->
        <rect x="330" y="183" width="22" height="22" rx="4" fill="#E2554F" />
        <rect x="338.5" y="187" width="5" height="14" rx="1" fill="#FFFFFF" />
        <rect x="334" y="191.5" width="14" height="5" rx="1" fill="#FFFFFF" />
        <circle cx="426" cy="198" r="2" fill="#F6B940" />
      </g>
      <g class="wheel">
        <circle cx="292" cy="222" r="10" fill="#1A2433" />
        <circle cx="292" cy="222" r="4" fill="#C9D3E0" />
        <rect x="291" y="213" width="2" height="18" fill="#C9D3E0" />
      </g>
      <g class="wheel">
        <circle cx="400" cy="222" r="10" fill="#1A2433" />
        <circle cx="400" cy="222" r="4" fill="#C9D3E0" />
        <rect x="399" y="213" width="2" height="18" fill="#C9D3E0" />
      </g>
    </svg>
  `,
})
export class VillageSceneComponent {
  /** Fill the parent's height (desktop story panel) instead of keeping its natural height. */
  readonly fill = input(false);
}
