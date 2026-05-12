import { useState, useEffect } from "react";
import { Area, AreaChart, ResponsiveContainer, XAxis, Tooltip } from "recharts";
import { Share2, Link2, AlertCircle } from "lucide-react";
import { motion } from "motion/react";
import { format, subDays } from "date-fns";
import { Link } from "react-router-dom";
import { useWorkspace } from "../contexts/WorkspaceContext";

export default function Dashboard() {
  const [realData, setRealData] = useState<any>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [siteUrl, setSiteUrl] = useState('');
  const { currentWorkspace } = useWorkspace();

  useEffect(() => {
    const token = localStorage.getItem('gcp_token');
    const site = localStorage.getItem('gcp_selected_site');
    
    if (token && site) {
      setSiteUrl(site);
      setIsConnected(true);
      fetchRealGSCData(token, site);
    } else {
      setIsConnected(false);
      setLoading(false);
    }
  }, []);

  const fetchRealGSCData = async (token: string, site: string) => {
    setLoading(true);
    try {
      // Fetch past 30 days, ending 3 days ago (GSC data delay)
      const endDate = format(subDays(new Date(), 3), 'yyyy-MM-dd'); 
      const startDate = format(subDays(new Date(), 3 + 30), 'yyyy-MM-dd');
      
      const res = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          startDate,
          endDate,
          dimensions: ['date']
        })
      });
      
      if (res.status === 401 || res.status === 403) {
         // Token expired or invalid
         setIsConnected(false);
         setLoading(false);
         return;
      }

      const data = await res.json();
      if (data.rows) {
        const formatted = data.rows.map((row: any) => ({
          time: row.keys[0].split('-').slice(1).join('/'),
          requests: row.impressions,
          clicks: row.clicks
        }));
        
        const totals = data.rows.reduce((acc: any, row: any) => ({
          impressions: acc.impressions + row.impressions,
          clicks: acc.clicks + row.clicks
        }), { impressions: 0, clicks: 0 });

        setRealData({
          chart: formatted,
          totals
        });
      } else {
        setRealData({ chart: [], totals: { impressions: 0, clicks: 0 } });
      }
    } catch (e) {
      console.error('Error fetching GSC data:', e);
      setIsConnected(false);
    }
    setLoading(false);
  };

  const chartData = isConnected && realData?.chart?.length > 0 ? realData.chart : [];
  const metrics = isConnected && realData ? {
    impressions: realData.totals.impressions.toLocaleString(),
    clicks: realData.totals.clicks.toLocaleString()
  } : {
    impressions: "0",
    clicks: "0"
  };

  return (
    <div className="flex-1 flex flex-col bg-zinc-950 min-h-screen text-zinc-100 font-sans overflow-hidden">
      {/* Top Header */}
      <header className="h-16 border-b border-zinc-800 flex items-center justify-between px-8 bg-black/50 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-4">
          <h2 className="text-xl font-medium tracking-tight hidden md:block">Панель Управления</h2>
          <div className="hidden md:flex items-center gap-2 mono text-[10px] text-zinc-500 tracking-[0.2em] ml-4">
            <span className="w-1.5 h-1.5 bg-white rounded-full"></span> V-PWA: АВТОНОМНАЯ_СТАТИСТИКА
          </div>
        </div>
        <div className="flex gap-4">
          <button className="flex items-center gap-2 px-4 py-1.5 border border-zinc-700 bg-zinc-900 text-sm font-medium rounded-md hover:bg-zinc-800 transition-colors">
            <Share2 className="w-4 h-4" /> <span className="hidden md:inline">Публичная_Ссылка</span>
          </button>
        </div>
      </header>

      <div className="flex-1 p-6 flex flex-col gap-6 overflow-y-auto w-full max-w-7xl mx-auto">
        <div className="flex justify-between items-center text-[10px] tracking-widest text-zinc-500 mono uppercase px-2">
          <p className="tracking-[0.5em]">DASHBOARD</p>
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 bg-zinc-600 rounded-full"></span> {!isConnected ? "ОТКЛЮЧЕНО" : "LIVE_DATA"}
            </span>
          </div>
        </div>

        {!isConnected && !loading && (
          <div className="border border-zinc-500/20 bg-zinc-500/10 p-4 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-zinc-400" />
              <p className="text-sm text-zinc-300">Данные отсутствуют. Подключите Google Cloud для загрузки реальной аналитики.</p>
            </div>
            <Link to="/integrations" className="px-4 py-2 bg-white text-black rounded-lg text-sm font-medium hover:bg-zinc-200 transition-colors hidden md:block">
              Настроить интеграцию
            </Link>
          </div>
        )}

        {/* Chart Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-zinc-900/50 border border-zinc-800 rounded-xl p-6 relative overflow-hidden h-[400px] flex flex-col"
        >
          <div className="flex justify-between items-center mb-6 text-sm font-medium">
            <h3>{!isConnected ? 'ТЕЛЕМЕТРИЯ (НЕТ ДАННЫХ)' : `ОБЗОР_ПОКАЗОВ: ${siteUrl.replace('https://', '').replace('/', '')}`}</h3>
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <span className="w-2 h-2 bg-white rounded-full"></span> ИМПРЕССИИ (GSC)
            </div>
          </div>
          
          <div className="flex-1 w-full min-h-0 relative z-10">
            {loading ? (
              <div className="w-full h-full flex items-center justify-center text-zinc-500 mono text-xs uppercase tracking-widest">
                Загрузка данных...
              </div>
            ) : chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorRequests" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#71717a" stopOpacity={0.2}/>
                      <stop offset="100%" stopColor="#71717a" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="time" axisLine={false} tickLine={false} tick={{fill: '#71717a', fontSize: 10}} dy={10} minTickGap={20} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', fontSize: '12px', borderRadius: '0.5rem' }}
                    itemStyle={{ color: '#fff' }}
                  />
                  <Area type="monotone" dataKey="requests" stroke="#a1a1aa" strokeWidth={2} fillOpacity={1} fill="url(#colorRequests)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
               <div className="w-full h-full flex items-center justify-center text-zinc-500 mono text-xs tracking-widest uppercase">
                  НЕТ ДАННЫХ
               </div>
            )}
          </div>
        </motion.div>

        {/* Bottom Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-xl flex flex-col justify-between shadow-2xl relative overflow-hidden">
             <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 blur-3xl"></div>
             <p className="text-xs text-zinc-500 uppercase tracking-widest flex items-center gap-2"><svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg> Показы (GSC / 30 DAY)</p>
             <div className="flex items-end justify-between mt-4">
               <span className="text-2xl font-semibold text-white">{metrics.impressions}</span>
             </div>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-xl flex flex-col justify-between shadow-2xl relative overflow-hidden">
             <p className="text-xs text-zinc-500 uppercase tracking-widest flex items-center gap-2"><svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg> Клики (GSC / 30 DAY)</p>
             <div className="flex items-end justify-between mt-4">
               <span className="text-2xl font-semibold text-white">{metrics.clicks}</span>
             </div>
          </div>
          <div className="bg-zinc-900 border border-zinc-800 p-5 rounded-xl flex flex-col justify-between shadow-2xl relative overflow-hidden">
             <p className="text-xs text-zinc-500 uppercase tracking-widest flex items-center gap-2"><svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> Команда</p>
             <div className="flex items-end justify-between mt-4">
               <span className="text-2xl font-semibold text-white">{currentWorkspace?.members?.length || 1} Участник(ов)</span>
               <Link to="/team" className="text-zinc-400 hover:text-zinc-300 transition-colors text-xs font-bold">Manage</Link>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
