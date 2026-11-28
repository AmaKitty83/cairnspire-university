import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, getSeedAllowlistEntries } from '../firebase';
import {
  ACTIVE_ONLINE_HALL_IDS,
  CONVENTION_BRIEFS,
  GOVERNMENT_BRANCH_IDS,
  STAGE2_WAVE1_ONLINE_IDS,
} from '../data/departmentRosters';

export type DepartmentStatus = 'recruiting' | 'seated' | 'active' | 'paused';
export type Gate1Status =
  | 'draft'
  | 'pending'
  | 'review'
  | 'passed'
  | 'approved'
  | 'rejected'
  | 'needs_revision';
export type Gate2Status = 'pending' | 'ratified' | 'rejected';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type PermitStatus = 'pending' | 'approved' | 'denied' | 'executed' | 'revoked';
export type ConductCategory =
  | 'audit'
  | 'policy_violation'
  | 'watchdog_alert'
  | 'remediation'
  | 'permit_audit'
  | 'governance'
  | 'incident'
  | 'commendation';
export type ConductSeverity = 'info' | 'low' | 'medium' | 'high' | 'critical';
export type SkillScope = 'campus' | 'department' | 'local' | 'external' | 'restricted';
export type SkillStatus = 'draft' | 'active' | 'under_review' | 'deprecated' | 'revoked';
export type BridgeType =
  | 'comfyui'
  | 'agent_zero'
  | 'mcp'
  | 'ollama'
  | 'llm'
  | 'gpu_worker'
  | 'api'
  | 'custom';
export type BridgeStatus =
  | 'online'
  | 'offline'
  | 'degraded'
  | 'standby'
  | 'maintenance'
  | 'quarantined';

export interface DepartmentRecord {
  id: string;
  repName: string;
  status: DepartmentStatus;
  notes: string;
  updatedAt?: Timestamp | null;
  updatedBy: string;
}

export interface GovernanceProposal {
  id: string;
  title: string;
  articleRef: string;
  summary: string;
  body: string;
  proposedByDept: string;
  gate1Status: Gate1Status;
  gate1Notes: string;
  gate2Status: Gate2Status;
  gate2DecidedAt?: Timestamp | null;
  gate2DecidedBy?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
  createdBy: string;
  updatedBy: string;
}

export interface PermitRecord {
  id: string;
  title: string;
  departmentId: string;
  requestedBy: string;
  actionType: string;
  details: string;
  riskLevel: RiskLevel;
  status: PermitStatus;
  createdAt?: Timestamp | null;
  decisionNote: string;
  decidedBy: string;
  decidedAt?: Timestamp | null;
  expiresAt?: Timestamp | null;
  executedAt?: Timestamp | null;
  executedBy?: string;
  revokedAt?: Timestamp | null;
  revokedBy?: string;
}

export interface ConductLogRecord {
  id: string;
  category: ConductCategory;
  severity: ConductSeverity;
  departmentId: string;
  actor: string;
  summary: string;
  remediationOrder: string;
  createdAt?: Timestamp | null;
}

export interface SkillRegistryRecord {
  id: string;
  name: string;
  scope: SkillScope;
  departmentId: string;
  description: string;
  status: SkillStatus;
  location: string;
  updatedAt?: Timestamp | null;
  updatedBy: string;
}

export interface AirBridgeRecord {
  id: string;
  name: string;
  host: string;
  type: BridgeType;
  status: BridgeStatus;
  hardware: string;
  notes: string;
  updatedAt?: Timestamp | null;
  updatedBy: string;
}

export interface AccessRoleRecord {
  email: string;
  role: 'university' | 'guest' | 'family';
  displayName: string;
  notes: string;
  updatedAt?: Timestamp | null;
  updatedBy: string;
}

export function formatTimestamp(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return 'Just now';
  return ts.toDate().toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Convert any email or operator identifier to a safe, email-free display name for Cairns & logs. */
export function toSafeActorDisplayName(actorOrEmail: string): string {
  const clean = actorOrEmail.trim();
  if (!clean) return 'Campus Operator';
  if (!clean.includes('@')) return clean.slice(0, 120);
  const lower = clean.toLowerCase();
  if (lower === 'amarette83@gmail.com') return 'Chancellor Amarette';
  const local = clean.split('@')[0] || 'Campus Operator';
  const formatted = local
    .replace(/[._-]+/g, ' ')
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .trim();
  if (!formatted) return 'Campus Operator';
  return formatted.charAt(0).toUpperCase() + formatted.slice(1).slice(0, 119);
}

export function getRatifiedConstitutionArticleCount(proposals: GovernanceProposal[]): number {
  const ratifiedArticles = new Set<string>();
  for (const p of proposals) {
    const gate1Ok = p.gate1Status === 'passed' || p.gate1Status === 'approved';
    const gate2Ok = p.gate2Status === 'ratified';
    if (!gate1Ok || !gate2Ok) continue;
    const match = p.articleRef.trim().match(/^Constitution\s+(?:Article\s+)?([IVX]+)\b/i);
    if (match) ratifiedArticles.add(match[1].toUpperCase());
  }
  return ratifiedArticles.size;
}

export function isCampusConstitutionRatified(proposals: GovernanceProposal[]): boolean {
  if (getRatifiedConstitutionArticleCount(proposals) >= 12) return true;
  return proposals.some((p) => {
    const gate1Ok = p.gate1Status === 'passed' || p.gate1Status === 'approved';
    const gate2Ok = p.gate2Status === 'ratified';
    const isConsolidated =
      /full campus constitution|campus constitution \(consolidated\)/i.test(p.title) ||
      /^constitution\s*$/i.test(p.articleRef.trim());
    return gate1Ok && gate2Ok && isConsolidated;
  });
}

// ============================================================================
// REALTIME SUBSCRIPTIONS
// ============================================================================

export function subscribeDepartments(
  cb: (items: Record<string, DepartmentRecord>) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'campus_departments'),
    (snap) => {
      const map: Record<string, DepartmentRecord> = {};
      snap.forEach((d) => {
        map[d.id] = { id: d.id, ...(d.data() as Omit<DepartmentRecord, 'id'>) };
      });
      cb(map);
    },
    (err) => onError?.(err)
  );
}

export function subscribeProposals(
  cb: (items: GovernanceProposal[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'governance_proposals'), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GovernanceProposal, 'id'>) })));
    },
    (err) => onError?.(err)
  );
}

export function subscribePermits(
  cb: (items: PermitRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'permits'), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PermitRecord, 'id'>) })));
    },
    (err) => onError?.(err)
  );
}

export function subscribeConductLogs(
  cb: (items: ConductLogRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'conduct_logs'), orderBy('createdAt', 'desc'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ConductLogRecord, 'id'>) })));
    },
    (err) => onError?.(err)
  );
}

export function subscribeSkills(
  cb: (items: SkillRegistryRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'skills_registry'),
    (snap) => {
      const rows = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<SkillRegistryRecord, 'id'>) }))
        .sort((a, b) => a.name.localeCompare(b.name));
      cb(rows);
    },
    (err) => onError?.(err)
  );
}

export function subscribeAirBridges(
  cb: (items: AirBridgeRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'air_bridges'),
    (snap) => {
      const rows = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<AirBridgeRecord, 'id'>) }))
        .sort((a, b) => a.name.localeCompare(b.name));
      cb(rows);
    },
    (err) => onError?.(err)
  );
}

export function subscribeAccessRoles(
  cb: (items: AccessRoleRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'access_roles'),
    (snap) => {
      const rows = snap.docs
        .map((d) => ({ email: d.id, ...(d.data() as Omit<AccessRoleRecord, 'email'>) }))
        .sort((a, b) => a.email.localeCompare(b.email));
      cb(rows);
    },
    (err) => onError?.(err)
  );
}

// ============================================================================
// MUTATIONS (100% ALIGNED TO firestore.rules)
// ============================================================================

export async function saveDepartmentRecord(
  deptId: string,
  repName: string,
  status: DepartmentStatus,
  notes: string,
  actorEmail: string
): Promise<void> {
  const email = actorEmail.trim().toLowerCase();
  const cleanName = repName.trim();
  if (!cleanName) throw new Error('Representative name cannot be empty.');
  await setDoc(doc(db, 'campus_departments', deptId), {
    repName: cleanName.slice(0, 120),
    status,
    notes: notes.trim().slice(0, 2000),
    updatedAt: serverTimestamp(),
    updatedBy: email,
  });
  await appendConductLog({
    category: 'governance',
    severity: 'info',
    departmentId: deptId,
    actor: email,
    summary: `Updated Department Head for ${deptId}: ${cleanName} (${status}).`,
    remediationOrder: '',
  });
}

export async function createProposal(
  input: {
    title: string;
    articleRef: string;
    summary: string;
    body: string;
    proposedByDept: string;
  },
  actorEmail: string
): Promise<void> {
  const email = actorEmail.trim().toLowerCase();
  await addDoc(collection(db, 'governance_proposals'), {
    title: input.title.trim().slice(0, 200),
    articleRef: input.articleRef.trim().slice(0, 100),
    summary: input.summary.trim().slice(0, 500),
    body: input.body.trim().slice(0, 20000),
    proposedByDept: input.proposedByDept,
    gate1Status: 'pending' as Gate1Status,
    gate1Notes: 'Awaiting Antigravity Gate 1 technical audit.',
    gate2Status: 'pending' as Gate2Status,
    gate2DecidedAt: null,
    gate2DecidedBy: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    createdBy: email,
    updatedBy: email,
  });
  await appendConductLog({
    category: 'governance',
    severity: 'info',
    departmentId: input.proposedByDept,
    actor: email,
    summary: `Submitted governance proposal: "${input.title.trim()}" (${input.articleRef.trim() || 'New Article'}).`,
    remediationOrder: '',
  });
}

export async function recordProposalGate1Audit(
  proposalId: string,
  proposalTitle: string,
  gate1Status: Gate1Status,
  gate1Notes: string,
  chancellorEmail: string
): Promise<void> {
  const email = chancellorEmail.trim().toLowerCase();
  await updateDoc(doc(db, 'governance_proposals', proposalId), {
    gate1Status,
    gate1Notes: gate1Notes.trim().slice(0, 4000),
    updatedAt: serverTimestamp(),
    updatedBy: email,
  });
  await appendConductLog({
    category: 'governance',
    severity: 'info',
    departmentId: 'town-hall',
    actor: toSafeActorDisplayName(email),
    summary: `Gate 1 Audit marked ${gate1Status.toUpperCase()} for "${proposalTitle}".`,
    remediationOrder: '',
  });
}

export async function decideProposalGate2(
  proposalId: string,
  proposalTitle: string,
  decision: 'ratified' | 'rejected',
  chancellorEmail: string
): Promise<void> {
  const email = chancellorEmail.trim().toLowerCase();
  await updateDoc(doc(db, 'governance_proposals', proposalId), {
    gate2Status: decision,
    gate2DecidedAt: serverTimestamp(),
    gate2DecidedBy: email,
    updatedAt: serverTimestamp(),
    updatedBy: email,
  });
  await appendConductLog({
    category: 'governance',
    severity: 'info',
    departmentId: 'town-hall',
    actor: toSafeActorDisplayName(email),
    summary: `Chancellor Gate 2 ${decision.toUpperCase()} proposal "${proposalTitle}".`,
    remediationOrder: '',
  });
}

export async function fileConstitutionArticlesToTownHall(
  articles: Array<{
    number: string;
    title: string;
    sponsorDept: string;
    summary: string;
    body: string;
    gate1AuditNote: string;
  }>,
  existingProposals: GovernanceProposal[],
  actorEmail: string
): Promise<number> {
  const email = actorEmail.trim().toLowerCase();
  const existingRefs = new Set(existingProposals.map((p) => p.articleRef.trim().toLowerCase()));
  let filedCount = 0;

  for (const art of articles) {
    const articleRef = `Constitution ${art.number}`.trim();
    if (existingRefs.has(articleRef.toLowerCase())) continue;
    await addDoc(collection(db, 'governance_proposals'), {
      title: `${art.number} — ${art.title}`.slice(0, 200),
      articleRef: articleRef.slice(0, 100),
      summary: art.summary.trim().slice(0, 500),
      body: art.body.trim().slice(0, 20000),
      proposedByDept: art.sponsorDept || 'town-hall',
      gate1Status: 'pending' as Gate1Status,
      gate1Notes: art.gate1AuditNote.trim().slice(0, 4000),
      gate2Status: 'pending' as Gate2Status,
      gate2DecidedAt: null,
      gate2DecidedBy: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: email,
      updatedBy: email,
    });
    filedCount += 1;
  }

  if (filedCount > 0) {
    await appendConductLog({
      category: 'governance',
      severity: 'info',
      departmentId: 'town-hall',
      actor: toSafeActorDisplayName(email),
      summary: `Filed ${filedCount} Constitutional Convention draft article(s) to Town Hall docket for Gate 1 Audit & Gate 2 Chancellor Ratification.`,
      remediationOrder: '',
    });
  }

  return filedCount;
}

export async function createPermitRequest(
  input: {
    title: string;
    departmentId: string;
    requestedBy: string;
    actionType: string;
    details: string;
    riskLevel: RiskLevel;
  },
  actorEmail: string
): Promise<void> {
  const email = actorEmail.trim().toLowerCase();
  await addDoc(collection(db, 'permits'), {
    title: input.title.trim().slice(0, 200),
    departmentId: input.departmentId,
    requestedBy: (input.requestedBy.trim() || email).slice(0, 120),
    actionType: input.actionType.trim().slice(0, 80),
    details: input.details.trim().slice(0, 8000),
    riskLevel: input.riskLevel,
    status: 'pending' as PermitStatus,
    createdAt: serverTimestamp(),
    decisionNote: '',
    decidedBy: '',
    decidedAt: null,
  });
  await appendConductLog({
    category: 'permit_audit',
    severity: input.riskLevel === 'critical' || input.riskLevel === 'high' ? 'medium' : 'info',
    departmentId: input.departmentId,
    actor: email,
    summary: `Filed ! Permit Request: "${input.title.trim()}" (${input.actionType}, risk: ${input.riskLevel}).`,
    remediationOrder: '',
  });
}

export async function decidePermit(
  permit: PermitRecord,
  decision: 'approved' | 'denied',
  decisionNote: string,
  chancellorEmail: string,
  ttlHours = 24
): Promise<void> {
  const email = chancellorEmail.trim().toLowerCase();
  const payload: Record<string, unknown> = {
    status: decision,
    decisionNote: decisionNote.trim().slice(0, 2000),
    decidedBy: email,
    decidedAt: serverTimestamp(),
  };
  if (decision === 'approved') {
    const safeHours = Math.max(1, Math.min(24 * 30, ttlHours));
    payload.expiresAt = Timestamp.fromMillis(Date.now() + safeHours * 60 * 60 * 1000);
  }
  await updateDoc(doc(db, 'permits', permit.id), payload);
  await appendConductLog({
    category: 'permit_audit',
    severity: decision === 'denied' ? 'low' : 'info',
    departmentId: permit.departmentId,
    actor: toSafeActorDisplayName(email),
    summary: `Chancellor ${decision.toUpperCase()} ! Permit "${permit.title}"${decisionNote.trim() ? ` — Note: ${decisionNote.trim()}` : ''}.`,
    remediationOrder: '',
  });
}

export async function markPermitExecuted(
  permit: PermitRecord,
  actorEmail: string
): Promise<void> {
  const displayActor = toSafeActorDisplayName(actorEmail);
  await updateDoc(doc(db, 'permits', permit.id), {
    status: 'executed',
    executedAt: serverTimestamp(),
    executedBy: displayActor,
  });
  await appendConductLog({
    category: 'permit_audit',
    severity: 'info',
    departmentId: permit.departmentId,
    actor: displayActor,
    summary: `Marked ! Permit "${permit.title}" EXECUTED.`,
    remediationOrder: '',
  });
}

export async function revokePermit(
  permit: PermitRecord,
  chancellorEmail: string
): Promise<void> {
  const displayActor = toSafeActorDisplayName(chancellorEmail);
  await updateDoc(doc(db, 'permits', permit.id), {
    status: 'revoked',
    revokedAt: serverTimestamp(),
    revokedBy: displayActor,
  });
  await appendConductLog({
    category: 'permit_audit',
    severity: 'medium',
    departmentId: permit.departmentId,
    actor: displayActor,
    summary: `Chancellor REVOKED ! Permit "${permit.title}".`,
    remediationOrder: '',
  });
}

export async function appendConductLog(input: {
  category: ConductCategory;
  severity: ConductSeverity;
  departmentId: string;
  actor: string;
  summary: string;
  remediationOrder: string;
}): Promise<void> {
  await addDoc(collection(db, 'conduct_logs'), {
    category: input.category,
    severity: input.severity,
    departmentId: input.departmentId,
    actor: toSafeActorDisplayName(input.actor),
    summary: input.summary.trim().slice(0, 4000),
    remediationOrder: input.remediationOrder.trim().slice(0, 4000),
    createdAt: serverTimestamp(),
  });
}

export async function saveSkillRecord(
  skillId: string,
  input: {
    name: string;
    scope: SkillScope;
    departmentId: string;
    description: string;
    status: SkillStatus;
    location: string;
  },
  actorEmail: string
): Promise<void> {
  const email = actorEmail.trim().toLowerCase();
  await setDoc(doc(db, 'skills_registry', skillId), {
    name: input.name.trim().slice(0, 120),
    scope: input.scope,
    departmentId: input.departmentId,
    description: input.description.trim().slice(0, 2000),
    status: input.status,
    location: input.location.trim().slice(0, 500),
    updatedAt: serverTimestamp(),
    updatedBy: email,
  });
  await appendConductLog({
    category: 'governance',
    severity: 'info',
    departmentId: input.departmentId,
    actor: email,
    summary: `Registered/updated skill "${input.name.trim()}" (${input.scope} · ${input.status}).`,
    remediationOrder: '',
  });
}

export async function saveAirBridge(
  bridgeId: string,
  input: {
    name: string;
    host: string;
    type: BridgeType;
    status: BridgeStatus;
    hardware: string;
    notes: string;
  },
  actorEmail: string
): Promise<void> {
  const email = actorEmail.trim().toLowerCase();
  await setDoc(doc(db, 'air_bridges', bridgeId), {
    name: input.name.trim().slice(0, 120),
    host: input.host.trim().slice(0, 255),
    type: input.type,
    status: input.status,
    hardware: input.hardware.trim().slice(0, 300),
    notes: input.notes.trim().slice(0, 2000),
    updatedAt: serverTimestamp(),
    updatedBy: email,
  });
  await appendConductLog({
    category: 'governance',
    severity: input.status === 'quarantined' ? 'high' : 'info',
    departmentId: 'air',
    actor: toSafeActorDisplayName(email),
    summary: `Updated AIR Bridge "${input.name.trim()}" (${input.type} · ${input.status}).`,
    remediationOrder: '',
  });
}

export async function upsertAccessRole(
  emailLower: string,
  role: 'university' | 'guest' | 'family',
  displayName: string,
  notes: string,
  chancellorEmail: string
): Promise<void> {
  const target = emailLower.trim().toLowerCase();
  const actor = chancellorEmail.trim().toLowerCase();
  const safeName = displayName.trim().slice(0, 100);
  await setDoc(doc(db, 'access_roles', target), {
    role,
    displayName: safeName,
    notes: notes.trim().slice(0, 500),
    updatedAt: serverTimestamp(),
    updatedBy: actor,
  });
  await appendConductLog({
    category: 'governance',
    severity: 'info',
    departmentId: 'air',
    actor: toSafeActorDisplayName(actor),
    summary: `Updated campus access role for ${safeName || 'campus member'} (${role}).`,
    remediationOrder: '',
  });
}

export async function removeAccessRole(
  emailLower: string,
  chancellorEmail = 'Chancellor Amarette'
): Promise<void> {
  await deleteDoc(doc(db, 'access_roles', emailLower.trim().toLowerCase()));
  await appendConductLog({
    category: 'governance',
    severity: 'low',
    departmentId: 'air',
    actor: toSafeActorDisplayName(chancellorEmail),
    summary: 'Removed a campus access role entry (email redacted per Article III).',
    remediationOrder: '',
  });
}

export async function seatAllConventionReps(
  existing: Record<string, DepartmentRecord>,
  actorEmail: string
): Promise<number> {
  const email = actorEmail.trim().toLowerCase();
  let seatedNow = 0;

  for (const [deptId, brief] of Object.entries(CONVENTION_BRIEFS)) {
    const cur = existing[deptId];
    if (!cur || cur.status === 'recruiting' || !cur.repName?.trim()) {
      const cleanName = cur?.repName?.trim() || brief.repDefaultName;
      const notes =
        cur?.notes?.trim() ||
        'Seated for the Constitutional Convention (Offline / Standby until Constitution ratification).';
      await setDoc(doc(db, 'campus_departments', deptId), {
        repName: cleanName.slice(0, 120),
        status: 'seated' as DepartmentStatus,
        notes: notes.slice(0, 2000),
        updatedAt: serverTimestamp(),
        updatedBy: email,
      });
      seatedNow += 1;
    }
  }

  if (seatedNow > 0) {
    await appendConductLog({
      category: 'governance',
      severity: 'info',
      departmentId: 'commons',
      actor: email,
      summary: `Seated ${seatedNow} Department Representative(s) in Commons Square for the Constitutional Convention (all agents remain Offline / Standby pending Constitution ratification).`,
      remediationOrder: '',
    });
  }

  return seatedNow;
}

export async function activateGovernmentBranchesForConvention(
  existing: Record<string, DepartmentRecord>,
  actorEmail: string
): Promise<number> {
  const email = actorEmail.trim().toLowerCase();
  let activatedNow = 0;
  const newlyActivated: string[] = [];

  for (const deptId of ACTIVE_ONLINE_HALL_IDS) {
    const cur = existing[deptId];
    if (cur?.status !== 'active') {
      const brief = CONVENTION_BRIEFS[deptId];
      const cleanName =
        cur?.repName?.trim() || brief?.repDefaultName || (deptId === 'commons' ? 'Lark' : deptId);
      const notes =
        deptId === 'commons'
          ? 'Online — Commons Square active as neutral assembly plaza & clerk.'
          : GOVERNMENT_BRANCH_IDS.has(deptId)
            ? 'Online — Government Branch active under the ratified Campus Constitution (Articles I–XII).'
            : STAGE2_WAVE1_ONLINE_IDS.has(deptId)
              ? 'Stage 2 Wave 1 Online — Onboarded by Chancellor Amarette under Article XII (AIR RBAC & Campus Watch verified).'
              : 'Online — Active department under the ratified Campus Constitution.';
      await setDoc(doc(db, 'campus_departments', deptId), {
        repName: cleanName.slice(0, 120),
        status: 'active' as DepartmentStatus,
        notes,
        updatedAt: serverTimestamp(),
        updatedBy: email,
      });
      activatedNow += 1;
      newlyActivated.push(deptId);
    }
  }

  if (activatedNow > 0) {
    await appendConductLog({
      category: 'governance',
      severity: 'info',
      departmentId: 'air',
      actor: toSafeActorDisplayName(email),
      summary: `Article XII Staged Onboarding: Activated ${newlyActivated.join(', ')} under the ratified Campus Constitution (AIR RBAC & Campus Watch verified). Remaining non-onboarded departments stay on Standby.`,
      remediationOrder: '',
    });
  }

  return activatedNow;
}

// ============================================================================
// ONE-TIME STARTER SEED (CALLED AUTOMATICALLY FOR CHANCELLOR WHEN EMPTY)
// ============================================================================

export async function ensureStarterGovernanceSeeded(chancellorEmail: string): Promise<void> {
  const email = chancellorEmail.trim().toLowerCase();

  // Seat all 13 Convention Representatives as 'seated' (Offline / Standby) if missing or still 'recruiting'
  const deptsSnap = await getDocs(collection(db, 'campus_departments'));
  const existingDepts: Record<string, DepartmentRecord> = {};
  deptsSnap.forEach((d) => {
    existingDepts[d.id] = { id: d.id, ...(d.data() as Omit<DepartmentRecord, 'id'>) };
  });
  await seatAllConventionReps(existingDepts, email);
  await activateGovernmentBranchesForConvention(existingDepts, email);

  // 1. Seed access_roles from local env if empty
  const rolesSnap = await getDocs(collection(db, 'access_roles'));
  if (rolesSnap.empty) {
    const entries = getSeedAllowlistEntries();
    for (const entry of entries) {
      await upsertAccessRole(entry.email, entry.role, entry.displayName, entry.notes, email);
    }
  }

  // 2. Seed AIR Bridges if empty
  const bridgesSnap = await getDocs(collection(db, 'air_bridges'));
  if (bridgesSnap.empty) {
    await saveAirBridge(
      'comfyui-rtx5090',
      {
        name: 'ComfyUI Studio (Ray’s PC)',
        host: 'http://192.168.1.128:8188',
        type: 'comfyui',
        status: 'online',
        hardware: 'NVIDIA GeForce RTX 5090 (32 GB VRAM) · Linux',
        notes: 'Connected via global skill comfyui-local. Preferred local image/sprite engine under Article V.',
      },
      email
    );
    await saveAirBridge(
      'agent-zero-lan',
      {
        name: 'Agent Zero / Oracle (Ray’s PC)',
        host: 'http://192.168.1.128:5080',
        type: 'agent_zero',
        status: 'online',
        hardware: 'Ray’s Linux PC · MCP over SSE v3.2.4',
        notes: 'Connected via global skill agent-zero-local. Supports send_message & persistent chats.',
      },
      email
    );
    await saveAirBridge(
      'grokbot-mcp',
      {
        name: 'GrokBot (Walled Robinhood MCP)',
        host: 'Pending LAN/Tailscale Endpoint',
        type: 'mcp',
        status: 'standby',
        hardware: 'Dedicated Walled MCP Agent Account',
        notes: 'Scoped trading exception under Article VIII. Only interacts on explicit Chancellor request.',
      },
      email
    );
  }

  // 3. Seed Skills Registry if empty
  const skillsSnap = await getDocs(collection(db, 'skills_registry'));
  if (skillsSnap.empty) {
    await saveSkillRecord(
      'bill-of-rights-guardrail',
      {
        name: 'Preliminary Bill of Rights (GEMINI.md)',
        scope: 'campus',
        departmentId: 'town-hall',
        description: 'Active workspace governance rule enforcing Articles I–X for all Cairnspire agents.',
        status: 'active',
        location: 'cairnspire-university/GEMINI.md',
      },
      email
    );
    await saveSkillRecord(
      'comfyui-local',
      {
        name: 'comfyui-local',
        scope: 'local',
        departmentId: 'air',
        description: 'Zero-dependency LAN bridge to Ray’s RTX 5090 ComfyUI server (status, models, txt2img, custom workflows).',
        status: 'active',
        location: '~/.gemini/config/skills/comfyui-local/SKILL.md',
      },
      email
    );
    await saveSkillRecord(
      'agent-zero-local',
      {
        name: 'agent-zero-local',
        scope: 'local',
        departmentId: 'air',
        description: 'Zero-dependency MCP-over-SSE bridge to Agent Zero / Oracle on Ray’s PC.',
        status: 'active',
        location: '~/.gemini/config/skills/agent-zero-local/SKILL.md',
      },
      email
    );
  }

  // 4. Seed initial Courthouse Cairn log if empty
  const logsSnap = await getDocs(query(collection(db, 'conduct_logs'), limit(1)));
  if (logsSnap.empty) {
    await appendConductLog({
      category: 'governance',
      severity: 'info',
      departmentId: 'town-hall',
      actor: email,
      summary:
        'Preliminary Bill of Rights (Stage 0) officially ratified by Chancellor Amarette after Gate 1 Antigravity audit. v2 Governance Halls & append-only Courthouse Ledger initialized.',
      remediationOrder: '',
    });
  }
}
