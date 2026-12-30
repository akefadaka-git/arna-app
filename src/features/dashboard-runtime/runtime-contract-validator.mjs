const FAMILY_ID = /^db[0-9]{2}\.[a-z][a-z0-9-]*$/;
const WIDGET_ID = /^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/;
const WIDGET_STATUSES = new Set(['available', 'empty', 'not_applicable', 'stale', 'unavailable', 'error']);
const FAMILY_STATUSES = new Set(['complete', 'partial', 'unavailable']);
const PROVIDER_ERRORS = new Set(['PROVIDER_NOT_CONFIGURED', 'PROVIDER_TIMEOUT', 'PROVIDER_FAILED']);

function record(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function exactKeys(value, allowed) {
  return record(value) && Object.keys(value).every((key) => allowed.includes(key));
}

function timestamp(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function fail(message) {
  throw new TypeError(`Invalid ARNA dashboard runtime response: ${message}`);
}

export function validateDashboardFamilyDiscoveryResponse(response) {
  if (!exactKeys(response, ['success', 'data']) || response.success !== true) fail('expected success envelope');
  const data = response.data;
  if (!exactKeys(data, ['contract_version', 'generated_at', 'families'])) fail('invalid discovery data keys');
  if (data.contract_version !== '1.0.0' || !timestamp(data.generated_at) || !Array.isArray(data.families)) fail('invalid discovery metadata');
  let previous = '';
  for (const family of data.families) {
    if (!exactKeys(family, ['family_id', 'visible_widget_count'])) fail('invalid family item keys');
    if (typeof family.family_id !== 'string' || !FAMILY_ID.test(family.family_id)) fail('invalid family_id');
    if (family.family_id <= previous) fail('families must be uniquely sorted by family_id');
    if (!Number.isInteger(family.visible_widget_count) || family.visible_widget_count < 1) fail('invalid visible_widget_count');
    previous = family.family_id;
  }
  return response;
}

export function validateDashboardFamilyCompositionResponse(response, expectedFamilyId) {
  if (!exactKeys(response, ['success', 'data']) || response.success !== true) fail('expected success envelope');
  const data = response.data;
  if (!exactKeys(data, ['contract_version', 'family_id', 'generated_at', 'status', 'widgets'])) fail('invalid composition data keys');
  if (data.contract_version !== '1.0.0' || !FAMILY_ID.test(data.family_id) || !timestamp(data.generated_at)) fail('invalid composition metadata');
  if (expectedFamilyId && data.family_id !== expectedFamilyId) fail('response family does not match requested family');
  if (!FAMILY_STATUSES.has(data.status) || !Array.isArray(data.widgets) || data.widgets.length === 0) fail('invalid family composition status or widgets');
  const seen = new Set();
  for (const widget of data.widgets) {
    if (!exactKeys(widget, ['id', 'status', 'value', 'freshness', 'lineage', 'error_code'])) fail('invalid widget result keys');
    if (typeof widget.id !== 'string' || !WIDGET_ID.test(widget.id) || seen.has(widget.id)) fail('invalid or duplicate widget id');
    seen.add(widget.id);
    if (!WIDGET_STATUSES.has(widget.status)) fail('unsupported widget status');
    if ((widget.status === 'available' || widget.status === 'stale') && !Object.hasOwn(widget, 'value')) fail('available/stale widget requires value');
    if ((widget.status === 'unavailable' || widget.status === 'error') && !PROVIDER_ERRORS.has(widget.error_code)) fail('unavailable/error widget requires a sanitized error_code');
    if (!exactKeys(widget.freshness, ['max_age_seconds', 'observed_at', 'is_stale'])) fail('invalid freshness keys');
    if (!Number.isInteger(widget.freshness.max_age_seconds) || widget.freshness.max_age_seconds < 0) fail('invalid max_age_seconds');
    if (widget.freshness.observed_at !== null && !timestamp(widget.freshness.observed_at)) fail('invalid observed_at');
    if (typeof widget.freshness.is_stale !== 'boolean') fail('invalid is_stale');
    if (widget.status === 'available' && widget.freshness.is_stale) fail('available widget cannot be stale');
    if (widget.status === 'stale' && !widget.freshness.is_stale) fail('stale widget requires is_stale=true');
    if (!exactKeys(widget.lineage, ['domain', 'source_key', 'calculation_version'])) fail('invalid lineage keys');
    if (typeof widget.lineage.domain !== 'string' || typeof widget.lineage.source_key !== 'string' ||
        typeof widget.lineage.calculation_version !== 'string' || widget.lineage.calculation_version.length < 1 ||
        widget.lineage.calculation_version.length > 64) fail('invalid lineage metadata');
  }
  return response;
}

export function validateDashboardApiErrorResponse(response) {
  if (!exactKeys(response, ['success', 'error']) || response.success !== false) fail('expected error envelope');
  const error = response.error;
  if (!exactKeys(error, ['code', 'message', 'request_id', 'timestamp'])) fail('invalid error keys');
  if (['code', 'message', 'request_id'].some((key) => typeof error[key] !== 'string' || error[key].length === 0) || !timestamp(error.timestamp)) {
    fail('invalid error metadata');
  }
  return response;
}
