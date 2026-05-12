import React, { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, updateDoc, doc, serverTimestamp, deleteDoc } from 'firebase/firestore';
import { db, auth } from '../firebase';
import { handleFirestoreError, OperationType } from '../lib/firestoreHelper';
import { Plus, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useWorkspace } from '../contexts/WorkspaceContext';

interface Task {
  id: string;
  title: string;
  deadline: string;
  status: 'Done' | 'In Progress';
  creatorId: string;
  creatorName: string;
  workspaceId: string;
}

export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDeadline, setNewTaskDeadline] = useState('');
  const { currentWorkspace } = useWorkspace();

  useEffect(() => {
    if (!auth.currentUser || !currentWorkspace) return;
    
    let unsubscribe: () => void;
    try {
      const q = query(collection(db, 'tasks'), where('workspaceId', '==', currentWorkspace.id));
      unsubscribe = onSnapshot(q, (snapshot) => {
        const tasksData: Task[] = [];
        snapshot.forEach((doc) => {
          tasksData.push({ id: doc.id, ...doc.data() } as Task);
        });
        setTasks(tasksData.sort((a,b) => a.status === 'Done' ? 1 : -1));
      }, (error) => {
        handleFirestoreError(error, OperationType.LIST, 'tasks');
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'tasks');
    }

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [currentWorkspace]);

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim() || !auth.currentUser || !currentWorkspace) return;

    try {
      await addDoc(collection(db, 'tasks'), {
        title: newTaskTitle,
        deadline: newTaskDeadline || 'No deadline',
        status: 'In Progress',
        creatorId: auth.currentUser.uid,
        creatorName: auth.currentUser.displayName || auth.currentUser.email?.split('@')[0] || 'Unknown',
        workspaceId: currentWorkspace.id,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setNewTaskTitle('');
      setNewTaskDeadline('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'tasks');
    }
  };

  const toggleStatus = async (taskId: string, currentStatus: string) => {
    try {
      await updateDoc(doc(db, 'tasks', taskId), {
        status: currentStatus === 'Done' ? 'In Progress' : 'Done',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `tasks/${taskId}`);
    }
  };

  const deleteTask = async (taskId: string) => {
    try {
      await deleteDoc(doc(db, 'tasks', taskId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `tasks/${taskId}`);
    }
  };

  const getCreatorTag = (creatorId: string, creatorName: string) => {
    if (creatorId === auth.currentUser?.uid) return 'YOU';
    return creatorName.toUpperCase();
  };

  return (
    <div className="flex-1 flex flex-col bg-zinc-950 min-h-screen text-zinc-100 font-sans overflow-hidden">
      <header className="h-16 border-b border-zinc-800 flex items-center justify-between px-6 md:px-8 bg-black/50 backdrop-blur-md shrink-0">
        <h2 className="text-xl font-medium tracking-tight">Задачи</h2>
      </header>

      <div className="flex-1 p-6 overflow-y-auto w-full max-w-5xl mx-auto flex flex-col">
        <div className="flex justify-between items-center text-[10px] tracking-widest text-zinc-500 mono uppercase mb-8 px-2">
          <p className="tracking-[0.5em]">OPERATIONS</p>
        </div>

        <form onSubmit={handleAddTask} className="mb-8 flex gap-4">
          <input
            type="text"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            placeholder="НОВАЯ ЗАДАЧА..."
            className="flex-1 bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-zinc-500 transition-colors placeholder-zinc-600"
          />
          <input
            type="text"
            value={newTaskDeadline}
            onChange={(e) => setNewTaskDeadline(e.target.value)}
            placeholder="ДЕДЛАЙН (ОПЦ.)"
            className="w-48 bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-zinc-500 transition-colors placeholder-zinc-600 hidden md:block"
          />
          <button type="submit" className="bg-white text-black px-6 py-3 rounded-lg font-bold hover:bg-zinc-200 transition-colors flex items-center justify-center shrink-0">
            <Plus className="w-5 h-5" />
          </button>
        </form>

        <div className="grid grid-cols-1 gap-4">
          {tasks.map((task) => (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              key={task.id}
              className="bg-zinc-800/40 border border-zinc-700/50 p-4 rounded-lg flex flex-col md:flex-row gap-4 justify-between group"
            >
              <div className="flex items-start gap-4 flex-1 min-w-0">
                <button
                  onClick={() => toggleStatus(task.id, task.status)}
                  className={`mt-0.5 w-5 h-5 border rounded flex-shrink-0 transition-colors flex items-center justify-center ${task.status === 'Done' ? 'bg-green-500/20 border-green-500 text-green-400' : 'bg-zinc-900 border-zinc-600 hover:border-zinc-400'}`}
                >
                  {task.status === 'Done' && <Plus className="w-3 h-3 rotate-45 transform" />}
                </button>
                <div className="flex flex-col gap-1 truncate w-full">
                  <p className={`text-sm tracking-wide ${task.status === 'Done' ? 'text-zinc-500 line-through' : 'text-zinc-200'}`}>
                    {task.title}
                  </p>
                  <div className="flex items-center gap-3 mt-2">
                    <span className={`px-2 py-0.5 text-[10px] rounded uppercase font-bold ${task.status === 'Done' ? 'bg-zinc-700/50 text-zinc-300' : 'bg-zinc-800 text-zinc-400'}`}>
                      {task.status}
                    </span>
                    <span className="text-[10px] bg-zinc-700 px-2 py-0.5 rounded text-zinc-300 font-bold uppercase truncate max-w-[100px]">
                      {getCreatorTag(task.creatorId, task.creatorName)}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="flex md:flex-col items-center md:items-end justify-between md:justify-start gap-2 shrink-0">
                <p className="text-[10px] text-zinc-500">
                  Срок: <span className="font-medium text-zinc-400">{task.deadline}</span>
                </p>
                {task.creatorId === auth.currentUser?.uid && (
                  <button 
                    onClick={() => deleteTask(task.id)}
                    className="text-zinc-600 hover:text-red-400 transition-colors p-1 md:opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </div>
        
      </div>
    </div>
  );
}
