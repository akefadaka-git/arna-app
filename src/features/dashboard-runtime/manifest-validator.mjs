const FAMILY_ID = /^db[0-9]{2}\.[a-z][a-z0-9-]*$/;
const IDENTIFIER = /^[a-z][a-z0-9]*(?:[._-][a-z0-9]+)*$/;
const AUDIENCE = /^[a-z][a-z0-9_-]*$/;

function fail(path, reason) {
  throw new TypeError(`Invalid dashboard manifest at ${path}: ${reason}.`);
}
function record(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function keys(value, expected, path) {
  const actual = Object.keys(value).sort();
  const wanted = [...expected].sort();
  if (actual.length !== wanted.length || actual.some((key, index) => key !== wanted[index])) {
    fail(path, 'missing or unsupported fields');
  }
}
function stringList(value, path, pattern) {
  if (!Array.isArray(value) || value.length === 0 || value.some((item) => typeof item !== 'string' || !pattern.test(item))) {
    fail(path, 'must be a non-empty list of valid strings');
  }
  if (new Set(value).size !== value.length) fail(path, 'must not contain duplicates');
  return value;
}
function oneOf(value, choices, path) {
  if (!choices.includes(value)) fail(path, 'unsupported value');
}

export function validateDashboardFamilyManifest(value) {
  if (!record(value)) fail('manifest', 'must be an object');
  keys(value, ['schema_version', 'family_id', 'entry_permission', 'audiences', 'widgets'], 'manifest');
  if (value.schema_version !== '1.1.0') fail('manifest.schema_version', 'unsupported schema version');
  if (typeof value.family_id !== 'string' || !FAMILY_ID.test(value.family_id)) fail('manifest.family_id', 'invalid family identifier');
  if (typeof value.entry_permission !== 'string' || !IDENTIFIER.test(value.entry_permission)) fail('manifest.entry_permission', 'invalid permission identifier');
  const familyAudiences = stringList(value.audiences, 'manifest.audiences', AUDIENCE);
  if (!Array.isArray(value.widgets) || value.widgets.length === 0) fail('manifest.widgets', 'must be a non-empty list');

  const seen = new Set();
  value.widgets.forEach((widget, index) => {
    const path = `manifest.widgets.${index}`;
    if (!record(widget)) fail(path, 'must be an object');
    keys(widget, ['id', 'provider', 'permission', 'audiences', 'scope', 'freshness', 'cache', 'empty_state', 'lineage'], path);
    for (const field of ['id', 'provider', 'permission']) {
      if (typeof widget[field] !== 'string' || !IDENTIFIER.test(widget[field])) fail(`${path}.${field}`, 'invalid identifier');
    }
    if (seen.has(widget.id)) fail(`${path}.id`, 'must be unique within family');
    seen.add(widget.id);
    const audiences = stringList(widget.audiences, `${path}.audiences`, AUDIENCE);
    if (audiences.some((audience) => !familyAudiences.includes(audience))) fail(`${path}.audiences`, 'must be a subset of family audiences');

    if (!record(widget.scope)) fail(`${path}.scope`, 'must be an object');
    keys(widget.scope, ['tenant', 'legal_entity', 'currency'], `${path}.scope`);
    oneOf(widget.scope.tenant, ['required', 'platform'], `${path}.scope.tenant`);
    oneOf(widget.scope.legal_entity, ['required', 'optional', 'not_applicable'], `${path}.scope.legal_entity`);
    oneOf(widget.scope.currency, ['required', 'optional', 'not_applicable'], `${path}.scope.currency`);

    if (!record(widget.freshness)) fail(`${path}.freshness`, 'must be an object');
    keys(widget.freshness, ['max_age_seconds'], `${path}.freshness`);
    if (!Number.isSafeInteger(widget.freshness.max_age_seconds) || widget.freshness.max_age_seconds < 0) {
      fail(`${path}.freshness.max_age_seconds`, 'must be a non-negative integer');
    }
    if (!record(widget.cache)) fail(`${path}.cache`, 'must be an object');
    keys(widget.cache, ['mode'], `${path}.cache`);
    oneOf(widget.cache.mode, ['private_no_store'], `${path}.cache.mode`);
    oneOf(widget.empty_state, ['empty', 'unavailable', 'not_applicable'], `${path}.empty_state`);

    if (!record(widget.lineage)) fail(`${path}.lineage`, 'must be an object');
    keys(widget.lineage, ['domain', 'source_key', 'calculation_version'], `${path}.lineage`);
    if (typeof widget.lineage.domain !== 'string' || !/^[a-z][a-z0-9_-]*$/.test(widget.lineage.domain)) fail(`${path}.lineage.domain`, 'invalid domain');
    if (typeof widget.lineage.source_key !== 'string' || !IDENTIFIER.test(widget.lineage.source_key)) fail(`${path}.lineage.source_key`, 'invalid source key');
    if (typeof widget.lineage.calculation_version !== 'string' || widget.lineage.calculation_version.trim() === '' || widget.lineage.calculation_version.length > 64) {
      fail(`${path}.lineage.calculation_version`, 'must be a non-empty string up to 64 characters');
    }
  });
  return value;
}
