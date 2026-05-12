import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, serverTimestamp, query, where, orderBy } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreHelper';
import { Send } from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { useWorkspace } from '../contexts/WorkspaceContext';

interface Message {
  id: string;
  text: string;
  senderId: string;
  senderName: string;
  workspaceId: string;
  timestamp: any;
}

export default function Messages() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const { currentWorkspace } = useWorkspace();

  useEffect(() => {
    if (!auth.currentUser || !currentWorkspace) return;
    
    // Create query to order messages 
    const q = query(
      collection(db, 'messages'), 
      where('workspaceId', '==', currentWorkspace.id),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs: Message[] = [];
      snapshot.forEach((doc) => {
        msgs.push({ id: doc.id, ...doc.data() } as Message);
      });
      setMessages(msgs);
    }, (error) => {
      // Create a fallback sort if Index is missing
      if (error.message.includes('FAILED_PRECONDITION')) {
         const fallbackQ = query(collection(db, 'messages'), where('workspaceId', '==', currentWorkspace.id));
         onSnapshot(fallbackQ, (snap) => {
            const msgs: Message[] = [];
            snap.forEach((d) => msgs.push({ id: d.id, ...d.data()} as Message));
            msgs.sort((a,b) => (a.timestamp?.toMillis() || 0) - (b.timestamp?.toMillis() || 0));
            setMessages(msgs);
         });
      } else {
         handleFirestoreError(error, OperationType.LIST, 'messages');
      }
    });

    return () => unsubscribe();
  }, [currentWorkspace]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !auth.currentUser || !currentWorkspace) return;

    try {
      await addDoc(collection(db, 'messages'), {
        text: newMessage,
        senderId: auth.currentUser.uid,
        senderName: auth.currentUser.displayName || auth.currentUser.email?.split('@')[0] || 'Unknown',
        workspaceId: currentWorkspace.id,
        timestamp: serverTimestamp(),
      });
      setNewMessage('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'messages');
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-zinc-950 min-h-screen text-zinc-100 font-sans overflow-hidden">
      <header className="h-16 border-b border-zinc-800 flex items-center justify-between px-6 md:px-8 bg-black/50 backdrop-blur-md shrink-0">
        <h2 className="text-xl font-medium tracking-tight">Связь</h2>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-white rounded-full"></div>
          <span className="text-xs text-zinc-400 font-medium hidden md:inline">Team Chat</span>
        </div>
      </header>

      <div className="flex-1 p-6 flex flex-col h-full overflow-hidden w-full max-w-5xl mx-auto">
        <div className="flex justify-between items-center text-[10px] tracking-widest text-zinc-500 mono uppercase mb-6 px-2 shrink-0">
          <p className="tracking-[0.5em]">COMMUNICATIONS</p>
        </div>

        <div className="flex-1 overflow-y-auto mb-6 pr-4 space-y-6 flex flex-col-reverse relative">
          <div className="flex flex-col gap-6 w-full">
          {messages.map((msg) => {
            const isMe = msg.senderId === auth.currentUser?.uid;
            
            return (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                key={msg.id}
                className={`flex flex-col gap-1 ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div className={`flex justify-between items-baseline w-max gap-4 px-1 ${isMe ? 'flex-row' : 'flex-row'}`}>
                  {!isMe && (
                    <span className="text-[10px] font-bold text-zinc-500 uppercase">
                      {msg.senderName}
                    </span>
                  )}
                  {msg.timestamp && (
                    <span className="text-[9px] text-zinc-600">
                      {format(msg.timestamp.toDate(), 'HH:mm')}
                    </span>
                  )}
                  {isMe && (
                    <span className="text-[10px] font-bold text-zinc-400 border border-zinc-700 px-1 rounded uppercase">
                      Вы
                    </span>
                  )}
                </div>
                <div 
                  className={`max-w-[80%] text-sm leading-relaxed p-4 w-fit break-words whitespace-pre-wrap ${
                    isMe 
                      ? 'bg-zinc-100 text-black rounded-tl-xl rounded-bl-xl rounded-br-xl' 
                      : 'bg-zinc-800 text-zinc-100 rounded-tr-xl rounded-bl-xl rounded-br-xl'
                  }`}
                >
                  {msg.text}
                </div>
              </motion.div>
            );
          })}
          </div>
        </div>
        
        <form onSubmit={handleSend} className="shrink-0 p-4 border border-zinc-800 rounded-xl bg-zinc-900/50 flex gap-4">
          <div className="relative flex-1">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder="Введите сообщение..."
              className="w-full bg-zinc-800 border-none rounded-lg py-3 pl-4 pr-12 text-sm focus:outline-none focus:ring-1 focus:ring-zinc-600 placeholder-zinc-500 text-white"
            />
            <button type="submit" className="absolute right-2 top-1.5 bottom-1.5 px-3 flex items-center justify-center text-zinc-400 hover:text-white transition-colors">
              <Send className="w-5 h-5" />
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}
