import React, { useState, useEffect } from "react";
import { useWorkspace } from "../contexts/WorkspaceContext";
import { collection, query, where, getDocs, doc, updateDoc, arrayUnion } from "firebase/firestore";
import { auth, db } from "../firebase";
import { motion } from "motion/react";
import { UserPlus, Shield, Mail } from "lucide-react";
import { format } from "date-fns";

export default function Team() {
  const { currentWorkspace } = useWorkspace();
  const [email, setEmail] = useState("");
  const [membersInfo, setMembersInfo] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (currentWorkspace) {
       fetchMembers();
    }
  }, [currentWorkspace]);

  const fetchMembers = async () => {
    if (!currentWorkspace?.members.length) return;
    
    // In a real app we might want to query `users` collection if we had public profiles.
    // For now, we will fetch users from our local 'users' collection where doc.id in members
    // Firestore only supports `in` queries up to 10 items, so chunk it or just loop
    const infos = [];
    for (const uid of currentWorkspace.members) {
      if (!uid) continue;
      const userRef = doc(db, 'users', uid);
      const userDoc = await getDocs(query(collection(db, 'users'), where('__name__', '==', uid))); // simple check
      if (!userDoc.empty) {
        infos.push({ id: userDoc.docs[0].id, ...userDoc.docs[0].data() });
      }
    }
    setMembersInfo(infos);
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !currentWorkspace) return;
    
    setLoading(true);
    try {
      const workspaceRef = doc(db, 'workspaces', currentWorkspace.id);
      await updateDoc(workspaceRef, {
        invites: arrayUnion(email.toLowerCase().trim())
      });
      setEmail("");
      // Add success toast/feedback
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex-1 flex flex-col bg-zinc-950 min-h-screen text-zinc-100 font-sans overflow-hidden"
    >
      <header className="h-16 border-b border-zinc-800 flex items-center justify-between px-6 md:px-8 bg-black/50 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-3">
          <Shield className="w-5 h-5 text-zinc-400" />
          <h2 className="text-xl font-medium tracking-tight">Команда</h2>
        </div>
      </header>

      <div className="flex-1 p-6 overflow-y-auto w-full max-w-5xl mx-auto flex flex-col gap-8">
        <div className="flex justify-between items-center text-[10px] tracking-widest text-zinc-500 mono uppercase px-2">
          <p className="tracking-[0.5em]">WORKSPACE_ACCESS</p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl">
          <h3 className="text-lg font-medium text-white mb-2">Пригласить участника</h3>
          <p className="text-sm text-zinc-400 mb-6">Введите email адрес для отправки приглашения в текущее рабочее пространство.</p>
          
          <form onSubmit={handleInvite} className="flex gap-4">
             <div className="relative flex-1">
               <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
               <input
                 type="email"
                 value={email}
                 onChange={e => setEmail(e.target.value)}
                 className="w-full bg-zinc-950 border border-zinc-800 rounded-lg pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-zinc-500 transition-colors"
                 placeholder="colleague@company.com"
                 required
               />
             </div>
             <button
               type="submit"
               disabled={loading}
               className="bg-white text-black px-6 py-3 rounded-lg font-bold text-sm hover:bg-zinc-200 transition-colors flex items-center gap-2 shrink-0"
             >
               <UserPlus className="w-4 h-4" />
               <span className="hidden md:inline">Отправить</span>
             </button>
          </form>
        </div>

        <div>
          <h3 className="text-sm font-medium text-zinc-500 uppercase tracking-widest mb-4 mono">Действующие Участники</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {membersInfo.map(member => (
              <div key={member.id} className="bg-zinc-800/40 border border-zinc-800 p-4 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 bg-zinc-700/50 rounded-full flex items-center justify-center font-bold text-zinc-300">
                     {member.displayName?.charAt(0)?.toUpperCase() || member.email?.charAt(0)?.toUpperCase()}
                   </div>
                   <div>
                     <p className="font-medium text-zinc-200">{member.displayName || 'Пользователь'}</p>
                     <p className="text-xs text-zinc-500">{member.email}</p>
                   </div>
                </div>
                {member.id === currentWorkspace?.ownerId && (
                   <span className="bg-white text-black text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded">Admin</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {currentWorkspace?.invites && currentWorkspace.invites.length > 0 && (
           <div>
             <h3 className="text-sm font-medium text-zinc-500 uppercase tracking-widest mb-4 mono">Ожидающие приглашения</h3>
             <div className="flex flex-col gap-2">
               {currentWorkspace.invites.map(inv => (
                  <div key={inv} className="bg-zinc-900/50 border border-zinc-800 px-4 py-3 rounded-lg flex items-center justify-between">
                     <span className="text-sm text-zinc-400">{inv}</span>
                     <span className="text-[10px] text-zinc-500 uppercase tracking-widest bg-zinc-800 px-2 py-1 rounded">Ожидание</span>
                  </div>
               ))}
             </div>
           </div>
        )}
      </div>
    </motion.div>
  );
}
