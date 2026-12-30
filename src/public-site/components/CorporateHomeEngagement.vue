<script setup lang="ts">
import { RouterLink } from 'vue-router';
import type { CorporateLocale } from '@/features/public-site/api';
import CorporateInquiryForm from '@/public-site/components/CorporateInquiryForm.vue';
import CorporateOpportunityForm from '@/public-site/components/CorporateOpportunityForm.vue';

defineProps<{ locale: CorporateLocale }>();
</script>

<template>
  <div class="corporate-home-engagement" data-testid="corporate-home-engagement">
    <section id="corporate-opportunities" class="content-section" aria-labelledby="opportunity-form-title">
      <div class="content-section__inner">
        <h2 id="opportunity-form-title" class="section-title">{{ locale === 'am' ? 'የሥራና የትብብር እድሎች' : 'Careers & opportunity submissions' }}</h2>
        <CorporateOpportunityForm :locale="locale" />
      </div>
    </section>
    <section id="corporate-contact" class="content-section" aria-labelledby="contact-form-title">
      <div class="content-section__inner">
        <h2 id="contact-form-title" class="section-title">{{ locale === 'am' ? 'ያግኙን' : 'Contact us' }}</h2>
        <CorporateInquiryForm :locale="locale" />
      </div>
    </section>
    <section id="corporate-verification" class="content-section" aria-labelledby="certificate-verification-title">
      <div class="content-section__inner">
        <h2 id="certificate-verification-title" class="section-title">{{ locale === 'am' ? 'የአክሲዮን ሰነድ ማረጋገጫ' : 'Share certificate verification' }}</h2>
        <p class="section-copy">{{ locale === 'am' ? 'የአክሲዮን ሰነድዎን በይፋዊ የማረጋገጫ ገጽ ያረጋግጡ።' : 'Verify a share certificate through the official verification page.' }}</p>
        <RouterLink to="/verify">{{ locale === 'am' ? 'ሰነድ ያረጋግጡ' : 'Verify document' }}</RouterLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.content-section{padding:clamp(3rem,7vw,6rem) 1.5rem;border-bottom:1px solid var(--arna-public-border-subtle)}
.content-section__inner{max-width:1100px;margin:auto}
.section-title{font-size:clamp(2rem,5vw,4rem);line-height:1.12;max-width:900px;margin:.5rem 0 1.25rem}
.section-copy{font-size:clamp(1rem,2vw,1.2rem);line-height:1.8;max-width:850px}
@media(max-width:760px){.content-section{padding-inline:1rem}}
</style>
