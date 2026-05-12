import { useState, useEffect } from 'react';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { auth } from '../firebase';
import { Cloud, Link2, Database, AlertCircle } from 'lucide-react';

export default function Integrations() {
  const [token, setToken] = useState(localStorage.getItem('gcp_token') || '');
  const [sites, setSites] = useState<any[]>([]);
  const [selectedSite, setSelectedSite] = useState(localStorage.getItem('gcp_selected_site') || '');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const connectGoogle = async () => {
    setIsLoading(true);
    setError('');
    const provider = new GoogleAuthProvider();
    provider.addScope('https://www.googleapis.com/auth/webmasters.readonly');

    provider.setCustomParameters({
      prompt: 'consent'
    });

    try {
      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential?.accessToken) {
        setToken(credential.accessToken);
        localStorage.setItem('gcp_token', credential.accessToken);
        await fetchSites(credential.accessToken);
      }
    } catch (err: any) {
      console.error('Auth error', err);
      setError(err.message || 'Ошибка авторизации Google Cloud');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSites = async (accessToken: string) => {
    try {
      const res = await fetch('https://www.googleapis.com/webmasters/v3/sites', {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      
      if (res.status === 401) {
        setToken('');
        localStorage.removeItem('gcp_token');
        setError('Токен истек. Подключите аккаунт заново.');
        return;
      }
      
      const data = await res.json();
      if (data.siteEntry) {
        setSites(data.siteEntry);
        if (!selectedSite && data.siteEntry.length > 0) {
           setSelectedSite(data.siteEntry[0].siteUrl);
           localStorage.setItem('gcp_selected_site', data.siteEntry[0].siteUrl);
        }
      } else {
        setSites([]);
        setError('В Google Search Console не найдено сайтов.');
      }
    } catch (e: any) {
      console.error(e);
      setError('Ошибка при загрузке сайтов: ' + e.message);
    }
  };

  useEffect(() => {
    if (token) {
      fetchSites(token);
    }
  }, [token]);

  const handleSelectSite = (url: string) => {
    setSelectedSite(url);
    localStorage.setItem('gcp_selected_site', url);
  };

  const disconnect = () => {
    setToken('');
    localStorage.removeItem('gcp_token');
    localStorage.removeItem('gcp_selected_site');
    setSites([]);
    setSelectedSite('');
  };

  return (
    <div className="flex-1 flex flex-col bg-zinc-950 min-h-screen text-zinc-100 font-sans overflow-hidden">
      <header className="h-16 border-b border-zinc-800 flex items-center justify-between px-6 md:px-8 bg-black/50 backdrop-blur-md shrink-0">
        <h2 className="text-xl font-medium tracking-tight">Интеграции</h2>
      </header>

      <div className="flex-1 p-6 overflow-y-auto w-full max-w-5xl mx-auto flex flex-col">
        <div className="flex justify-between items-center text-[10px] tracking-widest text-zinc-500 mono uppercase mb-8 px-2">
          <p className="tracking-[0.5em]">DATA SOURCES</p>
        </div>

        {error && (
          <div className="p-4 mb-6 border border-red-500/20 bg-red-500/10 rounded-lg flex items-center gap-3 text-red-400 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <p>{error}</p>
          </div>
        )}

        <div className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl flex flex-col gap-6">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shadow-lg">
                  <Cloud className="w-5 h-5 text-black" />
                </div>
                <h3 className="text-lg font-medium text-white">Google Cloud API</h3>
              </div>
              <p className="text-sm text-zinc-400 max-w-lg mt-4">
                Подключите ваш аккаунт Google для интеграции с Google Search Console (GSC) и импорта реальных аналитических данных прямо на панель управления.
                <br /><br />
                <span className="text-xs text-zinc-500 mono italic">Требуются права на просмотр данных в Search Console.</span>
              </p>
            </div>
            
            {token ? (
              <button onClick={disconnect} className="px-4 py-2 border border-zinc-700 text-zinc-400 text-sm font-medium rounded-lg hover:bg-zinc-800 transition-colors">
                Отключить
              </button>
            ) : (
              <button 
                onClick={connectGoogle} 
                disabled={isLoading}
                className="px-6 py-2 bg-white text-black text-sm font-bold rounded-lg hover:bg-zinc-200 transition-colors flex items-center gap-2"
              >
                {isLoading ? 'Подключение...' : 'Подключить Google'}
              </button>
            )}
          </div>

          {token && sites.length > 0 && (
            <div className="mt-4 border-t border-zinc-800 pt-6">
              <h4 className="text-sm font-medium text-zinc-300 mb-4 flex items-center gap-2">
                <Database className="w-4 h-4 text-zinc-500" /> Источник данных GSC
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {sites.map(site => (
                  <button
                    key={site.siteUrl}
                    onClick={() => handleSelectSite(site.siteUrl)}
                    className={`p-4 rounded-lg flex items-center gap-3 border text-left transition-colors ${selectedSite === site.siteUrl ? 'border-zinc-500 bg-zinc-800' : 'border-zinc-800 bg-zinc-900 hover:bg-zinc-800'}`}
                  >
                    <Link2 className={`w-4 h-4 flex-shrink-0 ${selectedSite === site.siteUrl ? 'text-zinc-200' : 'text-zinc-500'}`} />
                    <span className="text-sm text-zinc-200 truncate">{site.siteUrl.replace('https://', '').replace('/', '')}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
