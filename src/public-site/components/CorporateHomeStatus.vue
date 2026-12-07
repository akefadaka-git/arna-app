<script setup lang="ts">
import type { CorporateLocale } from '@/features/public-site/api';
defineProps<{ locale: CorporateLocale; loading: boolean; error: boolean; hasPage: boolean }>();
</script>

<template>
  <section v-if="loading" class="public-home-state public-home-state--loading" role="status" data-testid="corporate-home-loading">
    <span class="public-home-state__signal" aria-hidden="true"></span>
    {{ locale === 'am' ? 'ይዘት በመጫን ላይ…' : 'Loading published content…' }}
  </section>
  <section v-else-if="error" class="public-home-state public-home-state--message" role="alert" data-testid="corporate-home-error">
    <span class="public-home-state__eyebrow">{{ locale === 'am' ? 'ዓርና · ይፋዊ ድረ-ገጽ' : 'ARNA · OFFICIAL WEBSITE' }}</span>
    <h1>{{ locale === 'am' ? 'ዓርና' : 'ARNA' }}</h1>
    <p class="public-home-state__name">{{ locale === 'am' ? 'ማሌ ዓርና ስማርት ሲስተም' : 'Maale Arna Smart System' }}</p>
    <div class="public-home-state__rule" aria-hidden="true"></div>
    <p class="public-home-state__message">{{ locale === 'am' ? 'ይዘቱን ማምጣት አልተቻለም። እባክዎ ቆይተው ይሞክሩ።' : 'Published content could not be loaded. Please try again later.' }}</p>
  </section>
  <section v-else-if="!hasPage" class="public-home-state" role="status" data-testid="corporate-home-unpublished">
    <div class="public-home-state__ambient" aria-hidden="true">
      <span class="public-home-state__orbit public-home-state__orbit--one"></span>
      <span class="public-home-state__orbit public-home-state__orbit--two"></span>
      <span class="public-home-state__core"></span>
    </div>
    <div class="public-home-state__content">
      <span class="public-home-state__eyebrow">{{ locale === 'am' ? 'ዓርና · ይፋዊ ድረ-ገጽ' : 'ARNA · OFFICIAL CORPORATE WEBSITE' }}</span>
      <h1>{{ locale === 'am' ? 'ዓርና' : 'ARNA' }}</h1>
      <p class="public-home-state__name">{{ locale === 'am' ? 'ማሌ ዓርና ስማርት ሲስተም' : 'Maale Arna Smart System' }}</p>
      <div class="public-home-state__rule" aria-hidden="true"></div>
      <p class="public-home-state__message">{{ locale === 'am' ? 'ገና የታተመ ዋና ገጽ የለም። ይዘቱ በዓርና አስተዳደር ማዕከል ከተገመገመና ከታተመ በኋላ እዚህ ይታያል።' : 'No corporate homepage has been published yet. Content will appear here after it is reviewed and published in the ዓርና Administration.' }}</p>
      <span class="public-home-state__status"><span aria-hidden="true"></span>{{ locale === 'am' ? 'ይዘት ለህትመት በመጠባበቅ ላይ' : 'AWAITING APPROVED PUBLICATION' }}</span>
    </div>
    <span class="public-home-state__index" aria-hidden="true">ARNA / 01</span>
  </section>
</template>

<style scoped>
.public-home-state{position:relative;isolation:isolate;display:grid;place-items:center;min-height:clamp(28rem,65vh,48rem);margin:clamp(1.25rem,4vw,3.5rem) clamp(.25rem,1vw,.75rem);padding:clamp(2rem,6vw,5.5rem);overflow:hidden;border:1px solid var(--arna-public-brand-border);border-radius:clamp(1.25rem,3vw,2.25rem);background:radial-gradient(ellipse at 76% 30%,var(--arna-public-accent-wash),transparent 36%),radial-gradient(ellipse at 15% 90%,var(--arna-public-action-wash),transparent 42%),linear-gradient(135deg,var(--arna-public-surface),color-mix(in srgb,var(--arna-public-brand-anchor) 4%,var(--arna-public-page-surface)));box-shadow:0 24px 70px var(--arna-public-card-shadow)}
.public-home-state::before{position:absolute;inset:0;z-index:-1;content:"";opacity:.34;background-image:linear-gradient(var(--arna-public-brand-border) 1px,transparent 1px),linear-gradient(90deg,var(--arna-public-brand-border) 1px,transparent 1px);background-size:48px 48px;mask-image:linear-gradient(135deg,#000 0%,transparent 75%)}
.public-home-state__content{position:relative;z-index:2;width:min(100%,760px);text-align:center}
.public-home-state__eyebrow{display:inline-flex;align-items:center;gap:.65rem;color:var(--arna-public-action);font-size:.72rem;font-weight:var(--arna-font-weight-bold);letter-spacing:.16em;text-transform:uppercase}
.public-home-state__eyebrow::before,.public-home-state__eyebrow::after{width:1.6rem;height:1px;content:"";background:var(--arna-public-accent)}
.public-home-state h1{margin:1.2rem 0 .25rem;color:var(--arna-public-brand-anchor);font-size:clamp(4rem,12vw,8.5rem);font-weight:var(--arna-font-weight-bold);letter-spacing:-.055em;line-height:1.05}
.public-home-state__name{margin:.5rem 0 0;color:var(--arna-public-text-secondary);font-size:clamp(1rem,2.2vw,1.35rem);font-weight:var(--arna-font-weight-medium);letter-spacing:.015em}
.public-home-state__rule{width:clamp(4rem,12vw,7rem);height:3px;margin:2rem auto;border-radius:99px;background:linear-gradient(90deg,var(--arna-public-brand-anchor),var(--arna-public-action),var(--arna-public-accent))}
.public-home-state__message{max-width:42rem;margin:0 auto;color:var(--arna-public-text-primary);font-size:clamp(1rem,2vw,1.18rem);line-height:1.9}
.public-home-state__status{display:inline-flex;align-items:center;gap:.65rem;margin-top:2rem;padding:.65rem 1rem;border:1px solid var(--arna-public-border-strong);border-radius:999px;background:var(--arna-public-surface-overlay);color:var(--arna-public-text-secondary);font-size:.7rem;font-weight:var(--arna-font-weight-semibold);letter-spacing:.08em}
.public-home-state__status span,.public-home-state__signal{width:.5rem;height:.5rem;border-radius:50%;background:var(--arna-public-accent);box-shadow:0 0 0 4px var(--arna-public-accent-wash)}
.public-home-state__ambient{position:absolute;z-index:0;inset:0;pointer-events:none}
.public-home-state__orbit{position:absolute;top:50%;left:50%;width:min(62vw,34rem);aspect-ratio:1;border:1px solid var(--arna-public-brand-border);border-radius:50%;transform:translate(-50%,-50%) rotate(-28deg)}
.public-home-state__orbit--one{border-style:solid;box-shadow:inset 0 0 80px var(--arna-public-action-wash),0 0 70px var(--arna-public-action-wash)}
.public-home-state__orbit--two{width:min(78vw,43rem);border-color:var(--arna-public-accent-wash);transform:translate(-50%,-50%) rotate(38deg) scaleY(.58)}
.public-home-state__core{position:absolute;top:50%;left:50%;width:min(24vw,13rem);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,var(--arna-public-accent-wash),transparent 68%);filter:blur(12px);transform:translate(-50%,-50%)}
.public-home-state__index{position:absolute;right:clamp(1rem,3vw,2rem);bottom:clamp(1rem,3vw,2rem);color:var(--arna-public-text-secondary);font-size:.65rem;letter-spacing:.18em}
.public-home-state--message{min-height:25rem;text-align:center}
.public-home-state--loading{display:flex;align-items:center;gap:1rem;min-height:12rem;color:var(--arna-public-text-secondary);font-weight:var(--arna-font-weight-medium)}
.public-home-state__signal{animation:public-state-pulse 1.8s ease-in-out infinite}
@keyframes public-state-pulse{50%{opacity:.35;box-shadow:0 0 0 9px var(--arna-public-accent-wash)}}
@media(max-width:640px){.public-home-state{min-height:32rem;margin:1rem 0;padding:2rem 1.25rem}.public-home-state__orbit{width:90vw}.public-home-state__orbit--two{width:110vw}.public-home-state__status{font-size:.62rem;letter-spacing:.03em}}
@media(prefers-reduced-motion:reduce){.public-home-state__signal{animation:none}}
@media(forced-colors:active){.public-home-state{border:1px solid CanvasText;background:Canvas;box-shadow:none}.public-home-state__eyebrow,.public-home-state h1,.public-home-state__message,.public-home-state__name,.public-home-state__status{color:CanvasText}.public-home-state__rule,.public-home-state__status span,.public-home-state__signal{background:Highlight}.public-home-state__ambient,.public-home-state::before{display:none}}
</style>