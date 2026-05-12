import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './hooks/useAuth';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Tasks from './pages/Tasks';
import Messages from './pages/Messages';
import Calendar from './pages/Calendar';
import Integrations from './pages/Integrations';
import Team from './pages/Team';
import Safe from './pages/Safe';
import Sidebar from './components/Sidebar';
import { WorkspaceProvider, useWorkspace } from './contexts/WorkspaceContext';

const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-4 h-4 bg-white animate-ping rounded-full"></div>
      </div>
    );
  }
  
  if (!user) {
    return <Navigate to="/login" />;
  }
  
  return <>{children}</>;
};

const WorkspaceGate = ({ children }: { children: React.ReactNode }) => {
  const { currentWorkspace, loading, createWorkspace, pendingInvites, joinWorkspace } = useWorkspace();
  
  if (loading) {
     return (
        <div className="flex-1 bg-zinc-950 min-h-screen text-white flex items-center justify-center font-mono text-xs tracking-widest uppercase">
          ЗАГРУЗКА РАБОЧЕГО ПРОСТРАНСТВА...
        </div>
     );
  }

  if (!currentWorkspace) {
     return (
        <div className="flex-1 bg-zinc-950 min-h-screen text-white flex flex-col items-center justify-center p-6">
           <div className="max-w-md w-full bg-zinc-900 border border-zinc-800 p-8 rounded-xl flex flex-col items-center text-center shadow-2xl">
              <div className="w-12 h-12 bg-white rounded-lg flex items-center justify-center mb-6">
                 <div className="w-6 h-6 bg-black rotate-45"></div>
              </div>
              <h2 className="text-xl font-bold mb-2 text-zinc-100">Инициализация Команды</h2>
              <p className="text-sm text-zinc-400 mb-8">Для начала работы необходимо создать безопасное рабочее пространство для вашей команды, либо принять приглашение.</p>
              
              {pendingInvites.length > 0 ? (
                <div className="w-full mb-6">
                  <h3 className="text-xs font-medium text-zinc-500 uppercase tracking-widest mb-4 mono text-left">Ваши приглашения ({pendingInvites.length})</h3>
                  <div className="flex flex-col gap-3">
                    {pendingInvites.map(ws => (
                       <div key={ws.id} className="w-full bg-zinc-800 border border-zinc-700 p-4 rounded-lg flex justify-between items-center text-left">
                         <div>
                            <p className="font-bold text-zinc-200">{ws.name}</p>
                            <p className="text-xs text-zinc-500">Доступ предоставлен</p>
                         </div>
                         <button onClick={() => joinWorkspace(ws.id)} className="px-4 py-2 bg-white hover:bg-zinc-200 text-black text-xs font-bold rounded transition-colors">
                           Присоединиться
                         </button>
                       </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <button 
                onClick={() => createWorkspace('Оперативный Штаб')}
                className="w-full py-3 bg-white text-black font-bold text-sm rounded-lg hover:bg-zinc-200 transition-colors mt-4"
              >
                 Создать Пространство
              </button>
           </div>
        </div>
     );
  }
  return <>{children}</>;
}

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="flex min-h-screen bg-black text-white">
      <Sidebar />
      <div className="flex-1 lg:ml-64 flex flex-col min-w-0">
        <WorkspaceGate>
          {children}
        </WorkspaceGate>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <WorkspaceProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            
            <Route path="/" element={<ProtectedRoute><AppLayout><Dashboard /></AppLayout></ProtectedRoute>} />
            <Route path="/safe" element={<ProtectedRoute><AppLayout><Safe /></AppLayout></ProtectedRoute>} />
            <Route path="/team" element={<ProtectedRoute><AppLayout><Team /></AppLayout></ProtectedRoute>} />
            <Route path="/tasks" element={<ProtectedRoute><AppLayout><Tasks /></AppLayout></ProtectedRoute>} />
            <Route path="/calendar" element={<ProtectedRoute><AppLayout><Calendar /></AppLayout></ProtectedRoute>} />
            <Route path="/messages" element={<ProtectedRoute><AppLayout><Messages /></AppLayout></ProtectedRoute>} />
            <Route path="/integrations" element={<ProtectedRoute><AppLayout><Integrations /></AppLayout></ProtectedRoute>} />
            
            {/* Catch all */}
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </BrowserRouter>
      </WorkspaceProvider>
    </AuthProvider>
  );
}

