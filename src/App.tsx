/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RotateCcw, Download, Upload } from 'lucide-react';
import BoidsCanvas from './components/BoidsCanvas';
import Controls from './components/Controls';
import { Config } from './types';

const DEFAULT_CONFIG: Config = {
  boidCount: 200,
  maxSpeed: 4,
  maxForce: 0.1,
  perceptionRadius: 50,
  separationRadius: 25,
  separationWeight: 1.5,
  alignmentWeight: 1.0,
  cohesionWeight: 1.0,
  wanderWeight: 0,
  migratoryMode: false,
  formationWeight: 1.5,
  showPerception: false,
  color: '#22d3ee', // cyan-400
};

export default function App() {
  const [config, setConfig] = useState<Config>(() => {
    const saved = localStorage.getItem('boids-config');
    if (saved) {
      try {
        return { ...DEFAULT_CONFIG, ...JSON.parse(saved) };
      } catch (e) {
        return DEFAULT_CONFIG;
      }
    }
    return DEFAULT_CONFIG;
  });
  const [showHelp, setShowHelp] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [fps, setFps] = useState(60);
  const [controlsPos, setControlsPos] = useState(() => {
    const saved = localStorage.getItem('boids-controls-pos');
    return saved ? JSON.parse(saved) : { x: 32, y: 32 };
  });

  const handleSetConfig = (newConfig: Config) => {
    setConfig(newConfig);
    localStorage.setItem('boids-config', JSON.stringify(newConfig));
  };

  const handleResetControls = () => {
    const defaultPos = { x: 32, y: 32 };
    setControlsPos(defaultPos);
    localStorage.removeItem('boids-controls-pos');
  };

  const handleExportJSON = () => {
    const dataStr = JSON.stringify(config, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `boids-config-${new Date().toISOString().slice(0,10)}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const importedConfig = JSON.parse(event.target?.result as string);
        // Basic validation: ensure all keys exist or merge with defaults
        const finalConfig = { ...DEFAULT_CONFIG, ...importedConfig };
        handleSetConfig(finalConfig);
      } catch (err) {
        console.error('Failed to parse JSON:', err);
        alert('JSONファイルの読み込みに失敗しました。');
      }
    };
    reader.readAsText(file);
    // Reset input so searching for same file works again
    e.target.value = '';
  };

  const handleDragEnd = (_: any, info: any) => {
    setControlsPos((prev: { x: number; y: number }) => {
      const nextX = prev.x + info.offset.x;
      const nextY = prev.y + info.offset.y;

      // 画面端から少し余裕を持たせて制限（完全に見失わないように）
      const padding = 40;
      const constrainedX = Math.max(0, Math.min(nextX, window.innerWidth - padding));
      const constrainedY = Math.max(0, Math.min(nextY, window.innerHeight - padding));

      const nextPos = { x: constrainedX, y: constrainedY };
      localStorage.setItem('boids-controls-pos', JSON.stringify(nextPos));
      return nextPos;
    });
  };

  return (
    <div className="flex h-screen w-screen bg-[#0A0A0B] text-slate-300 font-sans overflow-hidden select-none relative">
      <main className="flex-grow flex flex-col relative w-full h-full">
        {/* Top Header Bar */}
        <header className="h-16 w-full flex items-center justify-between px-8 border-b border-white/5 bg-[#0D0D10]/50 z-20">
          <div className="flex items-center space-x-6">
            <div className="flex items-center text-[10px] text-white uppercase tracking-widest font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00D1FF] shadow-[0_0_8px_#00D1FF] mr-3 animate-pulse"></span>
              エンジン状態: <span className="text-slate-400 ml-2">稼働中</span>
            </div>
            <div className="h-4 w-[1px] bg-white/10"></div>
            <div className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">
              FPS: <span className={fps < 30 ? "text-red-400" : fps < 50 ? "text-yellow-400" : "text-white"}>{fps.toFixed(1)}</span>
            </div>
          </div>
          <div className="flex space-x-2">
            <button 
              onClick={handleExportJSON}
              title="パラメータを保存 (JSON)"
              className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center text-white/40 cursor-pointer hover:bg-white/5 hover:text-white transition-all shadow-lg"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <label 
              title="パラメータを読み込み (JSON)"
              className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center text-white/40 cursor-pointer hover:bg-white/5 hover:text-white transition-all shadow-lg"
            >
              <Upload className="w-3.5 h-3.5" />
              <input 
                type="file" 
                accept=".json" 
                onChange={handleImportJSON} 
                className="hidden" 
              />
            </label>
            <button 
              onClick={handleResetControls}
              title="UI配置をリセット"
              className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center text-white/40 cursor-pointer hover:bg-white/5 hover:text-white transition-all shadow-lg"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button 
              onClick={() => setShowHelp(true)}
              className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center text-white/40 cursor-pointer hover:bg-white/5 hover:text-white transition-all text-xs font-mono"
            >
              ?
            </button>
            <button 
              onClick={() => setShowSettings(true)}
              className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center text-white/40 cursor-pointer hover:bg-white/5 hover:text-white transition-all text-xs font-mono"
            >
              ⚙
            </button>
          </div>
        </header>

        {/* Canvas Simulation */}
        <div className="flex-grow w-full h-full overflow-hidden relative">
          <BoidsCanvas 
            config={config} 
            onFPSUpdate={setFps} 
          />
          
          {/* Controls - Floating UI */}
          <Controls 
            config={config} 
            setConfig={handleSetConfig} 
            position={controlsPos}
            onDragEnd={handleDragEnd}
          />
          
          {/* Overlay HUD Info */}
          <div className="absolute bottom-8 right-8 flex space-x-4 pointer-events-none z-10">
            <div className="glass-panel p-5 rounded-xl border border-white/10">
              <div className="text-[9px] text-slate-500 uppercase tracking-[0.2em] mb-2 font-bold font-sans">インタラクション</div>
              <div className="text-xs text-white font-mono opacity-80">クリックで天敵モード切替</div>
            </div>
            <div className="glass-panel p-5 rounded-xl border border-white/10">
              <div className="text-[9px] text-slate-500 uppercase tracking-[0.2em] mb-2 font-bold font-sans">システムステータス</div>
              <div className="text-xs text-white font-mono opacity-80 uppercase tracking-wider">Simulation Active</div>
            </div>
            <div className="glass-panel p-5 rounded-xl border border-white/10">
              <div className="text-[9px] text-slate-500 uppercase tracking-[0.2em] mb-2 font-bold font-sans">シミュレーション名</div>
              <div className="text-xs text-white font-mono opacity-80">BOIDS EMERGENCE</div>
            </div>
          </div>
        </div>

        {/* Help Modal */}
        <AnimatePresence>
          {showHelp && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHelp(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6"
            >
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="max-w-lg w-full glass-panel rounded-2xl border border-white/10 p-8 space-y-6"
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-light text-white tracking-tight">ボイド・シミュレーターについて</h3>
                  <button onClick={() => setShowHelp(false)} className="text-slate-500 hover:text-white transition-colors">✕</button>
                </div>
                <div className="space-y-4 text-sm text-slate-400 leading-relaxed">
                  <p>
                    このシミュレーターは、1986年にクレイグ・レイノルズが考案した、鳥の群れなどの動物の群集行動を模倣するアルゴリズムです。
                  </p>
                  <p>
                    各個体（ボイド）は以下の3つの単純なルールに従うだけで、複雑で創発的な群れの挙動を見せます：
                  </p>
                  <ul className="list-disc pl-5 space-y-2">
                    <li><strong className="text-white">分離 (Separation):</strong> 近くの個体とぶつからないように離れる。</li>
                    <li><strong className="text-white">整列 (Alignment):</strong> 近くの個体と同じ方向・速度に合わせる。</li>
                    <li><strong className="text-white">結合 (Cohesion):</strong> 近くの個体の中心に向かって移動する。</li>
                  </ul>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Settings Modal */}
        <AnimatePresence>
          {showSettings && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowSettings(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-6"
            >
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="max-w-md w-full glass-panel rounded-2xl border border-white/10 p-8 space-y-6"
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-light text-white tracking-tight">システム設定</h3>
                  <button onClick={() => setShowSettings(false)} className="text-slate-500 hover:text-white transition-colors">✕</button>
                </div>
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-widest text-slate-500">感知範囲の可視化</span>
                    <button 
                      onClick={() => handleSetConfig({ ...config, showPerception: !config.showPerception })}
                      className={`px-4 py-2 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all border ${
                        config.showPerception 
                          ? "bg-[#00D1FF]/10 text-[#00D1FF] border-[#00D1FF]/30 shadow-[0_0_15px_rgba(0,209,255,0.1)]" 
                          : "bg-white/5 text-slate-500 border-white/10"
                      }`}
                    >
                      {config.showPerception ? "ON" : "OFF"}
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-widest text-slate-500">個体カラー</span>
                    <div className="flex gap-2">
                      {["#22d3ee", "#f43f5e", "#10b981", "#ffffff"].map(c => (
                        <button 
                          key={c}
                          onClick={() => handleSetConfig({ ...config, color: c })}
                          style={{ backgroundColor: c }}
                          className={`w-6 h-6 rounded-full border-2 ${config.color === c ? "border-white" : "border-transparent"}`}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
