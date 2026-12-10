<script setup lang="ts">
import { useId } from 'vue';
const artworkId = useId();
</script>

<template>
  <div class="corporate-abstract-artwork" aria-hidden="true">
    <svg viewBox="0 0 720 560" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false">
      <defs>
        <linearGradient  :id="`${artworkId}-orbit`" x1="80" y1="50" x2="640" y2="520" gradientUnits="userSpaceOnUse">
          <stop stop-color="var(--arna-public-accent)"/>
          <stop offset=".52" stop-color="var(--arna-public-accent)"/>
          <stop offset="1" stop-color="var(--arna-public-action)"/>
        </linearGradient>
        <radialGradient  :id="`${artworkId}-core`" cx="0" cy="0" r="1" gradientTransform="matrix(220 180 -180 220 380 260)" gradientUnits="userSpaceOnUse">
          <stop stop-color="var(--arna-public-accent)" stop-opacity=".9"/>
          <stop offset="1" stop-color="var(--arna-public-accent)" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <circle cx="390" cy="275" r="206" :fill="`url(#${artworkId}-core)`"/>
      <circle cx="390" cy="275" r="188" :stroke="`url(#${artworkId}-orbit)`" stroke-opacity=".55"/>
      <ellipse cx="390" cy="275" rx="280" ry="104" transform="rotate(-31 390 275)" :stroke="`url(#${artworkId}-orbit)`" stroke-width="1.5"/>
      <ellipse cx="390" cy="275" rx="280" ry="104" transform="rotate(48 390 275)" :stroke="`url(#${artworkId}-orbit)`" stroke-opacity=".55"/>
      <path d="M390 54 530 136 570 300 462 464 285 492 150 365 168 188 280 84 390 54Z" :stroke="`url(#${artworkId}-orbit)`" stroke-opacity=".7" stroke-width="1.5"/>
      <path d="m168 188 222 87 180-139M150 365l240-90 72 189M280 84l110 191 180 25" :stroke="`url(#${artworkId}-orbit)`" stroke-opacity=".42"/>
      <circle cx="390" cy="275" r="11" fill="var(--arna-public-accent)"/>
      <circle cx="168" cy="188" r="5" fill="var(--arna-public-accent)"/>
      <circle cx="570" cy="300" r="5" fill="var(--arna-public-accent)"/>
      <circle cx="285" cy="492" r="5" fill="var(--arna-public-accent)"/>
      <path d="M70 90h120M130 50v80M560 450h90M605 405v90" :stroke="`url(#${artworkId}-orbit)`" stroke-opacity=".45"/>
      <path d="M70 430h105M122 378v104M540 90h105M592 38v104" :stroke="`url(#${artworkId}-orbit)`" stroke-opacity=".28"/>
      <g fill="var(--arna-public-accent)" fill-opacity=".55"><circle cx="92" cy="250" r="2"/><circle cx="625" cy="210" r="2"/><circle cx="490" cy="510" r="2"/><circle cx="250" cy="35" r="2"/></g>
    </svg>
  </div>
</template>

<style scoped>
.corporate-abstract-artwork{position:absolute;inset:0;overflow:hidden;pointer-events:none;opacity:.92}
.corporate-abstract-artwork svg{position:absolute;width:min(66vw,48rem);height:auto;inset-block-start:50%;inset-inline-end:-7%;transform:translateY(-50%)}
@media(max-width:760px){.corporate-abstract-artwork{opacity:.34}.corporate-abstract-artwork svg{width:105vw;inset-inline-end:-30%;inset-block-start:56%}}
@media(prefers-reduced-motion:no-preference){.corporate-abstract-artwork svg{animation:arna-orbit-drift 32s ease-in-out infinite alternate}}
@keyframes arna-orbit-drift{from{transform:translateY(-50%) rotate(-3deg)}to{transform:translateY(-50%) rotate(3deg)}}
@media(prefers-reduced-motion:reduce){.corporate-abstract-artwork svg{animation:none}}
</style>
