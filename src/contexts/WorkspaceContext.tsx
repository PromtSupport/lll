import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { collection, query, where, onSnapshot, doc, getDocs, setDoc, updateDoc, arrayUnion, arrayRemove, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreHelper';

interface Workspace {
  id: string;
  name: string;
  members: string[];
  invites: string[];
  ownerId: string;
  createdAt: any;
}

interface WorkspaceContextType {
  currentWorkspace: Workspace | null;
  loading: boolean;
  pendingInvites: Workspace[];
  switchWorkspace: (id: string) => Promise<void>;
  createWorkspace: (name: string) => Promise<void>;
  joinWorkspace: (id: string) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextType | null>(null);

export const useWorkspace = () => {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used within a WorkspaceProvider');
  return ctx;
};

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [currentWorkspaceId, setCurrentWorkspaceId] = useState<string | null>(null);
  const [currentWorkspace, setCurrentWorkspace] = useState<Workspace | null>(null);
  const [pendingInvites, setPendingInvites] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (user) {
        try {
          const userDocRef = doc(db, 'users', user.uid);
          const userDoc = await getDocs(query(collection(db, 'users'), where('__name__', '==', user.uid)));
          
          if (!userDoc.empty) {
             const data = userDoc.docs[0].data();
             if (data.currentWorkspaceId) {
                setCurrentWorkspaceId(data.currentWorkspaceId);
             } else {
                // Find workspaces they are already a member of
                const wq = query(collection(db, 'workspaces'), where('members', 'array-contains', user.uid));
                const snap = await getDocs(wq);
                if (!snap.empty) {
                   const firstWs = snap.docs[0];
                   await switchWorkspace(firstWs.id);
                } else {
                   // Check for invites
                   if (user.email) {
                      const invitesQuery = query(collection(db, 'workspaces'), where('invites', 'array-contains', user.email.toLowerCase()));
                      const invitesSnap = await getDocs(invitesQuery);
                      const invitesList = invitesSnap.docs.map(i => ({ id: i.id, ...i.data() } as Workspace));
                      setPendingInvites(invitesList);
                   }
                }
             }
          } else {
             // Create user doc
             await setDoc(userDocRef, {
               email: user.email || '',
               displayName: user.displayName || '',
               createdAt: serverTimestamp()
             });
             if (user.email) {
                const invitesQuery = query(collection(db, 'workspaces'), where('invites', 'array-contains', user.email.toLowerCase()));
                const invitesSnap = await getDocs(invitesQuery);
                const invitesList = invitesSnap.docs.map(i => ({ id: i.id, ...i.data() } as Workspace));
                setPendingInvites(invitesList);
             }
          }
        } catch (e) {
          console.error('Error fetching user doc for workspace', e);
        }
      } else {
        setCurrentWorkspaceId(null);
        setCurrentWorkspace(null);
        setPendingInvites([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!currentWorkspaceId || !auth.currentUser) {
       setCurrentWorkspace(null);
       return;
    }

    const unsub = onSnapshot(doc(db, 'workspaces', currentWorkspaceId), 
      (docSnap) => {
        if (docSnap.exists()) {
           setCurrentWorkspace({ id: docSnap.id, ...docSnap.data() } as Workspace);
        } else {
           setCurrentWorkspace(null);
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `workspaces/${currentWorkspaceId}`)
    );

    return () => unsub();
  }, [currentWorkspaceId]);

  const switchWorkspace = async (id: string) => {
     if (!auth.currentUser) return;
     const userRef = doc(db, 'users', auth.currentUser.uid);
     await updateDoc(userRef, { currentWorkspaceId: id });
     setCurrentWorkspaceId(id);
  };

  const createWorkspace = async (name: string) => {
     if (!auth.currentUser) return;
     const workspaceRef = doc(collection(db, 'workspaces'));
     const newWorkspace = {
        name,
        members: [auth.currentUser.uid],
        invites: [],
        ownerId: auth.currentUser.uid,
        createdAt: serverTimestamp(),
     };
     await setDoc(workspaceRef, newWorkspace);
     
     const userRef = doc(db, 'users', auth.currentUser.uid);
     await updateDoc(userRef, { currentWorkspaceId: workspaceRef.id });
     setCurrentWorkspaceId(workspaceRef.id);
  };

  const joinWorkspace = async (id: string) => {
     if (!auth.currentUser || !auth.currentUser.email) return;
     const workspaceRef = doc(db, 'workspaces', id);
     
     // Remove from invites, add to members
     await updateDoc(workspaceRef, {
        invites: arrayRemove(auth.currentUser.email.toLowerCase()),
        members: arrayUnion(auth.currentUser.uid)
     });
     
     await switchWorkspace(id);
     setPendingInvites(prev => prev.filter(w => w.id !== id));
  };

  return (
    <WorkspaceContext.Provider value={{ currentWorkspace, loading, pendingInvites, switchWorkspace, createWorkspace, joinWorkspace }}>
      {children}
    </WorkspaceContext.Provider>
  );
}
