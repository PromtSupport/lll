import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, query, where } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreHelper';
import { Trash2, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { format, startOfWeek, addDays, getMonth, getYear } from 'date-fns';
import { useWorkspace } from '../contexts/WorkspaceContext';

interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  creatorId: string;
  workspaceId: string;
}

export default function Calendar() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventDate, setNewEventDate] = useState('');
  const { currentWorkspace } = useWorkspace();

  useEffect(() => {
    if (!auth.currentUser || !currentWorkspace) return;
    
    let unsubscribe: () => void;
    try {
      const q = query(collection(db, 'calendar'), where('workspaceId', '==', currentWorkspace.id));
      unsubscribe = onSnapshot(q, (snapshot) => {
        const evts: CalendarEvent[] = [];
        snapshot.forEach((doc) => {
          evts.push({ id: doc.id, ...doc.data() } as CalendarEvent);
        });
        setEvents(evts.sort((a, b) => a.date.localeCompare(b.date)));
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, 'calendar');
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'calendar');
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [currentWorkspace]);

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventTitle.trim() || !newEventDate || !auth.currentUser || !currentWorkspace) return;

    try {
      await addDoc(collection(db, 'calendar'), {
        title: newEventTitle,
        date: newEventDate,
        creatorId: auth.currentUser.uid,
        workspaceId: currentWorkspace.id,
        createdAt: serverTimestamp(),
      });
      setNewEventTitle('');
      setNewEventDate('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'calendar');
    }
  };

  const deleteEvent = async (eventId: string) => {
    try {
      await deleteDoc(doc(db, 'calendar', eventId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `calendar/${eventId}`);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-zinc-950 min-h-screen text-zinc-100 font-sans overflow-hidden">
      <header className="h-16 border-b border-zinc-800 flex items-center justify-between px-6 md:px-8 bg-black/50 backdrop-blur-md shrink-0">
        <h2 className="text-xl font-medium tracking-tight">График</h2>
      </header>

      <div className="flex-1 p-6 overflow-y-auto w-full max-w-5xl mx-auto flex flex-col">
        <div className="flex justify-between items-center text-[10px] tracking-widest text-zinc-500 mono uppercase mb-8 px-2">
          <p className="tracking-[0.5em]">SYNCHRONIZATION</p>
        </div>

        <form onSubmit={handleAddEvent} className="mb-8 flex flex-col md:flex-row gap-4">
          <input
            type="text"
            value={newEventTitle}
            onChange={(e) => setNewEventTitle(e.target.value)}
            placeholder="ОПИСАНИЕ СОБЫТИЯ..."
            className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-zinc-500 transition-colors placeholder-zinc-600"
          />
          <input
            type="date"
            value={newEventDate}
            onChange={(e) => setNewEventDate(e.target.value)}
            className="md:w-48 bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-zinc-500 transition-colors text-zinc-400"
          />
          <button type="submit" className="bg-white text-black px-6 py-3 rounded-lg font-bold hover:bg-zinc-200 transition-colors flex items-center justify-center shrink-0">
            <Plus className="w-5 h-5" />
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {events.length === 0 && (
            <p className="text-zinc-500 text-sm italic col-span-full">Записи отсутствуют</p>
          )}
          {events.map((evt) => (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={evt.id}
              className="bg-zinc-800/40 border border-zinc-700/50 p-5 rounded-lg flex flex-col justify-between group h-32"
            >
              <div>
                <div className="flex justify-between items-start mb-2">
                  <span className="px-2 py-0.5 bg-zinc-800 text-zinc-400 text-[10px] rounded uppercase font-bold">
                    {evt.date}
                  </span>
                  {evt.creatorId === auth.currentUser?.uid && (
                    <button 
                      onClick={() => deleteEvent(evt.id)}
                      className="text-zinc-600 hover:text-red-400 transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <h4 className="text-sm font-medium text-zinc-200 line-clamp-2">{evt.title}</h4>
              </div>
            </motion.div>
          ))}
        </div>
        
      </div>
    </div>
  );
}
