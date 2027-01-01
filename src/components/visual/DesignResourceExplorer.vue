<script setup lang="ts">
import { computed, ref } from 'vue';
import { componentCatalogue, componentCatalogueCounts } from '@/design-resources/component-catalogue';
import { designResources } from '@/design-resources/resource-catalogue';
import { useLocaleStore } from '@/stores/locale';

const locale = useLocaleStore();
const isEnglish = computed(() => locale.locale === 'en');
const activeTab = ref<'resources' | 'components'>('resources');
const query = ref('');
const category = ref('all');
const visibleLimit = ref(60);
const copy = computed(() => isEnglish.value ? {
  title: 'Shared design resource library', description: 'Browse reusable building blocks and approved resource families shared across ARNA applications.',
  resources: 'Resource families', components: 'UI components', search: 'Search the library',
  searchPlaceholder: 'Search fonts, icons, charts, maps or components…', all: 'All categories', result: 'results',
  available: 'Available', partial: 'In progress', planned: 'Planned', componentCount: 'Source components',
  remaining: 'more source components needed to reach the target', more: 'Load more', source: 'Source',
  noResults: 'No matching entries.', categories: { primitives: 'Primitives', composites: 'Composites', patterns: 'Patterns', visual: 'Visual' },
} : {
  title: 'የጋራ የዲዛይን ሀብት ቤተ-መጽሐፍት', description: 'በARNA መተግበሪያዎች መካከል የሚጋሩ ዳግም የሚጠቀሙ ክፍሎችንና የሀብት ምድቦችን ይመልከቱ።',
  resources: 'የሀብት ምድቦች', components: 'የUI ክፍሎች', search: 'በቤተ-መጽሐፍቱ ውስጥ ይፈልጉ',
  searchPlaceholder: 'ፊደላት፣ አዶዎች፣ ግራፎች፣ ካርታዎች ወይም ክፍሎች…', all: 'ሁሉም ምድቦች', result: 'ውጤቶች',
  available: 'ዝግጁ', partial: 'በሂደት ላይ', planned: 'ታቅዷል', componentCount: 'በምንጭ ያሉ ክፍሎች',
  remaining: 'ወደ ግቡ ለመድረስ የሚያስፈልጉ ተጨማሪ ክፍሎች', more: 'ተጨማሪ አሳይ', source: 'ምንጭ',
  noResults: 'የተዛመደ ውጤት አልተገኘም።', categories: { primitives: 'መሠረታዊ', composites: 'የተዋሃዱ', patterns: 'ንድፎች', visual: 'የምስል' },
});
const resources = computed(() => {
  const needle = query.value.trim().toLocaleLowerCase();
  return designResources.filter((item) => (category.value === 'all' || item.category === category.value)
    && (!needle || [item.title, item.summary, item.category, item.id].some((value) => value.toLocaleLowerCase().includes(needle))));
});
const components = computed(() => {
  const needle = query.value.trim().toLocaleLowerCase();
  return componentCatalogue.filter((item) => (category.value === 'all' || item.category === category.value)
    && (!needle || [item.name, item.id, item.source, item.category].some((value) => value.toLocaleLowerCase().includes(needle))));
});
const visibleComponents = computed(() => components.value.slice(0, visibleLimit.value));
const activeCount = computed(() => activeTab.value === 'resources' ? resources.value.length : components.value.length);
function setTab(tab: 'resources' | 'components'): void { activeTab.value = tab; category.value = 'all'; visibleLimit.value = 60; }
function updateQuery(value: string): void { query.value = value; visibleLimit.value = 60; }
function updateCategory(value: string): void { category.value = value; visibleLimit.value = 60; }
</script>

<template>
  <section class="design-resource-explorer" data-testid="design-resource-explorer" aria-labelledby="design-resource-title">
    <header class="design-resource-explorer__header">
      <div>
        <p class="design-resource-explorer__eyebrow">ARNA DESIGN SYSTEM</p>
        <h2 id="design-resource-title">{{ copy.title }}</h2>
        <p>{{ copy.description }}</p>
      </div>
      <div class="design-resource-explorer__count" aria-live="polite">
        <strong>{{ componentCatalogueCounts.available.toLocaleString() }} / 1,000</strong>
        <span>{{ copy.componentCount }}</span>
        <small>{{ componentCatalogueCounts.remaining.toLocaleString() }} {{ copy.remaining }}</small>
      </div>
    </header>
    <div class="design-resource-explorer__tabs" role="group" :aria-label="copy.title">
      <button type="button" :aria-pressed="activeTab === 'resources'" @click="setTab('resources')">{{ copy.resources }} ({{ designResources.length }})</button>
      <button type="button" :aria-pressed="activeTab === 'components'" @click="setTab('components')">{{ copy.components }} ({{ componentCatalogueCounts.available }})</button>
    </div>
    <div class="design-resource-explorer__filters">
      <label><span>{{ copy.search }}</span><input type="search" :value="query" :placeholder="copy.searchPlaceholder" @input="updateQuery(($event.target as HTMLInputElement).value)" /></label>
      <label><span>{{ copy.all }}</span><select :value="category" @change="updateCategory(($event.target as HTMLSelectElement).value)">
        <option value="all">{{ copy.all }}</option>
        <template v-if="activeTab === 'components'"><option v-for="(label, key) in copy.categories" :key="key" :value="key">{{ label }}</option></template>
        <template v-else><option v-for="item in designResources" :key="item.id" :value="item.category">{{ item.category }}</option></template>
      </select></label>
    </div>
    <p class="design-resource-explorer__results" aria-live="polite">{{ activeCount.toLocaleString() }} {{ copy.result }}</p>
    <div v-if="activeTab === 'resources'" class="design-resource-explorer__grid" data-testid="design-resource-items">
      <article v-for="item in resources" :key="item.id" class="design-resource-explorer__card">
        <div class="design-resource-explorer__card-top"><span>{{ item.category }}</span><span :class="['design-resource-explorer__status', 'design-resource-explorer__status--' + item.status]">{{ item.status === 'available' ? copy.available : item.status === 'partial' ? copy.partial : copy.planned }}</span></div>
        <h3>{{ item.title }}</h3><p>{{ item.summary }}</p>
      </article>
      <p v-if="resources.length === 0" class="design-resource-explorer__empty">{{ copy.noResults }}</p>
    </div>
    <div v-else class="design-resource-explorer__grid design-resource-explorer__grid--components" data-testid="design-component-items">
      <article v-for="item in visibleComponents" :key="item.id" class="design-resource-explorer__component">
        <strong>{{ item.name }}</strong><span>{{ copy.categories[item.category] }}</span><small>{{ copy.source }}: {{ item.source }}</small>
      </article>
      <p v-if="components.length === 0" class="design-resource-explorer__empty">{{ copy.noResults }}</p>
    </div>
    <footer v-if="activeTab === 'components' && visibleComponents.length < components.length" class="design-resource-explorer__footer">
      <button type="button" @click="visibleLimit += 60">{{ copy.more }} ({{ (components.length - visibleComponents.length).toLocaleString() }})</button>
    </footer>
  </section>
</template>

<style scoped>
.design-resource-explorer { display:grid; gap:1rem; min-width:0; padding:clamp(1rem,2vw,1.5rem); border:1px solid var(--arna-color-border-subtle); border-radius:var(--arna-radius-lg); background:var(--arna-color-surface-raised); color:var(--arna-color-text-primary); }
.design-resource-explorer__header { display:flex; flex-wrap:wrap; align-items:flex-start; justify-content:space-between; gap:1rem; }
.design-resource-explorer__header>div:first-child { min-width:0; flex:1 1 18rem; }
.design-resource-explorer__eyebrow { margin:0 0 .4rem; color:var(--arna-color-text-secondary); font-size:var(--arna-font-size-caption); font-weight:700; letter-spacing:.06em; }
.design-resource-explorer h2 { margin:0; font-size:clamp(1.2rem,2.5vw,1.6rem); overflow-wrap:anywhere; }
.design-resource-explorer__header p:last-child { margin:.5rem 0 0; color:var(--arna-color-text-secondary); line-height:1.5; }
.design-resource-explorer__count { display:grid; gap:.2rem; min-width:min(100%,13rem); padding:.75rem; border:1px solid var(--arna-color-border-subtle); border-radius:var(--arna-radius-md); }
.design-resource-explorer__count strong { font-size:1.3rem; font-variant-numeric:tabular-nums; }
.design-resource-explorer__count span,.design-resource-explorer__count small { color:var(--arna-color-text-secondary); }
.design-resource-explorer__tabs { display:flex; flex-wrap:wrap; gap:.5rem; }
.design-resource-explorer button,.design-resource-explorer input,.design-resource-explorer select { min-height:40px; border:1px solid var(--arna-color-border-default); border-radius:var(--arna-radius-md); padding:.5rem .75rem; background:var(--arna-color-surface-page); color:inherit; font:inherit; }
.design-resource-explorer button { cursor:pointer; }
.design-resource-explorer button[aria-pressed="true"] { border-color:var(--arna-color-border-focus); background:var(--arna-color-surface-accent); font-weight:700; }
.design-resource-explorer__filters { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr)); gap:.75rem; }
.design-resource-explorer__filters label { display:grid; gap:.35rem; min-width:0; }
.design-resource-explorer__filters label span { color:var(--arna-color-text-secondary); font-size:var(--arna-font-size-caption); }
.design-resource-explorer__grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr)); gap:.75rem; min-width:0; }
.design-resource-explorer__card,.design-resource-explorer__component { display:grid; align-content:start; gap:.5rem; min-width:0; padding:.85rem; border:1px solid var(--arna-color-border-subtle); border-radius:var(--arna-radius-md); background:var(--arna-color-surface-page); }
.design-resource-explorer__card-top { display:flex; flex-wrap:wrap; justify-content:space-between; gap:.5rem; color:var(--arna-color-text-secondary); font-size:var(--arna-font-size-caption); text-transform:capitalize; }
.design-resource-explorer__status { padding:.15rem .45rem; border-radius:999px; border:1px solid currentColor; }
.design-resource-explorer__status--available { color:var(--arna-color-text-success); }
.design-resource-explorer__status--partial { color:var(--arna-color-text-warning); }
.design-resource-explorer__status--planned { color:var(--arna-color-text-secondary); }
.design-resource-explorer__card h3 { margin:0; font-size:1rem; overflow-wrap:anywhere; }
.design-resource-explorer__card p { margin:0; color:var(--arna-color-text-secondary); line-height:1.5; overflow-wrap:anywhere; }
.design-resource-explorer__component strong,.design-resource-explorer__component span,.design-resource-explorer__component small { overflow-wrap:anywhere; }
.design-resource-explorer__component span,.design-resource-explorer__component small { color:var(--arna-color-text-secondary); }
.design-resource-explorer__component small { font-size:.72rem; }
.design-resource-explorer__empty { grid-column:1/-1; margin:0; padding:1rem; color:var(--arna-color-text-secondary); }
.design-resource-explorer__footer { display:flex; justify-content:center; }
.design-resource-explorer button:focus-visible,.design-resource-explorer input:focus-visible,.design-resource-explorer select:focus-visible { outline:2px solid var(--arna-color-border-focus); outline-offset:2px; }
@media(max-width:639px) { .design-resource-explorer__count { width:100%; } }
</style>
