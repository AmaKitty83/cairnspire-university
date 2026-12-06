import { doc, onSnapshot, serverTimestamp, setDoc, type Unsubscribe } from 'firebase/firestore';
import { auth, db } from '../firebase';

export type DirectiveRouting = 'campus_standard' | 'local_5090';
export type DirectiveStatus =
  | 'Queued for Dept. Head'
  | 'Delegated'
  | 'In Progress'
  | 'Ready for Review'
  | 'Completed';

export interface DelegatedSubTask {
  id: string;
  assigneeName: string;
  assigneeRole: string;
  task: string;
  status: 'Queued' | 'In Progress' | 'Done';
}

export interface DepartmentDirective {
  id: string;
  from: string;
  message: string;
  routing: DirectiveRouting;
  status: DirectiveStatus;
  createdAtIso: string;
  headReply?: string;
  delegatedTasks: DelegatedSubTask[];
}

export interface DeptChatMessage {
  id: string;
  sender: 'chancellor' | 'head' | 'system';
  senderName: string;
  senderRole?: string;
  text: string;
  imageUrl?: string;
  createdAtIso: string;
  routing?: DirectiveRouting;
  status?: 'pending' | 'replied' | 'delegated' | 'needs_antigravity';
}

export interface DeptHuddleEntry {
  id: string;
  topic: string;
  createdAtIso: string;
  speakerName: string;
  speakerRole: string;
  targetName?: string;
  message: string;
  actionTaken?: string;
  status?: 'discussing' | 'delegated' | 'completed' | 'needs_permit';
}

export interface DeptInboxDoc {
  deptId: string;
  defaultRouting: DirectiveRouting;
  directives: DepartmentDirective[];
  chatMessages: DeptChatMessage[];
  huddleLogs: DeptHuddleEntry[];
}

function cleanActor(actorEmail: string): string {
  return (actorEmail || auth.currentUser?.email || '').trim().toLowerCase();
}

export function getDefaultRoutingForDept(deptId: string): DirectiveRouting {
  if (deptId === 'social-media' || deptId === 'rd' || deptId === 'air') {
    return 'local_5090';
  }
  return 'campus_standard';
}

export function subscribeDeptInbox(
  deptId: string,
  cb: (data: DeptInboxDoc) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const fallback: DeptInboxDoc = {
    deptId,
    defaultRouting: getDefaultRoutingForDept(deptId),
    directives: [],
    chatMessages: [],
    huddleLogs: [],
  };
  return onSnapshot(
    doc(db, 'campus_workspaces', `dept_inbox_${deptId}`),
    (snap) => {
      if (!snap.exists()) return cb(fallback);
      const d = snap.data() as Partial<DeptInboxDoc>;
      cb({
        deptId,
        defaultRouting: d.defaultRouting || getDefaultRoutingForDept(deptId),
        directives: Array.isArray(d.directives) ? d.directives : [],
        chatMessages: Array.isArray(d.chatMessages) ? d.chatMessages : [],
        huddleLogs: Array.isArray(d.huddleLogs) ? d.huddleLogs : [],
      });
    },
    (err) => onError?.(err)
  );
}

export async function saveDeptInbox(
  deptId: string,
  data: DeptInboxDoc,
  actorEmail: string
): Promise<void> {
  await setDoc(doc(db, 'campus_workspaces', `dept_inbox_${deptId}`), {
    deptId,
    defaultRouting: data.defaultRouting,
    directives: data.directives || [],
    chatMessages: data.chatMessages || [],
    huddleLogs: data.huddleLogs || [],
    updatedAt: serverTimestamp(),
    updatedBy: cleanActor(actorEmail),
  });
}
