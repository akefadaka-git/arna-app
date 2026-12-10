<script setup lang="ts">
import { computed, ref } from 'vue';

const locale = ref<'am' | 'en'>('am');
const copy = computed(() => locale.value === 'am' ? {
  eyebrow: 'የዓርና መተግበሪያዎች',
  brandName: 'ዓርና',
  companyName: 'ማሌ ዓርና አክሲዮን ማኅበር',
  navigationLabel: 'የይፋዊ ዳሰሳ',
  applicationsEyebrow: 'መተግበሪያዎች',
  applicationTags: ['01 · ወርክስፔስ', '02 · ባለአክሲዮን ፖርታል', '03 · አድሚኒስትሬሽን', '04 · ይፋዊ ድረ-ገጽ'], 
  title: 'ዲጂታል አገልግሎቶች',
  intro: 'ማሌ ዓርና ስማርት ሲስተም። ከታች ካሉት መተግበሪያዎች ይምረጡ።',
  access: 'የመግቢያ መመሪያ',
  accessText: 'አገናኙን ሲከፍቱ የመተግበሪያው የመግቢያ ቁጥጥር የነባር የገባ ሁኔታዎን ያረጋግጣል፤ ካልገቡ ወደ መግቢያ ገጽ ይመራዎታል። የመግቢያ ፈቃድ በሚና እና በፈቃድ ይወሰናል።',
  items: [
    ['ወርክስፔስ', 'ለሠራተኞች፣ ለአስተዳዳሪዎች እና ለአመራሮች ዋና የሥራ ቦታ።', 'የሥራ ቦታውን ይክፈቱ'],
    ['ባለአክሲዮን ፖርታል', 'የባለአክሲዮን መረጃ እና የራስ-አገልግሎት መዳረሻ።', 'ፖርታሉን ይክፈቱ'],
    ['አድሚኒስትሬሽን', 'ለተፈቀደላቸው አስተዳዳሪዎች የሲስተም ቁጥጥር።', 'ኮንሶሉን ይክፈቱ'],
    ['የድርጅት ድረ-ገጽ', 'ስለ ድርጅቱ፣ ዜናዎች፣ ማስታወቂያዎች እና ይፋዊ መረጃ።', 'ድረ-ገጹን ይጎብኙ'],
  ],
  domains: 'የተቀናጁ የድርጅት ዘርፎች',
  domainText: 'ስትራቴጂ እና ዕቅድ · አስተዳደር · ባለአክሲዮኖች · ፋይናንስ · ሰው ኃይል · ሰነዶች · ሥራ አመራር · አደጋ እና ተገዢነት · ዳታ እና ዓርና ኤ.አይ.',
  home: 'መነሻ', language: 'English', footer: 'ማሌ ዓርና አክሲዮን ማኅበር · ዓርና',
} : {
  eyebrow: 'MAALE ARNA SMART SYSTEM',
  brandName: 'Maale Arna Smart System',
  companyName: 'Maale Arna Share Company',
  navigationLabel: 'Public navigation',
  applicationsEyebrow: 'APPLICATIONS',
  applicationTags: ['01 · WORKSPACE', '02 · SHAREHOLDER PORTAL', '03 · ADMINISTRATION', '04 · PUBLIC WEBSITE'], 
  title: 'Digital services',
  intro: 'Maale Arna Smart System by Maale Arna Share Company. Select an application below.',
  access: 'How secure access works',
  accessText: 'When you open an application, its own access controls check your existing sign-in. If you are not signed in, it redirects you to its login page. Access remains subject to assigned roles and permissions.',
  items: [
    ['Workspace', 'The primary workspace for employees, managers and executives.', 'Open workspace'],
    ['Shareholder Portal', 'Shareholder information and self-service access.', 'Open portal'],
    ['Administration', 'System administration for authorized administrators.', 'Open console'],
    ['Public Website', 'Company information, news, announcements and public content.', 'Visit website'],
  ],
  domains: 'Connected business domains',
  domainText: 'Strategy and planning · Governance · Shareholders · Finance · People · Documents · Operations · Risk and compliance · Data and ARNA AI',
  home: 'Home', language: 'አማርኛ', footer: 'Maale Arna Share Company · Maale Arna Smart System',
});

const applications = computed(() => [
  { href: 'https://app.maalearna.com.et/', tag: copy.value.applicationTags[0] },
  { href: 'https://portal.maalearna.com.et/', tag: copy.value.applicationTags[1] },
  { href: 'https://admin.maalearna.com.et/', tag: copy.value.applicationTags[2] },
  { href: 'https://www.maalearna.com.et/', tag: copy.value.applicationTags[3] },
]);
</script>

<template>
  <div class="application-directory">
    <header class="directory-header">
      <a class="directory-brand" href="https://api.maalearna.com.et/">
        <span class="directory-mark" aria-hidden="true">ዓ</span>
        <span><strong>{{ copy.brandName }}</strong><small>{{ copy.companyName }}</small></span>
      </a>
      <nav :aria-label="copy.navigationLabel">
        <a href="https://api.maalearna.com.et/">{{ copy.home }}</a>
        <button type="button" class="locale-button" @click="locale = locale === 'am' ? 'en' : 'am'">{{ copy.language }}</button>
      </nav>
    </header>
    <main class="directory-main">
      <section class="directory-hero">
        <p class="directory-eyebrow">{{ copy.eyebrow }}</p>
        <h1>{{ copy.title }}</h1>
        <p class="directory-intro">{{ copy.intro }}</p>
      </section>
      <section class="directory-access" aria-labelledby="access-title">
        <h2 id="access-title">{{ copy.access }}</h2>
        <p>{{ copy.accessText }}</p>
      </section>
      <section aria-labelledby="apps-title">
        <div class="directory-section-heading"><p class="directory-eyebrow">{{ copy.applicationsEyebrow }}</p><h2 id="apps-title">{{ locale === 'am' ? 'መተግበሪያዎች' : 'Applications' }}</h2></div>
        <div class="directory-grid">
          <article v-for="(app, index) in applications" :key="app.href" class="directory-card">
            <span class="directory-card-tag">{{ app.tag }}</span>
            <h3>{{ copy.items[index][0] }}</h3>
            <p>{{ copy.items[index][1] }}</p>
            <a :href="app.href" :aria-label="copy.items[index][2]">{{ copy.items[index][2] }} <span aria-hidden="true">→</span></a>
          </article>
        </div>
      </section>
      <section class="directory-domains">
        <p class="directory-eyebrow">{{ copy.brandName }}</p>
        <h2>{{ copy.domains }}</h2>
        <p>{{ copy.domainText }}</p>
      </section>
    </main>
    <footer class="directory-footer"><span>© {{ new Date().getFullYear() }} {{ copy.footer }}</span><a href="https://api.maalearna.com.et/api/health">API health</a></footer>
  </div>
</template>

<style scoped>
.application-directory{min-height:100vh;background:var(--arna-public-background,#f7f6f2);color:var(--arna-public-text,#172437);font-family:inherit}
.directory-header{min-height:78px;padding:12px max(24px,calc((100vw - 1120px)/2));display:flex;align-items:center;justify-content:space-between;gap:20px;border-bottom:1px solid var(--arna-public-border-subtle,#ddd);background:var(--arna-public-surface,#fff)}
.directory-brand{display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit}.directory-brand strong,.directory-brand small{display:block}.directory-brand small{font-size:12px;opacity:.7}.directory-mark{width:44px;height:44px;display:grid;place-items:center;border:1px solid #b99a5d;border-radius:12px;color:#9b7838;font-size:22px;font-weight:800}
.directory-header nav{display:flex;align-items:center;gap:18px}.directory-header nav a{color:inherit;text-decoration:none}.locale-button{border:1px solid var(--arna-public-border-subtle,#ccc);border-radius:999px;padding:8px 13px;background:transparent;color:inherit;cursor:pointer}
.directory-main{width:min(100% - 40px,1120px);margin:0 auto}.directory-hero{padding:76px 0 36px;max-width:820px}.directory-eyebrow{font-size:11px;font-weight:800;letter-spacing:.15em;color:#9b7838}.directory-hero h1{font-size:clamp(36px,6vw,62px);line-height:1.12;margin:12px 0}.directory-intro{font-size:18px;line-height:1.8;max-width:720px;opacity:.78}
.directory-access{padding:18px 22px;margin:12px 0 48px;border-left:3px solid #b99a5d;background:var(--arna-public-surface,#fff);border-radius:0 10px 10px 0}.directory-access h2{font-size:17px;margin:0 0 6px}.directory-access p{margin:0;opacity:.78;line-height:1.8}
.directory-section-heading h2,.directory-domains h2{font-size:30px;margin:4px 0 20px}.directory-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.directory-card{padding:24px;border:1px solid var(--arna-public-border-subtle,#ddd);border-radius:14px;background:var(--arna-public-surface,#fff);display:flex;flex-direction:column;min-height:205px}.directory-card-tag{font-size:10px;letter-spacing:.12em;color:#9b7838;font-weight:800}.directory-card h3{font-size:21px;margin:12px 0 6px}.directory-card p{margin:0 0 20px;opacity:.75;line-height:1.7}.directory-card a{margin-top:auto;color:var(--arna-public-link,#245c91);font-weight:700;text-decoration:none}.directory-card a:hover{text-decoration:underline}
.directory-domains{margin:54px 0;padding:26px;border:1px solid var(--arna-public-border-subtle,#ddd);border-radius:14px}.directory-domains p:last-child{line-height:1.9;opacity:.78}.directory-footer{border-top:1px solid var(--arna-public-border-subtle,#ddd);padding:22px max(24px,calc((100vw - 1120px)/2));display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;font-size:13px;opacity:.75}.directory-footer a{color:inherit}
@media(max-width:680px){.directory-header{padding:12px 18px;align-items:flex-start}.directory-header nav{gap:9px;flex-wrap:wrap;justify-content:flex-end}.directory-main{width:min(100% - 28px,1120px)}.directory-hero{padding-top:48px}.directory-grid{grid-template-columns:1fr}.directory-card{min-height:175px}.directory-footer{padding-inline:18px}}
</style>
