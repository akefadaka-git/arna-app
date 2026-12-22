function record(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function timestamp(value) {
  return nonEmpty(value) && !Number.isNaN(Date.parse(value)) && /^\\d{4}-\\d{2}-\\d{2}T/.test(value);
}

function uniqueStrings(value) {
  return Array.isArray(value) && value.every(nonEmpty) && new Set(value).size === value.length;
}

function validLineage(value) {
  if (!record(value) || !nonEmpty(value.source_domain) || !nonEmpty(value.source_key) ||
      !nonEmpty(value.calculation_version)) return false;
  return value.source_table_refs === undefined || uniqueStrings(value.source_table_refs);
}

function validNodeIdentity(node) {
  const canonical = { global: 'global:main', executive: 'executive:main', platform: 'platform:main' };
  if (canonical[node.node_type] && node.node_id !== canonical[node.node_type]) return false;
  if (node.node_type === 'application') {
    return nonEmpty(node.application_slug) && node.node_id === 'app:' + node.application_slug &&
      nonEmpty(node.application_id);
  }
  if (node.node_type === 'domain') return /^domain:D(0[1-9]|[12][0-9]|30)$/.test(node.node_id) && /^D(0[1-9]|[12][0-9]|30)$/.test(node.domain_id ?? '');
  if (node.node_type === 'global' || node.node_type === 'executive' || node.node_type === 'platform') return true;
  return nonEmpty(node.node_id);
}

export function validateDashboardNodeDiscoveryV2(value) {
  if (!record(value) || value.contract_version !== '2.0.0' || !timestamp(value.generated_at) || !Array.isArray(value.nodes)) {
    throw new Error('Dashboard node discovery contract is invalid.');
  }
  const nodes = value.nodes;
  const ids = new Set();
  for (const candidate of nodes) {
    if (!record(candidate) || !nonEmpty(candidate.node_id) ||
        !['global', 'executive', 'platform', 'application', 'domain', 'department', 'functional', 'audience_view'].includes(candidate.node_type) ||
        !nonEmpty(candidate.label_key) ||
        !['draft', 'active', 'suspended', 'retired'].includes(candidate.lifecycle_state) ||
        !uniqueStrings(candidate.audience_profile_ids) ||
        !(candidate.parent_node_id === null || nonEmpty(candidate.parent_node_id)) ||
        !(candidate.application_id === null || nonEmpty(candidate.application_id)) ||
        !(candidate.application_slug === null || /^[a-z0-9-]+$/.test(candidate.application_slug)) ||
        !(candidate.domain_id === null || /^D(0[1-9]|[12][0-9]|30)$/.test(candidate.domain_id)) ||
        !(candidate.dashboard_family_id === null || /^DB(0[1-9]|[12][0-9]|30)$/.test(candidate.dashboard_family_id)) ||
        !(candidate.entry_permission === null || nonEmpty(candidate.entry_permission)) ||
        !(candidate.feature_flag === null || nonEmpty(candidate.feature_flag)) ||
        !Number.isInteger(candidate.sort_order) || candidate.sort_order < 0 ||
        !Number.isInteger(candidate.metadata_version) || candidate.metadata_version < 1 ||
        !validNodeIdentity(candidate)) {
      throw new Error('Dashboard node metadata is invalid.');
    }
    if (ids.has(candidate.node_id)) throw new Error('Dashboard node identifiers must be unique.');
    ids.add(candidate.node_id);
  }
  if (nodes.length > 0 && !ids.has('global:main')) throw new Error('Dashboard discovery graph requires the global root.');
  const byId = new Map(nodes.map(item => [item.node_id, item]));
  for (const candidate of nodes) {
    const type = candidate.node_type;
    const parentId = candidate.parent_node_id;
    if (parentId === null && (type !== 'global' || candidate.node_id !== 'global:main')) {
      throw new Error('Only the global node may be a root.');
    }
    if (parentId !== null && !byId.has(parentId)) throw new Error('Dashboard discovery graph contains an unresolved parent.');
    const canonicalParents = { executive: 'global:main', platform: 'executive:main' };
    if (canonicalParents[type] && parentId !== canonicalParents[type]) throw new Error('Dashboard node parent identity is invalid.');
    if (parentId !== null) {
      const parent = byId.get(parentId);
      const allowed = {
        executive: ['global'], platform: ['executive'], application: ['platform'],
        domain: ['application'], department: ['application', 'domain'],
        functional: ['domain', 'department'], audience_view: ['executive'],
      };
      if (!allowed[type]?.includes(parent.node_type)) throw new Error('Dashboard node parent type is invalid.');
    }
    const seen = new Set([candidate.node_id]);
    let cursor = parentId;
    while (cursor !== null) {
      if (seen.has(cursor)) throw new Error('Dashboard discovery graph contains a cycle.');
      seen.add(cursor);
      cursor = byId.get(cursor)?.parent_node_id ?? null;
    }
    if (['domain', 'department', 'functional'].includes(type)) {
      let owner = parentId;
      while (owner !== null && byId.get(owner)?.node_type !== 'application') {
        owner = byId.get(owner)?.parent_node_id ?? null;
      }
      const application = owner === null ? null : byId.get(owner);
      if (!application || candidate.application_id !== application.application_id ||
          candidate.application_slug !== application.application_slug) {
        throw new Error('Dashboard node does not match its owning application.');
      }
    }
  }
}

export function validateDashboardCompositionV2(value, nodeId) {
  if (!record(value) || value.contract_version !== '2.0.0' || value.node_id !== nodeId ||
      !nonEmpty(value.manifest_version) || !timestamp(value.generated_at) ||
      !['complete', 'partial', 'unavailable'].includes(value.status) || !Array.isArray(value.widgets)) {
    throw new Error('Dashboard composition contract is invalid.');
  }
  const seen = new Set();
  for (const widget of value.widgets) {
    if (!record(widget) || !nonEmpty(widget.widget_id) ||
        !['available', 'empty', 'not_applicable', 'stale', 'unavailable', 'error'].includes(widget.status) ||
        !timestamp(widget.generated_at) ||
        !(widget.observed_at === null || timestamp(widget.observed_at)) ||
        !validLineage(widget.lineage)) {
      throw new Error('Dashboard widget runtime contract is invalid.');
    }
    if (seen.has(widget.widget_id)) throw new Error('Dashboard widget identifiers must be unique.');
    seen.add(widget.widget_id);
    if (widget.status === 'available' && !Object.prototype.hasOwnProperty.call(widget, 'value')) {
      throw new Error('Available dashboard widgets must include a value.');
    }
  }
}
