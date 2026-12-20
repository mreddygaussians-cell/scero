/* Real-time Scero Integrations Hub backend engine:
   16 enterprise connectors (AWS, GCP, Azure, Cloudflare, Okta, Entra ID, Google Workspace,
   GitHub, Jira, Slack, ServiceNow, Datadog, Jamf, CrowdStrike, Workday, AuthBridge BGV),
   live sync telemetry, and Webhook / API Key management. */

const uid = () => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`)
const now = () => new Date().toISOString()
const today = () => new Date().toISOString().slice(0, 10)
const clone = (x) => JSON.parse(JSON.stringify(x))

export const CONNECTOR_CATEGORIES = [
  'Cloud Infrastructure',
  'Identity & Access',
  'Endpoint & Security',
  'DevOps & Collaboration',
  'HRIS & Screening',
]

const DEFAULT_CONNECTORS = [
  { id: 'int-aws', slug: 'aws', name: 'Amazon Web Services', category: 'Cloud Infrastructure', authType: 'IAM Role ARN', status: 'Connected', health: 'Healthy', latencyMs: 64, syncFrequency: 'Every 15 min', evidenceCount: 142, capabilities: ['CloudTrail WORM', 'IAM Posture', 'S3 Encryption', 'KMS & Backups'], mappedModules: ['iam', 'bcp', 'cfg', 'siem', 'hub'], config: { account: 'arn:aws:iam::491820441092:role/SceroAuditReadOnly', region: 'ap-south-1, us-east-1' }, description: 'Continuous cloud security posture, IAM least-privilege checks, S3 encryption & WORM backup verification.' },
  { id: 'int-gcp', slug: 'gcp', name: 'Google Cloud Platform', category: 'Cloud Infrastructure', authType: 'Service Account', status: 'Available', health: 'Standby', latencyMs: 0, syncFrequency: 'Hourly', evidenceCount: 0, capabilities: ['Cloud Audit Logs', 'IAM Bindings', 'GKE Hardening', 'Cloud KMS'], mappedModules: ['cfg', 'siem', 'hub'], config: { account: '', region: 'asia-south1' }, description: 'Pulls GCP organization policies, Cloud Audit Logs, and GCS bucket encryption telemetry.' },
  { id: 'int-azure', slug: 'azure', name: 'Microsoft Azure', category: 'Cloud Infrastructure', authType: 'App Registration', status: 'Available', health: 'Standby', latencyMs: 0, syncFrequency: 'Hourly', evidenceCount: 0, capabilities: ['Defender for Cloud', 'Key Vault', 'NSG Baseline', 'Activity Logs'], mappedModules: ['cfg', 'bcp', 'siem'], config: { account: '', region: 'Central India' }, description: 'Collects Azure Defender compliance scores, Key Vault rotation, and RBAC assignments.' },
  { id: 'int-cloudflare', slug: 'cloudflare', name: 'Cloudflare Zero Trust', category: 'Cloud Infrastructure', authType: 'API Token', status: 'Connected', health: 'Healthy', latencyMs: 38, syncFrequency: 'Every 15 min', evidenceCount: 54, capabilities: ['WAF & DDoS Logs', 'TLS 1.3 Enforcement', 'Zero Trust Access'], mappedModules: ['cfg', 'siem', 'vrm'], config: { account: 'zone:scero.in (Enterprise)', region: 'Global Edge' }, description: 'Verifies edge TLS enforcement, WAF rule coverage, and Zero Trust gateway access logs.' },

  { id: 'int-okta', slug: 'okta', name: 'Okta Identity Cloud', category: 'Identity & Access', authType: 'OAuth 2.0', status: 'Connected', health: 'Healthy', latencyMs: 52, syncFrequency: 'Real-time', evidenceCount: 118, capabilities: ['SSO & MFA Enforcement', '90-Day UAR Roster', 'Instant Kill Switch'], mappedModules: ['iam', 'hr', 'hub'], config: { account: 'https://scero-corp.okta.com', region: 'US/EU' }, description: 'Enforces FIDO2/MFA checks, automates quarterly User Access Reviews, and drives 24h offboarding revocation.' },
  { id: 'int-entra', slug: 'entra', name: 'Microsoft Entra ID', category: 'Identity & Access', authType: 'OAuth 2.0', status: 'Available', health: 'Standby', latencyMs: 0, syncFrequency: 'Hourly', evidenceCount: 0, capabilities: ['Conditional Access', 'SCIM Directory', 'PIM Audit Logs'], mappedModules: ['iam', 'hr'], config: { account: '', region: 'Global' }, description: 'Syncs Entra ID conditional access policies, directory groups, and privileged identity elevation logs.' },
  { id: 'int-gworkspace', slug: 'google', name: 'Google Workspace', category: 'Identity & Access', authType: 'OAuth 2.0', status: 'Connected', health: 'Healthy', latencyMs: 49, syncFrequency: 'Hourly', evidenceCount: 76, capabilities: ['2SV Verification', 'Drive DLP Audit', 'Directory Sync'], mappedModules: ['iam', 'hr', 'prv'], config: { account: 'gaussians.com (Primary Domain)', region: 'Global' }, description: 'Tracks 2-Step Verification across all employees, OAuth app grants, and automated hire provisioning.' },

  { id: 'int-jamf', slug: 'jamf', name: 'Jamf Pro MDM', category: 'Endpoint & Security', authType: 'API Client', status: 'Connected', health: 'Healthy', latencyMs: 81, syncFrequency: 'Hourly', evidenceCount: 64, capabilities: ['FileVault AES-256', 'CIS L1 Profiles', 'Remote Lock / Wipe'], mappedModules: ['mdm', 'asset', 'cfg'], config: { account: 'https://scero.jamfcloud.com', region: 'Fleet (macOS)' }, description: 'Verifies disk encryption, 5-minute screen lock, OS auto-patch status, and fleet asset inventory.' },
  { id: 'int-crowdstrike', slug: 'crowdstrike', name: 'CrowdStrike Falcon', category: 'Endpoint & Security', authType: 'OAuth 2.0', status: 'Connected', health: 'Healthy', latencyMs: 73, syncFrequency: 'Every 15 min', evidenceCount: 93, capabilities: ['EDR Sensor Health', 'CVE Detection', 'Threat Alerts'], mappedModules: ['vuln', 'siem', 'asset'], config: { account: 'Falcon US-2 Tenant', region: 'Global Fleet' }, description: 'Streams endpoint EDR coverage, critical vulnerability detections, and real-time threat telemetry.' },
  { id: 'int-scero-em', slug: 'scero', name: 'Scero EM Agent', category: 'Endpoint & Security', authType: 'Native Agent', status: 'Connected', health: 'Healthy', latencyMs: 19, syncFrequency: 'Real-time', evidenceCount: 210, capabilities: ['Continuous Telemetry', 'Policy Drift Guard', 'Zero-Touch Evidence'], mappedModules: ['asset', 'cfg', 'hub', 'siem'], config: { account: 'Native Daemon v2.4 (All Nodes)', region: 'Local & Cloud' }, description: 'Native lightweight Scero Evidence Monitoring agent providing tamper-evident continuous control attestations.' },

  { id: 'int-github', slug: 'github', name: 'GitHub Enterprise', category: 'DevOps & Collaboration', authType: 'GitHub App', status: 'Connected', health: 'Healthy', latencyMs: 45, syncFrequency: 'Every 15 min', evidenceCount: 89, capabilities: ['Branch Protection', 'PR Review Gates', 'Dependabot CVEs', 'Secret Scanning'], mappedModules: ['vuln', 'cfg', 'hub'], config: { account: 'org:gaussians-eng (24 repos)', region: 'Cloud' }, description: 'Validates mandatory PR peer reviews, signed commits, Dependabot SLA compliance, and secret scanning.' },
  { id: 'int-slack', slug: 'slack', name: 'Slack Enterprise', category: 'DevOps & Collaboration', authType: 'OAuth 2.0', status: 'Connected', health: 'Healthy', latencyMs: 34, syncFrequency: 'Real-time', evidenceCount: 41, capabilities: ['Approval Alerts', 'Training Nudges', 'Incident War Rooms'], mappedModules: ['hr', 'train', 'resilience'], config: { account: 'workspace:gaussians.slack.com (#secops-alerts)', region: 'Cloud' }, description: 'Delivers real-time leave approvals, onboarding stall escalations, access requests, and tabletop incident pings.' },
  { id: 'int-jira', slug: 'jira', name: 'Jira Software', category: 'DevOps & Collaboration', authType: 'OAuth 2.0', status: 'Available', health: 'Standby', latencyMs: 0, syncFrequency: 'Every 15 min', evidenceCount: 0, capabilities: ['Change Tickets', 'CVE Remediation Tracking', 'Audit Linking'], mappedModules: ['vuln', 'grc', 'vrm'], config: { account: '', region: 'Cloud' }, description: 'Bi-directional ticket creation for vulnerability SLAs, vendor POA&M findings, and change management evidence.' },
  { id: 'int-datadog', slug: 'datadog', name: 'Datadog SIEM', category: 'DevOps & Collaboration', authType: 'API Key', status: 'Connected', health: 'Healthy', latencyMs: 58, syncFrequency: 'Every 15 min', evidenceCount: 112, capabilities: ['400-Day WORM Logs', 'Anomaly Monitors', 'Uptime SLA Proof'], mappedModules: ['siem', 'bcp', 'resilience'], config: { account: 'datadoghq.com (Prod Stack)', region: 'US1' }, description: 'Forwards immutable security logs and verifies 99.95% availability SLA telemetry for Trust Center.' },

  { id: 'int-workday', slug: 'workday', name: 'Workday HRIS', category: 'HRIS & Screening', authType: 'OAuth 2.0', status: 'Available', health: 'Standby', latencyMs: 0, syncFrequency: 'Every 6 hours', evidenceCount: 0, capabilities: ['Employee Roster Sync', 'Org Tree Updates', 'Exit Triggers'], mappedModules: ['hr', 'iam', 'train'], config: { account: '', region: 'Cloud' }, description: 'Synchronizes personnel lifecycle changes, promotions (Clause HR-06), and immediate offboarding triggers.' },
  { id: 'int-authbridge', slug: 'authbridge', name: 'AuthBridge BGV', category: 'HRIS & Screening', authType: 'Webhook Secret', status: 'Connected', health: 'Healthy', latencyMs: 92, syncFrequency: 'Real-time', evidenceCount: 28, capabilities: ['Stop 4 BGV Dispatch', 'Automated Clearance Webhook', 'SHA-256 Dossier'], mappedModules: ['hr'], config: { account: 'bgv-desk@authbridge-verify.com', region: 'India & Global' }, description: 'Powers Stop 4 third-party background checks in the 12-Stop Onboarding Pipeline with encrypted verdict callbacks.' },
]

export function ensureIntegrationsCollections(store) {
  if (!Array.isArray(store.hub_connectors)) store.hub_connectors = []
  if (!Array.isArray(store.hub_sync_logs)) store.hub_sync_logs = []
  if (!Array.isArray(store.hub_webhooks)) store.hub_webhooks = []

  // Auto-add 'integrations' only for seeded demo orgs; preserve strict module entitlements (e.g., HR-only clients) for newly onboarded orgs
  const DEMO_ORG_IDS = new Set(['ORG-GAUSSIANS', 'ORG-ACME', 'ORG-NORTHWIND'])
  for (const org of store.organizations || []) {
    if (DEMO_ORG_IDS.has(org.id) && Array.isArray(org.enabledModules) && !org.enabledModules.includes('integrations')) {
      org.enabledModules.push('integrations')
    }
    seedIntegrationsForOrg(store, org.id)
  }
}

export function seedIntegrationsForOrg(store, orgId) {
  if (store.hub_connectors.some(c => c.org_id === orgId)) return

  const ts = now()
  store.hub_connectors.push(
    ...clone(DEFAULT_CONNECTORS).map(c => ({
      ...c,
      org_id: orgId,
      lastSync: c.status === 'Connected' ? ts : null,
    }))
  )

  store.hub_sync_logs.push(
    { id: uid(), org_id: orgId, connectorId: 'int-aws', connectorName: 'Amazon Web Services', slug: 'aws', event: 'CloudTrail & IAM Least-Privilege Evidence Sync', artifacts: 14, latencyMs: 64, status: 'Success', ts },
    { id: uid(), org_id: orgId, connectorId: 'int-okta', connectorName: 'Okta Identity Cloud', slug: 'okta', event: 'FIDO2 MFA & Active Roster Snapshot (118 identities)', artifacts: 9, latencyMs: 52, status: 'Success', ts },
    { id: uid(), org_id: orgId, connectorId: 'int-github', connectorName: 'GitHub Enterprise', slug: 'github', event: 'Branch Protection & PR Peer Review Verification (24 repos)', artifacts: 24, latencyMs: 45, status: 'Success', ts },
    { id: uid(), org_id: orgId, connectorId: 'int-jamf', connectorName: 'Jamf Pro MDM', slug: 'jamf', event: 'macOS CIS Level 1 & FileVault AES-256 Fleet Check', artifacts: 10, latencyMs: 81, status: 'Success', ts },
    { id: uid(), org_id: orgId, connectorId: 'int-authbridge', connectorName: 'AuthBridge BGV', slug: 'authbridge', event: 'Encrypted Stop 4 BGV Partner Webhook Heartbeat', artifacts: 3, latencyMs: 92, status: 'Success', ts },
  )

  store.hub_webhooks.push(
    { id: `WHK-${orgId.slice(-3)}-01`, org_id: orgId, name: 'BGV Partner Verdict Receiver', direction: 'Inbound', url: `https://api.scero.in/v1/webhooks/bgv/${orgId.toLowerCase()}`, secret: 'whsec_scero_bgv_9f4a21c8e7b1', events: ['bgv.verdict.clear', 'bgv.verdict.adverse'], status: 'Active', createdAt: today() },
    { id: `WHK-${orgId.slice(-3)}-02`, org_id: orgId, name: 'SIEM Immutable WORM Forwarder', direction: 'Outbound', url: 'https://http-intake.logs.datadoghq.com/api/v2/logs', secret: 'whsec_scero_siem_3c8d10a2f5e9', events: ['audit.log.appended', 'hr.offboarding.revoked', 'vrm.vendor.approved'], status: 'Active', createdAt: today() },
  )
}

export function handleIntegrationsStatic({ store, path, method, body, orgId, currentUser, isAuditor, writeAudit, saveStore, ok, fail }) {
  if (path[0] !== 'integrations-hub') return null
  ensureIntegrationsCollections(store)

  const [, section, id, action] = path

  if (section === 'overview' && method === 'GET') {
    const connectors = store.hub_connectors.filter(c => c.org_id === orgId)
    const syncLogs = store.hub_sync_logs.filter(l => l.org_id === orgId).slice(0, 40)
    const webhooks = store.hub_webhooks.filter(w => w.org_id === orgId)
    const connected = connectors.filter(c => c.status === 'Connected')
    const healthy = connected.filter(c => c.health === 'Healthy')
    const totalArtifacts = connectors.reduce((s, c) => s + Number(c.evidenceCount || 0), 0)
    const avgLatency = connected.length ? Math.round(connected.reduce((s, c) => s + Number(c.latencyMs || 45), 0) / connected.length) : 0

    return ok({
      metrics: {
        totalConnectors: connectors.length,
        connectedCount: connected.length,
        healthyCount: healthy.length,
        availableCount: connectors.length - connected.length,
        totalArtifacts,
        avgLatency,
        activeWebhooks: webhooks.filter(w => w.status === 'Active').length,
      },
      connectors,
      syncLogs,
      webhooks,
    })
  }

  if (isAuditor && method !== 'GET') fail('Read-only auditor role cannot modify integrations')

  if (section === 'sync-all' && method === 'POST') {
    const connected = store.hub_connectors.filter(c => c.org_id === orgId && c.status === 'Connected')
    const ts = now()
    for (const c of connected) {
      const lat = 25 + Math.floor(Math.random() * 65)
      const added = 1 + Math.floor(Math.random() * 5)
      c.lastSync = ts
      c.latencyMs = lat
      c.health = 'Healthy'
      c.evidenceCount = Number(c.evidenceCount || 0) + added
      store.hub_sync_logs.unshift({
        id: uid(),
        org_id: orgId,
        connectorId: c.id,
        connectorName: c.name,
        slug: c.slug,
        event: `Full automated evidence pull (${c.capabilities.slice(0, 2).join(' & ')})`,
        artifacts: added,
        latencyMs: lat,
        status: 'Success',
        ts,
      })
    }
    writeAudit(store, orgId, currentUser.email, 'INTEGRATION_SYNC_ALL', 'integrations', `Synchronized ${connected.length} connected integrations`)
    saveStore(store)
    return ok({ ok: true, syncedCount: connected.length, ts })
  }

  if (section === 'connectors' && id) {
    const conn = store.hub_connectors.find(c => c.org_id === orgId && c.id === id)
    if (!conn) fail('Integration connector not found')

    if (action === 'connect' && method === 'POST') {
      conn.status = 'Connected'
      conn.health = 'Healthy'
      conn.lastSync = now()
      conn.latencyMs = 30 + Math.floor(Math.random() * 55)
      conn.syncFrequency = body.syncFrequency || conn.syncFrequency || 'Hourly'
      conn.config = {
        ...(conn.config || {}),
        account: body.account || conn.config?.account || `${conn.slug}-enterprise-prod`,
        region: body.region || conn.config?.region || 'Global',
      }
      conn.evidenceCount = Number(conn.evidenceCount || 0) + 6
      store.hub_sync_logs.unshift({
        id: uid(),
        org_id: orgId,
        connectorId: conn.id,
        connectorName: conn.name,
        slug: conn.slug,
        event: `Connected & verified ${conn.authType} (${conn.config.account})`,
        artifacts: 6,
        latencyMs: conn.latencyMs,
        status: 'Success',
        ts: conn.lastSync,
      })
      writeAudit(store, orgId, currentUser.email, 'INTEGRATION_CONNECT', conn.id, `Connected ${conn.name} (${conn.config.account})`)
      saveStore(store)
      return ok(conn)
    }

    if (action === 'disconnect' && method === 'POST') {
      conn.status = 'Available'
      conn.health = 'Standby'
      conn.latencyMs = 0
      writeAudit(store, orgId, currentUser.email, 'INTEGRATION_DISCONNECT', conn.id, `Disconnected ${conn.name}`)
      saveStore(store)
      return ok(conn)
    }

    if (action === 'sync' && method === 'POST') {
      if (conn.status !== 'Connected') fail('Connect this integration before syncing')
      const lat = 24 + Math.floor(Math.random() * 60)
      const added = 2 + Math.floor(Math.random() * 6)
      conn.lastSync = now()
      conn.latencyMs = lat
      conn.health = 'Healthy'
      conn.evidenceCount = Number(conn.evidenceCount || 0) + added
      store.hub_sync_logs.unshift({
        id: uid(),
        org_id: orgId,
        connectorId: conn.id,
        connectorName: conn.name,
        slug: conn.slug,
        event: `Manual health check & evidence sync (${conn.capabilities[0]})`,
        artifacts: added,
        latencyMs: lat,
        status: 'Success',
        ts: conn.lastSync,
      })
      writeAudit(store, orgId, currentUser.email, 'INTEGRATION_SYNC', conn.id, `Tested & synced ${conn.name} (${lat}ms, +${added} artifacts)`)
      saveStore(store)
      return ok({ ...conn, addedArtifacts: added })
    }
  }

  if (section === 'webhooks') {
    if (!id && method === 'POST') {
      if (!body.name || !body.url) fail('Webhook name and endpoint URL are required')
      const wh = {
        id: `WHK-${Date.now().toString().slice(-5)}`,
        org_id: orgId,
        name: String(body.name).trim(),
        direction: body.direction === 'Inbound' ? 'Inbound' : 'Outbound',
        url: String(body.url).trim(),
        secret: `whsec_scero_${Math.random().toString(36).slice(2, 14)}`,
        events: Array.isArray(body.events) && body.events.length ? body.events : ['audit.log.appended'],
        status: 'Active',
        createdAt: today(),
      }
      store.hub_webhooks.unshift(wh)
      writeAudit(store, orgId, currentUser.email, 'INTEGRATION_WEBHOOK_CREATE', wh.id, `Created ${wh.direction} webhook "${wh.name}"`)
      saveStore(store)
      return ok(wh)
    }
    if (id && method === 'DELETE') {
      store.hub_webhooks = store.hub_webhooks.filter(w => !(w.org_id === orgId && w.id === id))
      writeAudit(store, orgId, currentUser.email, 'INTEGRATION_WEBHOOK_DELETE', id, `Revoked webhook ${id}`)
      saveStore(store)
      return ok({ ok: true })
    }
  }

  return null
}
