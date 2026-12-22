function record(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function nonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateDashboardNodeDiscoveryV2(value) {
  if (!record(value) || value.contract_version !== '2.0.0' || !nonEmpty(value.generated_at) || !Array.isArray(value.nodes)) {
    throw new Error('Dashboard node discovery contract is invalid.');
  }
  const nodes = value.nodes;
  const ids = new Set();
  for (const candidate of nodes) {
    if (!record(candidate) || !nonEmpty(candidate.node_id) ||
        !['global', 'executive', 'platform', 'application', 'domain', 'department', 'functional', 'audience_view'].includes(String(candidate.node_type)) ||
        !nonEmpty(candidate.label_key) ||
        !['draft', 'active', 'suspended', 'retired'].includes(String(candidate.lifecycle_state)) ||
        !Array.isArray(candidate.audience_profile_ids) || !Number.isInteger(candidate.metadata_version)) {
      throw new Error('Dashboard node metadata is invalid.');
    }
    if (ids.has(candidate.node_id)) throw new Error('Dashboard node identifiers must be unique.');
    ids.add(candidate.node_id);
  }
  const byId = new Map(nodes.map(item => [String(item.node_id), item]));
  for (const candidate of nodes) {
    const type = String(candidate.node_type);
    const parentId = candidate.parent_node_id;
    if (parentId === null && type !== 'global') throw new Error('Only the global node may be a root.');
    if (parentId !== null && (!nonEmpty(parentId) || !byId.has(parentId))) {
      throw new Error('Dashboard discovery graph contains an unresolved parent.');
    }
    const canonicalIds = { global: 'global:main', executive: 'executive:main', platform: 'platform:main' };
    if (canonicalIds[type] && candidate.node_id !== canonicalIds[type]) throw new Error('Dashboard node identity does not match its type.');
    if (type === 'application' && candidate.node_id !== 'app:' + String(candidate.application_slug)) {
      throw new Error('Dashboard application node identity is invalid.');
    }
    if (parentId !== null) {
      const parent = byId.get(String(parentId));
      if (!parent) throw new Error('Dashboard discovery graph contains an unresolved parent.');
      const allowed = {
        executive: ['global'], platform: ['executive'], application: ['platform'],
        domain: ['application'], department: ['application', 'domain'], functional: ['domain', 'department'], audience_view: ['executive'],
      };
      if (!allowed[type]?.includes(String(parent.node_type))) throw new Error('Dashboard node parent type is invalid.');
    }
    const seen = new Set([String(candidate.node_id)]);
    let cursor = parentId === null ? null : String(parentId);
    while (cursor !== null) {
      if (seen.has(cursor)) throw new Error('Dashboard discovery graph contains a cycle.');
      seen.add(cursor);
      const parent = byId.get(cursor);
      cursor = parent && typeof parent.parent_node_id === 'string' ? parent.parent_node_id : null;
    }
  }
}

export function validateDashboardCompositionV2(value, nodeId) {
  if (!record(value) || value.contract_version !== '2.0.0' || value.node_id !== nodeId ||
      !nonEmpty(value.manifest_version) || !nonEmpty(value.generated_at) ||
      !['complete', 'partial', 'unavailable'].includes(String(value.status)) || !Array.isArray(value.widgets)) {
    throw new Error('Dashboard composition contract is invalid.');
  }
  const seen = new Set();
  for (const widget of value.widgets) {
    if (!record(widget) || !nonEmpty(widget.widget_id) ||
        !['available', 'empty', 'not_applicable', 'stale', 'unavailable', 'error'].includes(String(widget.status)) ||
        !nonEmpty(widget.generated_at) || !record(widget.lineage)) {
      throw new Error('Dashboard widget runtime contract is invalid.');
    }
    if (seen.has(widget.widget_id)) throw new Error('Dashboard widget identifiers must be unique.');
    seen.add(widget.widget_id);
  }
}
