<script setup lang="ts">
import { computed } from 'vue';
import { qrcode } from '@/vendor/qrcode-generator.mjs';
import type { Shareholder, ShareClass, ShareCertificate } from '@/features/shareholders/api';

const props = defineProps<{
  certificate: ShareCertificate;
  shareholder: Shareholder;
  shareClass: ShareClass;
}>();

const emit = defineEmits<{ (event: 'close'): void }>();

function printCertificate(): void {
  window.print();
}

const verificationReference = props.certificate.certificate_number ?? '';
const verificationUrl = computed(() => verificationReference
  ? `https://api.maalearna.com.et/api/public/document-verifications/verify?reference=${encodeURIComponent(verificationReference)}`
  : null);
const verificationQrSvg = computed(() => {
  if (!verificationUrl.value) return '';
  const code = qrcode(0, 'M');
  code.addData(verificationUrl.value);
  code.make();
  return code.createSvgTag(4, 0);
});
</script>

<template>
  <section class="share-certificate">
    <div class="share-certificate__actions">
      <button type="button" @click="printCertificate">Print / Save PDF</button>
      <button type="button" @click="emit('close')">Close</button>
    </div>

    <article class="share-certificate__paper" aria-label="Bilingual shareholding certificate">
      <img
        class="share-certificate__frame"
        src="/assets/certificates/templates/shareholder/blue-gold-frame.jpg"
        alt=""
      />

      <div class="share-certificate__content">
        <p class="share-certificate__brand-am">ማሌ አርና</p>
        <p class="share-certificate__brand-en">MAALE ARNA</p>

        <h1 lang="am">የአክሲዮን ባለቤትነት ምስክር ወረቀት</h1>
        <h2 lang="en">SHAREHOLDING CERTIFICATE</h2>

        <div class="share-certificate__number">
          <span>የምስክር ወረቀት ቁጥር / Certificate No.</span>
          <strong>{{ certificate.certificate_number ?? '—' }}</strong>
        </div>

        <p class="share-certificate__declaration" lang="am">
          በተቋሙ የባለአክሲዮኖች መዝገብ መሠረት፣ ከታች የተገለጸው ግለሰብ ወይም ሕጋዊ አካል
          በተቋሙ ውስጥ የተመዘገበ የአክሲዮን ይዞታ እንዳለው በዚህ ሰነድ ይረጋገጣል።
        </p>
        <p class="share-certificate__declaration" lang="en">
          This certifies that, according to the organization's verified register of members,
          the person or legal entity named below is recorded as holding the shares stated in this certificate.
        </p>

        <div class="share-certificate__holder">
          <span>የባለአክሲዮኑ ሙሉ ስም / Full legal name</span>
          <strong>{{ shareholder.full_name }}</strong>
        </div>

        <div class="share-certificate__grid">
          <div><span>የባለአክሲዮን ቁጥር / Shareholder No.</span><strong>{{ shareholder.shareholder_number ?? '—' }}</strong></div>
          <div><span>የአክሲዮን ክፍል / Share class</span><strong>{{ shareClass.name_am ?? shareClass.name_en ?? shareClass.code }}</strong></div>
          <div><span>የአክሲዮን ብዛት / Number of shares</span><strong>{{ certificate.certified_quantity ?? 'Not captured for this historical certificate' }}</strong></div>
          <div><span>የፊት ዋጋ / Nominal value</span><strong>{{ shareClass.par_value }} {{ shareClass.currency }}</strong></div>
          <div><span>የተሰጠበት ቀን / Date of issue</span><strong>{{ certificate.issued_at_display ?? '—' }}</strong></div>
          <div><span>የማረጋገጫ ማጣቀሻ / Verification reference</span><strong>{{ verificationReference || '—' }}</strong></div>
        </div>

        <p class="share-certificate__legal" lang="am">
          ይህ ምስክር ወረቀት በተቋሙ የተረጋገጠ መዝገብ ላይ የተመሠረተ ማስረጃ ነው፤
          የአክሲዮን ይዞታን በራሱ አይፈጥርም ወይም አይቀይርም።
        </p>
        <p class="share-certificate__legal" lang="en">
          This certificate is evidence of the organization's recorded register only. It does not itself create or transfer share ownership.
        </p>

        <div class="share-certificate__signatures">
          <div><span>የተፈቀደ ፈራሚ / Authorized signatory</span><i></i></div>
          <div><span>የቦርድ ማረጋገጫ / Board authorization</span><i></i></div>
          <div><span>ኦፊሴላዊ ማህተም / Official seal</span><i></i></div>
        </div>

        <footer>
          <span>ማረጋገጫ፦ {{ verificationReference || '—' }}</span>
          <a v-if="verificationUrl" :href="verificationUrl" target="_blank" rel="noopener noreferrer">Verify certificate status / ማረጋገጫ</a>
          <div v-if="verificationQrSvg" class="share-certificate__qr" role="img" aria-label="QR code for public certificate verification" v-html="verificationQrSvg" />
        </footer>
      </div>
    </article>
  </section>
</template>

<style scoped>
.share-certificate { display: grid; gap: 1rem; }
.share-certificate__actions { display: flex; justify-content: flex-end; gap: .75rem; }
.share-certificate__actions button { padding: .65rem 1rem; border: 1px solid #17365d; border-radius: .35rem; background: #fff; color: #17365d; cursor: pointer; }
.share-certificate__paper { position: relative; width: 100%; aspect-ratio: 1.414 / 1; overflow: hidden; background: #fff; color: #17243a; }
.share-certificate__frame { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: fill; }
.share-certificate__content { position: absolute; inset: 8% 10%; display: flex; flex-direction: column; align-items: center; text-align: center; font-family: Georgia, 'Noto Serif Ethiopic', serif; }
.share-certificate__brand-am,.share-certificate__brand-en { margin: 0; color: #17365d; font-weight: 700; }
.share-certificate__brand-am { font-size: clamp(.8rem, 1.8vw, 1.4rem); }
.share-certificate__brand-en { font: 700 clamp(.55rem, 1.1vw, .9rem) Arial, sans-serif; letter-spacing: .2em; }
h1 { margin: 1.5% 0 .2%; color: #9a742b; font-size: clamp(1rem, 2.4vw, 1.8rem); }
h2 { margin: 0 0 1.2%; color: #17365d; font: 700 clamp(.65rem, 1.5vw, 1.1rem) Arial, sans-serif; letter-spacing: .12em; }
.share-certificate__number,.share-certificate__holder { display: grid; gap: .15rem; }
.share-certificate__number span,.share-certificate__grid span,.share-certificate__holder span { font-size: clamp(.48rem, .9vw, .7rem); color: #5c6470; }
.share-certificate__number strong { color: #9a742b; font-size: clamp(.65rem, 1.2vw, .95rem); }
.share-certificate__declaration,.share-certificate__legal { max-width: 88%; margin: 1.1% 0; font-size: clamp(.52rem, 1vw, .78rem); line-height: 1.45; }
.share-certificate__holder strong { font-size: clamp(.8rem, 1.8vw, 1.35rem); color: #17365d; }
.share-certificate__grid { width: 90%; display: grid; grid-template-columns: 1fr 1fr; gap: .6rem 1.2rem; margin: 1% 0; }
.share-certificate__grid div { display: grid; gap: .1rem; }
.share-certificate__grid strong { font-size: clamp(.52rem, 1vw, .8rem); }
.share-certificate__legal { font-size: clamp(.45rem, .8vw, .65rem); }
.share-certificate__signatures { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.3rem; width: 90%; margin-top: auto; }
.share-certificate__signatures div { display: grid; gap: .5rem; font-size: clamp(.45rem, .8vw, .62rem); }
.share-certificate__signatures i { border-bottom: 1px solid #9a742b; height: .8rem; }
.share-certificate__qr { position: absolute; right: 11%; bottom: 8%; width: 9%; background: #fff; padding: 2px; }
.share-certificate__qr :deep(svg) { display: block; width: 100%; height: auto; }
.share-certificate footer { display: flex; justify-content: space-between; gap: 1rem; width: 90%; margin-top: 1%; font: .5rem Arial, sans-serif; }
@media print {
  @page { size: A4 landscape; margin: 0; }
  body * { visibility: hidden !important; }
  .share-certificate__paper,.share-certificate__paper * { visibility: visible !important; }
  .share-certificate__paper { position: fixed; inset: 0; width: 297mm; height: 210mm; }
  .share-certificate__actions { display: none !important; }
}
</style>
