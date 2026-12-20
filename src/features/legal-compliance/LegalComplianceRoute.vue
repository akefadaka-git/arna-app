<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useLocaleStore } from '@/stores/locale';
import PageHeader from '@/components/patterns/PageHeader';
import Card from '@/components/patterns/Card';
import { legalContentApi, type LegalContentDocument } from '@/features/legal-compliance/api';

const localeStore = useLocaleStore();
const isAmharic = computed(() => localeStore.locale === 'am');
const documents = ref<readonly LegalContentDocument[]>([]);
const loading = ref(true);
const errorMessage = ref('');

const labels = computed(() => isAmharic.value ? {
  title: 'ሕግና ተገዢነት',
  description: 'የሕጋዊ ይዘት ረቂቆችን፣ ስሪቶችን፣ ግምገማዎችንና ማስረጃዎችን ያስተዳድሩ።',
  library: 'የሕጋዊ ይዘት መዝገብ',
  key: 'መለያ',
  type: 'ዓይነት',
  state: 'ሁኔታ',
  sequence: 'የክስተት ቁጥር',
  empty: 'ምንም የሕጋዊ ይዘት ሰነድ አልተገኘም።',
  loading: 'በመጫን ላይ…',
  failed: 'የሕጋዊ ይዘት መረጃን መጫን አልተቻለም።',
  authority: 'የድርጅት ማጽደቅና ህትመት ሥልጣን እስኪረጋገጥ ድረስ ተዘግቷል።',
} : {
  title: 'Legal & Compliance',
  description: 'Manage legal-content drafts, versions, reviews and evidence references.',
  library: 'Legal Content Library',
  key: 'Key',
  type: 'Class',
  state: 'Lifecycle state',
  sequence: 'Event sequence',
  empty: 'No legal-content documents were found.',
  loading: 'Loading…',
  failed: 'Legal-content records could not be loaded.',
  authority: 'Corporate approval and publication remain unavailable until authority is verified.',
});

async function loadDocuments(): Promise<void> {
  loading.value = true;
  errorMessage.value = '';
  try {
    documents.value = await legalContentApi.list();
  } catch {
    errorMessage.value = labels.value.failed;
  } finally {
    loading.value = false;
  }
}

onMounted(loadDocuments);
</script>

<template>
  <main class="legal-compliance-route" data-testid="legal-compliance-route-root">
    <PageHeader :title="labels.title" :description="labels.description" />
    <Card class="legal-compliance-route__authority" data-testid="legal-compliance-authority-block">
      <p>{{ labels.authority }}</p>
    </Card>
    <Card data-testid="legal-compliance-library-card">
      <template #header><h2>{{ labels.library }}</h2></template>
      <p v-if="loading" role="status">{{ labels.loading }}</p>
      <p v-else-if="errorMessage" role="alert">{{ errorMessage }}</p>
      <p v-else-if="documents.length === 0">{{ labels.empty }}</p>
      <div v-else class="legal-compliance-route__table-wrap">
        <table>
          <thead><tr><th>{{ labels.key }}</th><th>{{ labels.type }}</th><th>{{ labels.state }}</th><th>{{ labels.sequence }}</th></tr></thead>
          <tbody>
            <tr v-for="document in documents" :key="document.id" :data-testid="'legal-content-row-' + document.id">
              <td>{{ document.document_key }}</td>
              <td>{{ document.document_class }}</td>
              <td><span class="legal-compliance-route__state">{{ document.lifecycle_state }}</span></td>
              <td>{{ document.last_event_sequence }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  </main>
</template>

<style scoped>
.legal-compliance-route { display: grid; gap: var(--arna-space-6); min-width: 0; }
.legal-compliance-route__authority p { margin: 0; color: var(--arna-color-text-secondary); overflow-wrap: anywhere; }
.legal-compliance-route__table-wrap { max-width: 100%; overflow-x: auto; }
.legal-compliance-route table { width: 100%; border-collapse: collapse; text-align: start; }
.legal-compliance-route th, .legal-compliance-route td { padding: var(--arna-space-3); border-bottom: 1px solid var(--arna-color-border-subtle); overflow-wrap: anywhere; }
.legal-compliance-route th { color: var(--arna-color-text-secondary); font-weight: var(--arna-font-weight-semibold); }
.legal-compliance-route__state { display: inline-block; border-radius: var(--arna-radius-sm); padding: var(--arna-space-1) var(--arna-space-2); background: var(--arna-color-surface-subtle); }
</style>
