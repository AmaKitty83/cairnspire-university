import { doc, onSnapshot, serverTimestamp, setDoc, type Unsubscribe } from 'firebase/firestore';
import { auth, db } from '../firebase';

export type CreatedGameStatus = 'Idea' | 'In Progress' | 'Playtesting' | 'Playable';
export type GameCategory = 'Board / Card' | 'Tabletop / D&D' | 'Video Game' | 'Co-Op' | 'Party';
export type PlayStatus = 'Playing Now' | 'Favorite' | 'Up Next' | 'Completed';

export interface CreatedGameItem {
  id: string;
  title: string;
  creator: string;
  engineOrFormat: string;
  genre: string;
  status: CreatedGameStatus;
  playUrl: string;
  notes: string;
}

export interface TrackedGameItem {
  id: string;
  title: string;
  category: GameCategory;
  platform: string;
  players: string;
  status: PlayStatus;
  tipsAndGoals: string;
  notes: string;
  playedBy: string;
}

export interface GameSessionEntry {
  id: string;
  date: string;
  gameTitle: string;
  players: string;
  highlight: string;
}

export interface GameCenterSharedDoc {
  creations: CreatedGameItem[];
  familyGames: TrackedGameItem[];
  sessionLog: GameSessionEntry[];
}

export interface GameCenterParentsDoc {
  parentGames: TrackedGameItem[];
}

export const INITIAL_GAME_CENTER_SHARED: GameCenterSharedDoc = {
  creations: [],
  familyGames: [],
  sessionLog: [],
};

export const INITIAL_GAME_CENTER_PARENTS: GameCenterParentsDoc = {
  parentGames: [],
};

function cleanActor(actorEmail: string): string {
  return (actorEmail || auth.currentUser?.email || '').trim().toLowerCase();
}

// Accessible to ALL family members (Chancellor, University, Family; read-only for Guest)
export function subscribeGameCenterShared(
  cb: (data: GameCenterSharedDoc) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'home_and_garden', 'game_center_shared'),
    (snap) => {
      if (!snap.exists()) return cb(INITIAL_GAME_CENTER_SHARED);
      const d = snap.data() as Partial<GameCenterSharedDoc>;
      cb({
        creations: Array.isArray(d.creations) ? d.creations : [],
        familyGames: Array.isArray(d.familyGames) ? d.familyGames : [],
        sessionLog: Array.isArray(d.sessionLog) ? d.sessionLog : [],
      });
    },
    (err) => onError?.(err)
  );
}

export async function saveGameCenterShared(
  data: GameCenterSharedDoc,
  actorEmail: string
): Promise<void> {
  await setDoc(doc(db, 'home_and_garden', 'game_center_shared'), {
    creations: data.creations,
    familyGames: data.familyGames,
    sessionLog: data.sessionLog,
    updatedAt: serverTimestamp(),
    updatedBy: cleanActor(actorEmail),
  });
}

// STRICTLY Parents-Only (home_and_garden_parents — hard-denied for kids/family/guest/GrokBot in firestore.rules)
export function subscribeGameCenterParents(
  cb: (data: GameCenterParentsDoc) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'home_and_garden_parents', 'game_center_parents'),
    (snap) => {
      if (!snap.exists()) return cb(INITIAL_GAME_CENTER_PARENTS);
      const d = snap.data() as Partial<GameCenterParentsDoc>;
      cb({
        parentGames: Array.isArray(d.parentGames) ? d.parentGames : [],
      });
    },
    (err) => onError?.(err)
  );
}

export async function saveGameCenterParents(
  data: GameCenterParentsDoc,
  actorEmail: string
): Promise<void> {
  await setDoc(doc(db, 'home_and_garden_parents', 'game_center_parents'), {
    parentGames: data.parentGames,
    updatedAt: serverTimestamp(),
    updatedBy: cleanActor(actorEmail),
  });
}
