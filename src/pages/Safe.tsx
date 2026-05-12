import React, { useState, useEffect, useRef } from "react";
import { useWorkspace } from "../contexts/WorkspaceContext";
import { collection, query, where, onSnapshot, doc, setDoc, deleteDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { auth, db, storage } from "../firebase";
import { motion } from "motion/react";
import { ShieldAlert, UploadCloud, File, Trash2, Download, AlertCircle } from "lucide-react";
import { format } from "date-fns";

export default function Safe() {
  const { currentWorkspace } = useWorkspace();
  const [files, setFiles] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!currentWorkspace) return;

    const q = query(
      collection(db, 'files'),
      where('workspaceId', '==', currentWorkspace.id)
    );

    const unsub = onSnapshot(q, (snap) => {
       const list: any[] = snap.docs.map(d => ({ id: d.id, ...d.data() }));
       setFiles(list.sort((a,b) => b.createdAt?.toMillis() - a.createdAt?.toMillis()));
    });

    return () => unsub();
  }, [currentWorkspace]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected || !currentWorkspace || !auth.currentUser) return;
    
    setError("");
    setUploading(true);
    setProgress(0);

    try {
      // Create a reference in Firebase Storage
      const storageRef = ref(storage, `workspaces/${currentWorkspace.id}/${Date.now()}_${selected.name}`);
      const uploadTask = uploadBytesResumable(storageRef, selected);

      uploadTask.on('state_changed', 
        (snapshot) => {
          const p = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setProgress(p);
        },
        (error) => {
          console.error("Storage upload error:", error);
          setError("Ошибка загрузки файла. Убедитесь, что Firebase Storage включен: " + error.message);
          setUploading(false);
        },
        async () => {
          // Success
          try {
            const url = await getDownloadURL(uploadTask.snapshot.ref);
            
            // Save to Firestore
            const newFileRef = doc(collection(db, 'files'));
            await setDoc(newFileRef, {
               name: selected.name,
               url: url,
               size: selected.size,
               type: selected.type,
               creatorId: auth.currentUser!.uid,
               workspaceId: currentWorkspace.id,
               createdAt: serverTimestamp()
            });
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
          } catch(err: any) {
            setError("Ошибка сохранения метаданных: " + err.message);
            setUploading(false);
          }
        }
      );
    } catch (err: any) {
      setError(err.message);
      setUploading(false);
    }
  };

  const deleteFile = async (id: string) => {
     if (!confirm("Удалить файл?")) return;
     try {
       await deleteDoc(doc(db, 'files', id));
     } catch(e: any) {
       setError("Ошибка удаления: " + e.message);
     }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex-1 flex flex-col bg-zinc-950 min-h-screen text-zinc-100 font-sans overflow-hidden"
    >
      <header className="h-16 border-b border-zinc-800 flex items-center justify-between px-6 md:px-8 bg-black/50 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-3">
          <ShieldAlert className="w-5 h-5 text-red-400" />
          <h2 className="text-xl font-medium tracking-tight">Сейф</h2>
        </div>
      </header>

      <div className="flex-1 p-6 overflow-y-auto w-full max-w-5xl mx-auto flex flex-col gap-8">
        <div className="flex justify-between items-center text-[10px] tracking-widest text-zinc-500 mono uppercase px-2">
          <p className="tracking-[0.5em]">SECURE_STORAGE</p>
        </div>

        {error && (
          <div className="p-4 border border-red-500/20 bg-red-500/10 rounded-lg flex items-center gap-3 text-red-400 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl relative overflow-hidden group">
          <div className="relative z-10 flex flex-col items-center justify-center p-8 border-2 border-dashed border-zinc-700/50 rounded-lg bg-zinc-950/50 hover:bg-zinc-900 transition-colors">
            <UploadCloud className="w-10 h-10 text-zinc-500 mb-4" />
            <h3 className="text-sm font-medium text-white mb-2">Загрузить новый файл</h3>
            <p className="text-xs text-zinc-500 mb-6 text-center max-w-xs">Безопасное хранилище для вашей команды. Доступ к файлам защищен правилами Firebase.</p>
            
            <input 
              type="file" 
              ref={fileInputRef}
              onChange={handleFileUpload} 
              className="hidden" 
              id="file-upload" 
            />
            <label 
              htmlFor="file-upload" 
              className="px-6 py-2 bg-white text-black font-bold text-sm rounded-lg hover:bg-zinc-200 transition-colors cursor-pointer"
            >
              Выбрать файл
            </label>

            {uploading && (
               <div className="w-full max-w-sm mt-6">
                 <div className="flex justify-between text-xs text-zinc-400 mb-2 mono">
                   <span>ЗАГРУЗКА...</span>
                   <span>{Math.round(progress)}%</span>
                 </div>
                 <div className="h-1 w-full bg-zinc-800 rounded-full overflow-hidden">
                   <div className="h-full bg-white transition-all duration-300" style={{ width: `${progress}%` }}></div>
                 </div>
               </div>
            )}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-medium text-zinc-500 uppercase tracking-widest mb-4 mono">Зашифрованные Файлы ({files.length})</h3>
          
          {files.length === 0 && !uploading && (
             <div className="text-center p-12 text-zinc-600 text-sm italic">
                Сейф пуст.
             </div>
          )}

          <div className="flex flex-col gap-3">
             {files.map(f => (
                <div key={f.id} className="bg-zinc-800/40 border border-zinc-800 p-4 rounded-xl flex items-center justify-between group hover:border-zinc-600 transition-colors">
                   <div className="flex items-center gap-4 overflow-hidden">
                      <div className="w-10 h-10 bg-zinc-900 rounded-lg flex items-center justify-center shrink-0">
                         <File className="w-5 h-5 text-zinc-300" />
                      </div>
                      <div className="min-w-0">
                         <a href={f.url} target="_blank" rel="noreferrer" className="font-medium text-sm text-zinc-200 hover:text-white truncate block transition-colors">
                           {f.name}
                         </a>
                         <p className="text-xs text-zinc-500 mono flex items-center gap-2 mt-1">
                            {f.createdAt ? format(f.createdAt.toDate(), 'dd.MM.yyyy HH:mm') : ''}
                            <span>•</span>
                            {(f.size / 1024 / 1024).toFixed(2)} MB
                         </p>
                      </div>
                   </div>

                   <div className="flex items-center gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      <a href={f.url} target="_blank" rel="noreferrer" className="p-2 text-zinc-400 hover:text-white bg-zinc-700/50 rounded-lg transition-colors">
                         <Download className="w-4 h-4" />
                      </a>
                      {f.creatorId === auth.currentUser?.uid && (
                         <button onClick={() => deleteFile(f.id)} className="p-2 text-zinc-400 hover:text-red-400 bg-zinc-700/50 rounded-lg transition-colors">
                            <Trash2 className="w-4 h-4" />
                         </button>
                      )}
                   </div>
                </div>
             ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
