
import React, { useState, useMemo, useEffect } from 'react';
import { Trade, Side, OrderType, AnalyticsSummary, TimeFrameStats, HourlyPerformance, SessionPerformance } from './types';
import { generateMockTrades, SYMBOLS } from './constants';
import StatCard from './components/StatCard';
import PerformanceCharts from './components/PerformanceCharts';
import AdvancedAnalytics from './components/AdvancedAnalytics';
import { analyzePerformance } from './services/geminiService';
import { 
  BarChart3, 
  History, 
  Settings, 
  Download, 
  Search, 
  Filter,
  TrendingUp,
  BrainCircuit,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  MessageSquare,
  Calendar,
  Layers,
  // Added AlertCircle to fix the "Cannot find name 'AlertCircle'" error
  AlertCircle
} from 'lucide-react';

const App: React.FC = () => {
  const [trades, setTrades] = useState<Trade[]>([]);
  const [selectedSymbol, setSelectedSymbol] = useState<string>('ALL');
  const [dateRange, setDateRange] = useState<string>('30D');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'journal'>('dashboard');

  useEffect(() => {
    setTrades(generateMockTrades(120));
  }, []);

  const filteredTrades = useMemo(() => {
    let result = trades;
    
    // Symbol Filter
    if (selectedSymbol !== 'ALL') {
      result = result.filter(t => t.symbol === selectedSymbol);
    }

    // Date Filter
    const now = Date.now();
    const daysMap: Record<string, number> = { '7D': 7, '30D': 30, '90D': 90, 'ALL': 3650 };
    const cutoff = now - (daysMap[dateRange] || 30) * 24 * 60 * 60 * 1000;
    result = result.filter(t => t.closeTime >= cutoff);

    return result;
  }, [trades, selectedSymbol, dateRange]);

  const stats = useMemo<AnalyticsSummary>(() => {
    if (filteredTrades.length === 0) {
      return {
        totalPnL: 0, winRate: 0, totalTrades: 0, totalVolume: 0, 
        totalFees: 0, avgTradeDuration: 0, longShortRatio: 0, 
        largestGain: 0, largestLoss: 0, avgWin: 0, avgLoss: 0, profitFactor: 1,
        makerFees: 0, takerFees: 0
      };
    }

    const wins = filteredTrades.filter(t => t.pnl > 0);
    const losses = filteredTrades.filter(t => t.pnl <= 0);
    const totalPnL = filteredTrades.reduce((acc, t) => acc + t.pnl, 0);
    const totalFees = filteredTrades.reduce((acc, t) => acc + t.fee, 0);
    const makerFees = filteredTrades.filter(t => t.feeType === 'MAKER').reduce((acc, t) => acc + t.fee, 0);
    const takerFees = filteredTrades.filter(t => t.feeType === 'TAKER').reduce((acc, t) => acc + t.fee, 0);
    const totalVolume = filteredTrades.reduce((acc, t) => acc + (t.entryPrice * t.quantity), 0);
    const totalDuration = filteredTrades.reduce((acc, t) => acc + (t.closeTime - t.openTime), 0);
    const longs = filteredTrades.filter(t => t.side === Side.LONG).length;
    const shorts = filteredTrades.filter(t => t.side === Side.SHORT).length;
    
    const grossProfit = wins.reduce((acc, t) => acc + t.pnl, 0);
    const grossLoss = Math.abs(losses.reduce((acc, t) => acc + t.pnl, 0));

    return {
      totalPnL,
      winRate: (wins.length / filteredTrades.length) * 100,
      totalTrades: filteredTrades.length,
      totalVolume,
      totalFees,
      avgTradeDuration: totalDuration / filteredTrades.length,
      longShortRatio: shorts === 0 ? longs : longs / shorts,
      largestGain: Math.max(...filteredTrades.map(t => t.pnl)),
      largestLoss: Math.min(...filteredTrades.map(t => t.pnl)),
      avgWin: wins.length > 0 ? grossProfit / wins.length : 0,
      avgLoss: losses.length > 0 ? grossLoss / losses.length : 0,
      profitFactor: grossLoss === 0 ? grossProfit : grossProfit / grossLoss,
      makerFees,
      takerFees
    };
  }, [filteredTrades]);

  const hourlyPerformance = useMemo<HourlyPerformance[]>(() => {
    const hours = Array.from({ length: 24 }, (_, i) => ({ hour: i, pnl: 0, count: 0 }));
    filteredTrades.forEach(t => {
      const h = new Date(t.closeTime).getUTCHours();
      hours[h].pnl += t.pnl;
      hours[h].count += 1;
    });
    return hours;
  }, [filteredTrades]);

  const sessionPerformance = useMemo<SessionPerformance[]>(() => {
    const sessions: Record<string, { pnl: number, wins: number, total: number }> = {
      'ASIA': { pnl: 0, wins: 0, total: 0 },
      'LONDON': { pnl: 0, wins: 0, total: 0 },
      'NEW YORK': { pnl: 0, wins: 0, total: 0 },
      'OTHER': { pnl: 0, wins: 0, total: 0 }
    };

    filteredTrades.forEach(t => {
      const h = new Date(t.closeTime).getUTCHours();
      let s = 'OTHER';
      if (h >= 0 && h < 8) s = 'ASIA';
      else if (h >= 8 && h < 14) s = 'LONDON';
      else if (h >= 14 && h < 21) s = 'NEW YORK';

      sessions[s].pnl += t.pnl;
      sessions[s].total += 1;
      if (t.pnl > 0) sessions[s].wins += 1;
    });

    return Object.entries(sessions).map(([name, data]) => ({
      session: name as any,
      pnl: data.pnl,
      winRate: data.total > 0 ? (data.wins / data.total) * 100 : 0
    }));
  }, [filteredTrades]);

  const orderTypeData = useMemo(() => {
    const types = [OrderType.MARKET, OrderType.LIMIT];
    return types.map(type => ({
      name: type,
      pnl: filteredTrades.filter(t => t.orderType === type).reduce((acc, t) => acc + t.pnl, 0)
    }));
  }, [filteredTrades]);

  const timeFrameData = useMemo<TimeFrameStats[]>(() => {
    const sorted = [...filteredTrades].sort((a, b) => a.closeTime - b.closeTime);
    let cumulative = 0;
    let peak = -Infinity;
    
    return sorted.map(t => {
      cumulative += t.pnl;
      peak = Math.max(peak, cumulative);
      const drawdown = peak - cumulative;
      return {
        timestamp: t.closeTime,
        pnl: t.pnl,
        cumulativePnL: cumulative,
        drawdown: drawdown > 0 ? -drawdown : 0
      };
    });
  }, [filteredTrades]);

  const handleRunAnalysis = async () => {
    setIsAnalyzing(true);
    const result = await analyzePerformance(filteredTrades, stats, sessionPerformance);
    setAiAnalysis(result);
    setIsAnalyzing(false);
  };

  const updateTradeNotes = (id: string, notes: string) => {
    setTrades(prev => prev.map(t => t.id === id ? { ...t, notes } : t));
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#0b0e11]">
      {/* Sidebar */}
      <aside className="w-64 border-r border-[#1a1d23] bg-[#0b0e11] flex flex-col">
        <div className="p-6">
          <div className="flex items-center space-x-2 mb-8">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <TrendingUp className="text-white w-5 h-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white uppercase italic">Deriverse</span>
          </div>

          <nav className="space-y-1">
            <button 
              onClick={() => setActiveTab('dashboard')}
              className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg transition-colors ${activeTab === 'dashboard' ? 'bg-indigo-600/10 text-indigo-400' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            >
              <BarChart3 size={20} />
              <span className="font-medium">Dashboard</span>
            </button>
            <button 
              onClick={() => setActiveTab('journal')}
              className={`w-full flex items-center space-x-3 px-3 py-2.5 rounded-lg transition-colors ${activeTab === 'journal' ? 'bg-indigo-600/10 text-indigo-400' : 'text-gray-400 hover:text-white hover:bg-white/5'}`}
            >
              <History size={20} />
              <span className="font-medium">Trade Journal</span>
            </button>
          </nav>
        </div>

        <div className="mt-auto p-6 space-y-4 border-t border-[#1a1d23]">
          <div className="bg-[#1a1d23] rounded-lg p-3">
             <div className="flex items-center space-x-2 mb-2 text-indigo-400">
                <Layers size={14} />
                <span className="text-[10px] font-bold uppercase tracking-wider">Trading Health</span>
             </div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs text-gray-500 font-medium">Profit Factor</span>
              <span className={`text-xs font-mono ${stats.profitFactor >= 1.5 ? 'text-emerald-400' : 'text-orange-400'}`}>{stats.profitFactor.toFixed(2)}</span>
            </div>
            <div className="w-full bg-gray-800 h-1 rounded-full overflow-hidden">
              <div className="bg-indigo-500 h-full transition-all" style={{ width: `${Math.min(100, stats.profitFactor * 33)}%` }}></div>
            </div>
          </div>
          
          <button className="w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-gray-400 hover:text-white transition-colors">
            <Settings size={20} />
            <span className="text-sm font-medium">Account Settings</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto bg-[#0b0e11] px-8 py-6">
        {/* Header */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 space-y-4 md:space-y-0">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center space-x-2">
              <span>Performance Analytics</span>
              {selectedSymbol !== 'ALL' && <span className="text-indigo-400 bg-indigo-400/10 px-2 py-0.5 rounded text-xs font-mono">{selectedSymbol}</span>}
            </h1>
            <p className="text-gray-500 text-sm">Deep metrics for precision execution tracking.</p>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex bg-[#1a1d23] border border-[#2d3748] rounded-lg p-1">
               {['7D', '30D', '90D', 'ALL'].map(range => (
                 <button
                    key={range}
                    onClick={() => setDateRange(range)}
                    className={`px-3 py-1.5 rounded text-[10px] font-bold transition-all ${dateRange === range ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' : 'text-gray-500 hover:text-gray-300'}`}
                 >
                    {range}
                 </button>
               ))}
            </div>

            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
              <select 
                value={selectedSymbol}
                onChange={(e) => setSelectedSymbol(e.target.value)}
                className="pl-10 pr-8 py-2 bg-[#1a1d23] border border-[#2d3748] rounded-lg text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 appearance-none min-w-[130px]"
              >
                <option value="ALL">All Assets</option>
                {SYMBOLS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <button 
              onClick={handleRunAnalysis}
              disabled={isAnalyzing}
              className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-900 rounded-lg text-xs font-bold text-white transition-all shadow-lg shadow-indigo-600/20"
            >
              <BrainCircuit size={16} className={isAnalyzing ? 'animate-pulse' : ''} />
              <span>{isAnalyzing ? 'Computing...' : 'AI Alpha Scan'}</span>
            </button>
          </div>
        </header>

        {activeTab === 'dashboard' ? (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
            {/* AI Insights Panel */}
            {aiAnalysis && (
              <div className="bg-indigo-600/5 border border-indigo-500/30 rounded-xl p-6 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity">
                  <BrainCircuit size={120} className="text-indigo-400" />
                </div>
                <div className="relative z-10">
                  <h3 className="text-indigo-400 font-bold flex items-center space-x-2 mb-4">
                    <BrainCircuit size={18} />
                    <span className="tracking-widest uppercase text-xs">Deriverse Intelligence Report</span>
                  </h3>
                  <p className="text-gray-300 leading-relaxed mb-6 font-medium border-l-2 border-indigo-500 pl-4">{aiAnalysis.summary}</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-[#1a1d23]/80 p-5 rounded-lg border border-[#2d3748] hover:border-emerald-500/30 transition-all">
                      <p className="text-[10px] font-black uppercase text-emerald-400 tracking-[0.2em] mb-3">Alpha Signals</p>
                      <ul className="space-y-2">
                        {aiAnalysis.strengths.map((s: string, i: number) => (
                          <li key={i} className="text-xs text-gray-400 flex items-start space-x-3">
                            <span className="mt-1 w-1.5 h-1.5 bg-emerald-500 rounded-full flex-shrink-0" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-[#1a1d23]/80 p-5 rounded-lg border border-[#2d3748] hover:border-rose-500/30 transition-all">
                      <p className="text-[10px] font-black uppercase text-rose-400 tracking-[0.2em] mb-3">Leakage Vectors</p>
                      <ul className="space-y-2">
                        {aiAnalysis.weaknesses.map((s: string, i: number) => (
                          <li key={i} className="text-xs text-gray-400 flex items-start space-x-3">
                            <span className="mt-1 w-1.5 h-1.5 bg-rose-500 rounded-full flex-shrink-0" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-[#1a1d23]/80 p-5 rounded-lg border border-[#2d3748] hover:border-indigo-500/30 transition-all">
                      <p className="text-[10px] font-black uppercase text-indigo-400 tracking-[0.2em] mb-3">Tactical Pivot</p>
                      <ul className="space-y-2">
                        {aiAnalysis.recommendations.map((s: string, i: number) => (
                          <li key={i} className="text-xs text-gray-400 flex items-start space-x-3">
                            <span className="mt-1 w-1.5 h-1.5 bg-indigo-500 rounded-full flex-shrink-0" />
                            <span>{s}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Top Level Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard 
                label="Net Realized PnL" 
                value={`$${stats.totalPnL.toLocaleString(undefined, { maximumFractionDigits: 2 })}`} 
                trend={stats.totalPnL >= 0 ? 'up' : 'down'}
                subValue={`Fees Paid: $${stats.totalFees.toFixed(2)}`}
              />
              <StatCard 
                label="Execution Win Rate" 
                value={`${stats.winRate.toFixed(1)}%`} 
                subValue={`${(stats.winRate * stats.totalTrades / 100).toFixed(0)} / ${stats.totalTrades} Trades`}
                trend={stats.winRate >= 50 ? 'up' : 'neutral'}
              />
              <StatCard 
                label="Profit Factor" 
                value={stats.profitFactor.toFixed(2)} 
                subValue="Gross Win / Gross Loss"
                trend={stats.profitFactor > 1 ? 'up' : 'down'}
              />
              <StatCard 
                label="Total Trading Volume" 
                value={`$${(stats.totalVolume / 1000).toFixed(1)}k`} 
                subValue={`${(stats.avgTradeDuration / 3600000).toFixed(1)}h Avg Duration`}
              />
            </div>

            {/* Performance Over Time */}
            <PerformanceCharts data={timeFrameData} />

            {/* Hourly & Session Insights */}
            <AdvancedAnalytics 
              hourlyData={hourlyPerformance} 
              sessionData={sessionPerformance}
              orderTypeData={orderTypeData}
            />

            {/* Risk & Fee Breakdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
               <div className="bg-[#1a1d23] border border-[#2d3748] rounded-xl p-6">
                  <h4 className="text-white font-semibold mb-6 flex items-center space-x-2">
                     <AlertCircle size={18} className="text-orange-400" />
                     <span>Advanced Risk Distribution</span>
                  </h4>
                  <div className="grid grid-cols-2 gap-8">
                     <div className="space-y-4">
                        <div className="flex justify-between items-center py-2 border-b border-[#2d3748]/50">
                           <span className="text-gray-400 text-xs uppercase font-bold">Largest Gain</span>
                           <span className="text-emerald-400 font-mono font-bold">+$${stats.largestGain.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-[#2d3748]/50">
                           <span className="text-gray-400 text-xs uppercase font-bold">Largest Loss</span>
                           <span className="text-rose-400 font-mono font-bold">-${Math.abs(stats.largestLoss).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center py-2">
                           <span className="text-gray-400 text-xs uppercase font-bold">Profit Bias</span>
                           <span className="text-indigo-400 font-mono">{(stats.avgWin / stats.avgLoss || 0).toFixed(2)}x</span>
                        </div>
                     </div>
                     <div className="space-y-4">
                        <div className="flex justify-between items-center py-2 border-b border-[#2d3748]/50">
                           <span className="text-gray-400 text-xs uppercase font-bold">Avg Win</span>
                           <span className="text-emerald-400/80 font-mono">${stats.avgWin.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b border-[#2d3748]/50">
                           <span className="text-gray-400 text-xs uppercase font-bold">Avg Loss</span>
                           <span className="text-rose-400/80 font-mono">-${stats.avgLoss.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-center py-2">
                           <span className="text-gray-400 text-xs uppercase font-bold">Directional Bias</span>
                           <span className="text-white font-mono">{stats.longShortRatio > 1 ? 'Bullish' : 'Bearish'}</span>
                        </div>
                     </div>
                  </div>
               </div>

               <div className="bg-[#1a1d23] border border-[#2d3748] rounded-xl p-6">
                  <h4 className="text-white font-semibold mb-6 flex items-center space-x-2">
                     <Download size={18} className="text-indigo-400" />
                     <span>Fee Composition</span>
                  </h4>
                  <div className="flex h-full pb-8">
                     <div className="flex-1 flex flex-col justify-center">
                        <div className="space-y-4 pr-6 border-r border-[#2d3748]">
                           <div>
                              <div className="flex justify-between text-xs mb-1">
                                 <span className="text-gray-500 font-bold uppercase">Maker Fees</span>
                                 <span className="text-white font-mono">${stats.makerFees.toFixed(2)}</span>
                              </div>
                              <div className="w-full bg-gray-800 h-1.5 rounded-full overflow-hidden">
                                 <div className="bg-emerald-500 h-full" style={{ width: `${(stats.makerFees / stats.totalFees) * 100}%` }}></div>
                              </div>
                           </div>
                           <div>
                              <div className="flex justify-between text-xs mb-1">
                                 <span className="text-gray-500 font-bold uppercase">Taker Fees</span>
                                 <span className="text-white font-mono">${stats.takerFees.toFixed(2)}</span>
                              </div>
                              <div className="w-full bg-gray-800 h-1.5 rounded-full overflow-hidden">
                                 <div className="bg-rose-500 h-full" style={{ width: `${(stats.takerFees / stats.totalFees) * 100}%` }}></div>
                              </div>
                           </div>
                        </div>
                     </div>
                     <div className="flex-1 flex flex-col items-center justify-center space-y-2">
                        <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest">Total Overhead</p>
                        <p className="text-2xl font-mono font-bold text-white">${stats.totalFees.toFixed(2)}</p>
                        <p className="text-[10px] text-gray-600 italic">Avg $${(stats.totalFees / stats.totalTrades).toFixed(2)} per trade</p>
                     </div>
                  </div>
               </div>
            </div>
          </div>
        ) : (
          /* Enhanced Trade Journal Table */
          <div className="bg-[#1a1d23] border border-[#2d3748] rounded-xl overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div className="p-4 border-b border-[#2d3748] flex justify-between items-center bg-[#1a1d23]">
               <div className="flex items-center space-x-4">
                  <div className="relative w-72">
                     <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-4 h-4" />
                     <input 
                        type="text" 
                        placeholder="Scan memos, assets, or sides..."
                        className="w-full pl-10 pr-4 py-2 bg-[#0b0e11] border border-[#2d3748] rounded-lg text-xs font-bold text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder:text-gray-700"
                     />
                  </div>
               </div>
               <div className="flex items-center space-x-3 text-xs text-gray-500 font-mono">
                  <Calendar size={14} className="text-indigo-400" />
                  <span>{filteredTrades.length} Samples in Range</span>
               </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#1a1d23] text-gray-500 text-[10px] font-black uppercase tracking-[0.2em] border-b border-[#2d3748]">
                    <th className="px-6 py-5">Instrument / Type</th>
                    <th className="px-6 py-5 text-right">Position Detail</th>
                    <th className="px-6 py-5 text-right">Execution Price</th>
                    <th className="px-6 py-5 text-right">Net PnL / ROI</th>
                    <th className="px-6 py-5 text-right">Fee Attribution</th>
                    <th className="px-6 py-5">Timeline</th>
                    <th className="px-6 py-5">Trading Log</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2d3748]/30">
                  {filteredTrades.map((trade) => (
                    <tr key={trade.id} className="hover:bg-indigo-500/[0.02] transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-4">
                          <div className={`w-8 h-8 rounded flex items-center justify-center bg-opacity-10 ${trade.side === Side.LONG ? 'bg-emerald-500' : 'bg-rose-500'}`}>
                            {trade.side === Side.LONG ? <ArrowUpRight size={16} className="text-emerald-500" /> : <ArrowDownRight size={16} className="text-rose-500" />}
                          </div>
                          <div>
                            <p className="text-white font-bold text-sm tracking-tight">{trade.symbol}</p>
                            <p className={`text-[10px] font-black uppercase tracking-wider ${trade.side === Side.LONG ? 'text-emerald-500' : 'text-rose-500'}`}>
                              {trade.side} <span className="text-gray-600">|</span> <span className="text-indigo-400/70">{trade.orderType}</span>
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <p className="text-gray-300 font-mono text-sm font-medium">{trade.quantity.toFixed(3)}</p>
                        <p className="text-[10px] text-gray-600 font-bold uppercase tracking-tighter">BASE UNIT</p>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <p className="text-white font-mono text-sm">${trade.entryPrice.toLocaleString()}</p>
                        <p className="text-gray-600 font-mono text-[10px]">${trade.exitPrice.toLocaleString()}</p>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex flex-col items-end">
                           <p className={`font-mono font-bold text-sm ${trade.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                              {trade.pnl >= 0 ? '+' : ''}${Math.abs(trade.pnl).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                           </p>
                           <div className={`flex items-center space-x-1 text-[10px] font-black ${trade.pnl >= 0 ? 'text-emerald-500/50' : 'text-rose-500/50'}`}>
                              <span>{((trade.pnl / (trade.entryPrice * trade.quantity)) * 100).toFixed(2)}% ROI</span>
                           </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <p className="text-gray-400 font-mono text-xs">${trade.fee.toFixed(2)}</p>
                        <p className={`text-[10px] font-black tracking-widest ${trade.feeType === 'MAKER' ? 'text-indigo-500' : 'text-gray-600'}`}>{trade.feeType}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-gray-300 text-[11px] font-medium">{new Date(trade.closeTime).toLocaleDateString()}</p>
                        <p className="text-gray-600 text-[10px] font-mono">{new Date(trade.closeTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center group/note bg-[#0b0e11]/50 px-2 py-1 rounded border border-transparent hover:border-[#2d3748] transition-all">
                          <input 
                            type="text"
                            value={trade.notes}
                            onChange={(e) => updateTradeNotes(trade.id, e.target.value)}
                            placeholder="Add execution note..."
                            className="bg-transparent border-none text-gray-400 text-[11px] w-full focus:outline-none focus:ring-0 focus:text-white placeholder:text-gray-800"
                          />
                          <MessageSquare size={10} className="text-gray-700 opacity-20 group-hover/note:opacity-100 transition-opacity flex-shrink-0 ml-2" />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;