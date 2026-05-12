import React, { useState } from 'react';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import { Shield, Sparkles } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion } from 'motion/react';

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleGoogleAuth = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-4 relative overflow-hidden font-sans">
      <div className="absolute inset-0 bg-zinc-950"></div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-white/5 rounded-full blur-[100px] pointer-events-none"></div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[400px] z-10"
      >
        <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-2xl flex flex-col shadow-2xl">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shadow-lg">
              <div className="w-5 h-5 bg-black rotate-45"></div>
            </div>
            <h1 className="font-bold tracking-tight text-xl text-white">WorkSpace</h1>
          </div>

          <p className="text-sm text-zinc-400 mb-8 leading-relaxed">
            Авторизуйтесь для доступа к аналитике и командному центру.
          </p>

          {error && (
            <div className="w-full p-3 mb-6 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg">
              {error}
            </div>
          )}

          <div className="w-full space-y-4">
            <button
              onClick={handleGoogleAuth}
              className="w-full bg-white text-black py-3 rounded-lg text-sm font-bold hover:bg-zinc-200 transition-colors flex justify-center items-center gap-2 shadow-sm"
            >
              <Sparkles className="w-4 h-4" />
              Войти через Google
            </button>
            
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-zinc-800"></span>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-zinc-900 px-2 text-zinc-500 font-medium">Или по email</span>
              </div>
            </div>

            <form onSubmit={handleAuth} className="w-full space-y-4">
              <input
                type="email"
                placeholder="Email адрес"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-600 transition-colors placeholder-zinc-500 text-white"
                required
              />
              <input
                type="password"
                placeholder="Пароль"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-zinc-500 focus:ring-1 focus:ring-zinc-600 transition-colors placeholder-zinc-500 text-white"
                required
              />
              <button
                type="submit"
                className="w-full bg-zinc-800 text-white py-3 rounded-lg text-sm font-bold hover:bg-zinc-700 transition-colors shadow-sm"
              >
                {isLogin ? 'Авторизация' : 'Регистрация'}
              </button>
            </form>
          </div>

          <div className="w-full mt-6 text-sm text-center">
            <button 
              onClick={() => setIsLogin(!isLogin)} 
              className="text-zinc-400 hover:text-white transition-colors"
            >
              {isLogin ? 'Нет аккаунта? Создать' : 'Уже есть аккаунт? Войти'}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
