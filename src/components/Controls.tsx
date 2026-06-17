/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Config } from '../types';
import { Info, Minus, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ControlsProps {
  config: Config;
  setConfig: (config: Config) => void;
  position: { x: number, y: number };
  onDragEnd: (event: any, info: any) => void;
}

export default function Controls({ config, setConfig, position, onDragEnd }: ControlsProps) {
  const [isMinimized, setIsMinimized] = useState(false);
  const [activeInfo, setActiveInfo] = useState<string | null>(null);

  const handleChange = (key: keyof Config, value: any) => {
    setConfig({ ...config, [key]: value });
  };

  const handleRestart = () => {
    const currentCount = config.boidCount;
    handleChange('boidCount', currentCount + 1);
    setTimeout(() => handleChange('boidCount', currentCount), 10);
  };

  return (
    <motion.aside 
      drag
      dragMomentum={false}
      dragElastic={0.1}
      onDragEnd={onDragEnd}
      initial={false}
      animate={{ 
        x: position.x,
        y: position.y,
        opacity: 1,
        width: isMinimized ? '140px' : '275px',
      }}
      style={{ left: 0, top: 0 }}
      transition={{ 
        x: { type: "spring", stiffness: 500, damping: 50, restDelta: 0.1 },
        y: { type: "spring", stiffness: 500, damping: 50, restDelta: 0.1 },
        width: { type: "spring", stiffness: 300, damping: 30 },
        opacity: { duration: 0.2 }
      }}
      className="fixed glass-panel rounded-2xl border border-white/20 flex flex-col z-[100] shadow-[0_30px_60px_rgba(0,0,0,0.8)] overflow-hidden cursor-default select-none border-l-4 border-l-[#00D1FF]"
    >
      {/* Header / Drag Handle */}
      <div className="flex items-center justify-between p-4 border-b border-white/10 bg-white/5 cursor-move">
        <div className="flex flex-col">
          <h1 className="text-[10px] font-bold tracking-[0.2em] text-[#00D1FF] uppercase leading-none">Controller</h1>
          {!isMinimized && (
            <h2 className="text-sm font-semibold text-white tracking-tight mt-1">ボイド制御</h2>
          )}
        </div>
        <button 
          onClick={() => setIsMinimized(!isMinimized)}
          className="p-2 bg-[#00D1FF] hover:bg-cyan-400 text-black rounded-lg transition-all flex items-center justify-center shadow-lg active:scale-90"
          title={isMinimized ? "開く" : "閉じる"}
        >
          {isMinimized ? <Plus className="w-4 h-4 stroke-[3px]" /> : <Minus className="w-4 h-4 stroke-[3px]" />}
        </button>
      </div>

      <AnimatePresence>
        {!isMinimized && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="p-2.5 space-y-2"
          >
            {/* Simulation Weights */}
            <div className="space-y-1">
               <ParamSlider 
                label="結合" 
                value={config.cohesionWeight} 
                max={3} 
                onChange={(v) => handleChange('cohesionWeight', v)} 
                info="仲間が集まっている中心方向へ向かおうとする力です。値が大きいほど密集します。"
                activeInfo={activeInfo}
                setActiveInfo={setActiveInfo}
              />
              <ParamSlider 
                label="整列" 
                value={config.alignmentWeight} 
                max={3} 
                onChange={(v) => handleChange('alignmentWeight', v)} 
                info="近隣の個体と同じ速度・方向に合わせようとする力です。値が大きいほど一糸乱れぬ動きになります。"
                activeInfo={activeInfo}
                setActiveInfo={setActiveInfo}
              />
              <ParamSlider 
                label="分離" 
                value={config.separationWeight} 
                max={3} 
                onChange={(v) => handleChange('separationWeight', v)} 
                info="個体同士がぶつからないよう、適度な距離を保とうとする力です。値が大きいほど個体間隔が広がります。"
                activeInfo={activeInfo}
                setActiveInfo={setActiveInfo}
              />
              <ParamSlider 
                label="気まぐれ" 
                value={config.wanderWeight} 
                max={2} 
                onChange={(v) => handleChange('wanderWeight', v)} 
                info="先頭の個体がランダムに方向を変えようとする力です。値が大きいほど不規則に動きます。"
                activeInfo={activeInfo}
                setActiveInfo={setActiveInfo}
              />
            </div>

            {/* Migratory Bird Mode */}
            <div className="pt-2 border-t border-white/10 space-y-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                  <span>渡り鳥モード (V字飛行)</span>
                  <button 
                    onMouseEnter={() => setActiveInfo('migratory')}
                    onMouseLeave={() => setActiveInfo(null)}
                    className="text-slate-600 hover:text-cyan-400 transition-colors"
                  >
                    <Info className="w-3 h-3" />
                  </button>
                </div>
                <button
                  onClick={() => handleChange('migratoryMode', !config.migratoryMode)}
                  className={`px-2 py-0.5 rounded text-[8px] font-bold uppercase tracking-widest transition-all ${config.migratoryMode ? 'bg-[#00D1FF] text-black' : 'bg-white/5 text-white/40 border border-white/10'}`}
                >
                  {config.migratoryMode ? 'ON' : 'OFF'}
                </button>
              </div>
              
              <AnimatePresence>
                {activeInfo === 'migratory' && (
                  <div className="p-2 bg-slate-900 border border-white/10 rounded mb-1">
                    <p className="text-[9px] text-slate-300 leading-normal">
                      航空力学的なメリットを再現し、前方の個体の斜め後ろに位置取ろうとします。自然にV字隊列を形成します。
                    </p>
                  </div>
                )}
              </AnimatePresence>

              {config.migratoryMode && (
                <ParamSlider 
                  label="形式力" 
                  value={config.formationWeight} 
                  max={3} 
                  onChange={(v) => handleChange('formationWeight', v)} 
                  info="隊列を維持しようとする力です。"
                  activeInfo={activeInfo}
                  setActiveInfo={setActiveInfo}
                />
              )}
            </div>

            {/* Environment Settings */}
            <div className="pt-2 border-t border-white/10 space-y-1">
              <div className="flex items-center justify-between text-[9px] text-slate-500 font-bold uppercase tracking-widest">
                <span>個体数</span>
                <span className="text-white font-mono">{config.boidCount}</span>
              </div>
              <input
                type="range"
                min="10"
                max="800"
                step="10"
                value={config.boidCount}
                onChange={(e) => handleChange('boidCount', parseInt(e.target.value))}
              />
              
              <div className="flex items-center justify-between text-[9px] text-slate-500 font-bold uppercase tracking-widest">
                <span>感知半径 (通常)</span>
                <span className="text-white font-mono">{config.perceptionRadius}px</span>
              </div>
              <input
                type="range"
                min="10"
                max="150"
                value={config.perceptionRadius}
                onChange={(e) => handleChange('perceptionRadius', parseInt(e.target.value))}
              />

              <div className="flex items-center justify-between text-[9px] text-slate-400 font-bold uppercase tracking-widest pt-1">
                <span>最小回避距離 (Separation)</span>
                <span className="text-white font-mono">{config.separationRadius}px</span>
              </div>
              <input
                type="range"
                min="5"
                max="100"
                value={config.separationRadius}
                onChange={(e) => handleChange('separationRadius', parseInt(e.target.value))}
              />

              <div className="flex items-center justify-between text-[9px] text-slate-400 font-bold uppercase tracking-widest pt-1">
                <span>最高速度 (Max Speed)</span>
                <span className="text-white font-mono">{config.maxSpeed.toFixed(1)}</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                step="0.1"
                value={config.maxSpeed}
                onChange={(e) => handleChange('maxSpeed', parseFloat(e.target.value))}
              />

              <div className="flex items-center justify-between text-[9px] text-slate-400 font-bold uppercase tracking-widest pt-1">
                <span>操舵力 (Max Force)</span>
                <span className="text-white font-mono">{config.maxForce.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.01"
                max="0.5"
                step="0.01"
                value={config.maxForce}
                onChange={(e) => handleChange('maxForce', parseFloat(e.target.value))}
              />
            </div>

            <div className="pt-2">
              <button 
                onClick={handleRestart}
                className="w-full py-2.5 bg-[#00D1FF] text-black font-bold text-[10px] uppercase tracking-[0.2em] rounded-lg hover:bg-cyan-400 transition-all active:scale-[0.98] shadow-lg shadow-cyan-500/20"
              >
                シミュレーション再起動
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.aside>
  );
}

function ParamSlider({ 
  label, 
  value, 
  max, 
  onChange, 
  info, 
  activeInfo, 
  setActiveInfo 
}: { 
  label: string; 
  value: number; 
  max: number; 
  onChange: (v: number) => void;
  info: string;
  activeInfo: string | null;
  setActiveInfo: (s: string | null) => void;
}) {
  const isInfo = activeInfo === label;
  
  return (
    <div className="space-y-1 relative">
      <div className="flex justify-between items-center text-[9px] uppercase tracking-widest font-bold">
        <div className="flex items-center gap-1.5 text-slate-400">
          <span>{label}</span>
          <button 
            onMouseEnter={() => setActiveInfo(label)}
            onMouseLeave={() => setActiveInfo(null)}
            className="text-slate-600 hover:text-cyan-400 transition-colors"
          >
            <Info className="w-3 h-3" />
          </button>
        </div>
        <span className="text-[#00D1FF] font-mono">{(value / max).toFixed(2)}</span>
      </div>
      
      <input
        type="range"
        min="0"
        max={max}
        step="0.05"
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />

      <AnimatePresence>
        {isInfo && (
          <motion.div 
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute -top-12 left-0 w-full p-2 bg-slate-900 border border-white/10 rounded shadow-xl z-50 pointer-events-none"
          >
            <p className="text-[9px] text-slate-300 leading-normal">{info}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

