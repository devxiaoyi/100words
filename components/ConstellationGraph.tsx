
import React, { useRef, useEffect, useState } from 'react';
import { Axiom, Topic } from '../types';

interface ConstellationGraphProps {
  topic: Topic;
  onNodeClick: (axiomId: number) => void;
}

const ConstellationGraph: React.FC<ConstellationGraphProps> = ({ topic, onNodeClick }) => {
  // We'll generate a static layout based on the number of nodes
  // using a spiral pattern to simulate a "path" or "galaxy"
  const nodes = topic.axioms;
  const totalNodes = nodes.length;
  
  // Layout Constants
  const centerX = 400;
  const centerY = 300;
  const initialRadius = 40;
  const radiusGrowth = 25;
  const angleIncrement = 0.8; // Radians

  const getNodePosition = (index: number) => {
    const angle = index * angleIncrement;
    const radius = initialRadius + (index * radiusGrowth);
    const x = centerX + radius * Math.cos(angle);
    const y = centerY + radius * Math.sin(angle);
    return { x, y };
  };

  return (
    <div className="w-full h-[600px] bg-black relative overflow-hidden rounded-3xl border border-gray-800 shadow-2xl">
        {/* Background Stars (Static CSS) */}
        <div className="absolute inset-0 opacity-50" style={{
            backgroundImage: 'radial-gradient(white 1px, transparent 1px)',
            backgroundSize: '50px 50px'
        }}></div>
        <div className="absolute inset-0 bg-gradient-to-br from-black via-slate-900 to-indigo-950 opacity-80"></div>

        <svg className="w-full h-full cursor-grab active:cursor-grabbing" viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice">
            <defs>
                <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
                    <feMerge>
                        <feMergeNode in="coloredBlur"/>
                        <feMergeNode in="SourceGraphic"/>
                    </feMerge>
                </filter>
            </defs>

            {/* Connecting Lines */}
            {nodes.map((node, i) => {
                if (i === 0) return null;
                const prev = getNodePosition(i - 1);
                const curr = getNodePosition(i);
                const isUnlocked = node.id <= topic.totalUnlocked;
                
                return (
                    <line 
                        key={`link-${i}`}
                        x1={prev.x} y1={prev.y}
                        x2={curr.x} y2={curr.y}
                        stroke={isUnlocked ? "#10b981" : "#334155"}
                        strokeWidth={isUnlocked ? 2 : 1}
                        strokeDasharray={isUnlocked ? "0" : "5,5"}
                        className="transition-all duration-1000"
                        filter={isUnlocked ? "url(#glow)" : ""}
                    />
                );
            })}

            {/* Nodes */}
            {nodes.map((node, i) => {
                const pos = getNodePosition(i);
                const isUnlocked = node.id <= topic.totalUnlocked;
                const isCurrent = node.id === topic.totalUnlocked;
                
                return (
                    <g 
                        key={`node-${node.id}`} 
                        onClick={() => isUnlocked && onNodeClick(node.id)}
                        className={`transition-all duration-500 ${isUnlocked ? 'cursor-pointer hover:opacity-80' : 'opacity-40'}`}
                    >
                        {/* Outer Glow for Current */}
                        {isCurrent && (
                            <circle cx={pos.x} cy={pos.y} r="20" fill="#10b981" opacity="0.2" className="animate-pulse-slow" />
                        )}

                        {/* Main Star Body */}
                        <circle 
                            cx={pos.x} cy={pos.y} 
                            r={isCurrent ? 8 : 5} 
                            fill={isUnlocked ? "#f0fdf4" : "#475569"} 
                            filter={isUnlocked ? "url(#glow)" : ""}
                        />
                        
                        {/* Label */}
                        <text 
                            x={pos.x} y={pos.y + 20} 
                            textAnchor="middle" 
                            fill={isUnlocked ? "white" : "#64748b"} 
                            className="text-[10px] font-sans pointer-events-none select-none"
                            style={{ textShadow: '0 1px 2px black' }}
                        >
                            {node.title}
                        </text>
                    </g>
                );
            })}
        </svg>

        <div className="absolute bottom-4 right-4 text-xs text-gray-500 font-mono bg-black/50 px-2 py-1 rounded">
            Pan & Zoom (Auto-Layout)
        </div>
    </div>
  );
};

export default ConstellationGraph;
