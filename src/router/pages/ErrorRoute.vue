<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';

import PublicSiteLayout from '@/layouts/PublicSiteLayout.vue';
import ErrorShell from '@/components/patterns/ErrorShell';
import ErrorPage from '@/components/patterns/ErrorPage';
import AccessDeniedPage from '@/components/patterns/AccessDeniedPage';
import PageTitle from '@/layouts/AppShell/PageTitle';

import { useTranslations } from '@/core/localization/useTranslations';
import { createErrorRouteLabels } from '@/router/error-labels';

const SUPPORT_EMAIL = 'support@maalearna.com.et';
const route = useRoute();
const router = useRouter();
const { t } = useTranslations(() => route.query.locale === 'en' ? 'en' : 'am');
const labels = computed(() => createErrorRouteLabels(t));

type Variant = 'not-found' | 'maintenance' | 'access-denied' | 'server-error';

const variant = computed<Variant>(() => {
  switch (route.name) {
    case 'maintenance': return 'maintenance';
    case 'access-denied': return 'access-denied';
    case 'server-error': return 'server-error';
    default: return 'not-found';
  }
});

const pageTitle = computed(() => {
  switch (variant.value) {
    case 'maintenance': return labels.value.maintenance.title;
    case 'access-denied': return labels.value.accessDenied.title;
    case 'server-error': return labels.value.server.title;
    default: return labels.value.notFound.title;
  }
});

const appName: string = import.meta.env.VITE_APP_NAME;

function queryString(key: string): string | undefined {
  const raw = route.query[key];
  return typeof raw === 'string' && raw.trim() !== '' ? raw.trim() : undefined;
}

const code = computed(() => {
  const raw = queryString('code');
  return raw && /^[A-Za-z0-9_]{1,80}$/.test(raw) ? raw : undefined;
});
const requestId = computed(() => {
  const raw = queryString('request_id');
  return raw && /^[A-Za-z0-9._:-]{1,128}$/.test(raw) ? raw : undefined;
});
const timestamp = computed(() => {
  const raw = queryString('timestamp');
  return raw && raw.length <= 40 && !Number.isNaN(Date.parse(raw)) ? raw : undefined;
});
const accessDeniedFrom = computed(() => route.path);

const httpStatus = computed(() => {
  switch (variant.value) {
    case 'maintenance': return 503;
    case 'access-denied': return 403;
    case 'server-error': return 500;
    default: return 404;
  }
});
const diagnosticCode = computed(() => code.value ?? ({
  'not-found': 'RESOURCE_NOT_FOUND',
  maintenance: 'SERVICE_UNAVAILABLE',
  'access-denied': 'AUTH_PERMISSION_DENIED',
  'server-error': 'INTERNAL_ERROR',
}[variant.value]));

const reportHref = computed(() => {
  const params = new URLSearchParams();
  params.set('subject', `${t('error.report.subject')} — HTTP ${httpStatus.value}`);
  params.set('body', [
    t('error.report.prompt'),
    '',
    `${t('error.report.status')}: ${httpStatus.value}`,
    `${t('error.report.code')}: ${diagnosticCode.value}`,
    `${t('error.report.reference')}: ${requestId.value ?? t('error.report.unavailable')}`,
    `${t('error.report.timestamp')}: ${timestamp.value ?? t('error.report.unavailable')}`,
    `${t('error.report.page')}: ${route.path}`,
    '',
    t('error.report.redaction'),
  ].join('\n'));
  return `mailto:${SUPPORT_EMAIL}?${params.toString()}`;
});

const contactHref = computed(() => `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(t('error.contact.subject'))}`);

function onBack(): void {
  const previous = window.history.state?.back;
  if (typeof previous === 'string' && previous.length > 0) {
    router.back();
    return;
  }
  void router.push('/launcher');
}

function onNotFoundAction(payload: { id: string }): void {
  if (payload.id === 'home') void router.push('/launcher');
}

function onMaintenanceAction(payload: { id: string }): void {
  if (payload.id === 'retry') window.location.reload();
  if (payload.id === 'home') void router.push('/launcher');
}

function onServerErrorAction(payload: { id: string }): void {
  if (payload.id === 'retry') window.location.reload();
  if (payload.id === 'home') void router.push('/launcher');
}

function onAccessDeniedLauncher(): void {
  void router.push('/launcher');
}
</script>

<template>
  <PublicSiteLayout>
    <PageTitle :title="pageTitle" :suffix="appName" />

    <ErrorShell v-if="variant === 'not-found'">
      <ErrorPage
        :status="404"
        :status-label="labels.notFound.statusLabel"
        :title="labels.notFound.title"
        :message="labels.notFound.message"
        :code="diagnosticCode"
        :request-id="requestId"
        :timestamp="timestamp"
        :actions="labels.notFound.actions"
        :labels="labels.notFound.pageLabels"
        @action="onNotFoundAction"
      />
      <nav class="error-route-links" :aria-label="labels.commonActions.navigation">
        <button type="button" class="error-route-links__item" @click="onBack">{{ labels.commonActions.back }}</button>
        <a class="error-route-links__item" :href="reportHref">{{ labels.commonActions.report }}</a>
        <a class="error-route-links__item" :href="contactHref">{{ labels.commonActions.contact }}</a>
      </nav>
    </ErrorShell>

    <ErrorShell v-else-if="variant === 'maintenance'">
      <ErrorPage
        :status="503"
        :status-label="labels.maintenance.statusLabel"
        :title="labels.maintenance.title"
        :message="labels.maintenance.message"
        :code="diagnosticCode"
        :request-id="requestId"
        :timestamp="timestamp"
        :actions="labels.maintenance.actions"
        :labels="labels.maintenance.pageLabels"
        @action="onMaintenanceAction"
      />
      <nav class="error-route-links" :aria-label="labels.commonActions.navigation">
        <button type="button" class="error-route-links__item" @click="onBack">{{ labels.commonActions.back }}</button>
        <a class="error-route-links__item" :href="reportHref">{{ labels.commonActions.report }}</a>
        <a class="error-route-links__item" :href="contactHref">{{ labels.commonActions.contact }}</a>
      </nav>
    </ErrorShell>

    <ErrorShell v-else-if="variant === 'server-error'">
      <ErrorPage
        :status="500"
        :status-label="labels.server.statusLabel"
        :title="labels.server.title"
        :message="labels.server.message"
        :code="diagnosticCode"
        :request-id="requestId"
        :timestamp="timestamp"
        :actions="labels.server.actions"
        :labels="labels.server.pageLabels"
        @action="onServerErrorAction"
      />
      <nav class="error-route-links" :aria-label="labels.commonActions.navigation">
        <button type="button" class="error-route-links__item" @click="onBack">{{ labels.commonActions.back }}</button>
        <a class="error-route-links__item" :href="reportHref">{{ labels.commonActions.report }}</a>
        <a class="error-route-links__item" :href="contactHref">{{ labels.commonActions.contact }}</a>
      </nav>
    </ErrorShell>

    <ErrorShell v-else>
      <AccessDeniedPage
        :code="diagnosticCode"
        :from="accessDeniedFrom"
        :request-id="requestId"
        :timestamp="timestamp"
        :labels="labels.accessDenied"
        @launcher="onAccessDeniedLauncher"
      />
      <nav class="error-route-links" :aria-label="labels.commonActions.navigation">
        <button type="button" class="error-route-links__item" @click="onBack">{{ labels.commonActions.back }}</button>
        <a class="error-route-links__item" :href="reportHref">{{ labels.commonActions.report }}</a>
        <a class="error-route-links__item" :href="contactHref">{{ labels.commonActions.contact }}</a>
      </nav>
    </ErrorShell>
  </PublicSiteLayout>
</template>

<style scoped>
.error-route-links {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: var(--arna-space-3);
  width: min(100%, var(--arna-container-form));
  margin: 0 auto;
  padding: 0 var(--arna-space-6) var(--arna-space-8);
}

.error-route-links__item {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: var(--arna-space-2) var(--arna-space-3);
  border: 1px solid var(--arna-color-border-subtle);
  border-radius: var(--arna-radius-md);
  background: transparent;
  color: var(--arna-color-action-link);
  font: inherit;
  font-size: var(--arna-font-size-body-sm);
  line-height: var(--arna-line-height-body-sm);
  text-decoration: none;
  cursor: pointer;
}

.error-route-links__item:hover {
  text-decoration: underline;
}

.error-route-links__item:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 3px;
}

@media (max-width: 639px) {
  .error-route-links {
    gap: var(--arna-space-2);
    padding-inline: var(--arna-space-4);
  }

  .error-route-links__item {
    flex: 1 1 100%;
  }
}
</style>
