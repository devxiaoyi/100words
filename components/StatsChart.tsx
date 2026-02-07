import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { SkillSession } from '../types';

interface StatsChartProps {
  sessions: SkillSession[];
}

// Transform raw session data into a last 7 days format for the chart
const processData = (sessions: SkillSession[]) => {
    // In a real app, we would map actual dates. For this demo, we use the mock data structure directly or fallback.
    // Assuming sessions might be formatted as { date: 'Mon', minutes: 30 } for simplicity here.
    // If not, we'd transform it.
    return sessions; 
};

const StatsChart: React.FC<StatsChartProps> = ({ sessions }) => {
  const data = processData(sessions);

  return (
    <div className="w-full h-64 mt-8 p-4 bg-axiom-card/30 rounded-xl border border-white/5">
        <h4 className="text-sm font-medium text-gray-400 mb-4 uppercase tracking-wider">Activity (Last 7 Days)</h4>
        <ResponsiveContainer width="100%" height="85%">
            <AreaChart data={data}>
                <defs>
                    <linearGradient id="colorMinutes" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0}/>
                    </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis 
                    dataKey="date" 
                    stroke="#94a3b8" 
                    tick={{fill: '#94a3b8', fontSize: 12}} 
                    tickLine={false}
                    axisLine={false}
                />
                <YAxis 
                    stroke="#94a3b8" 
                    tick={{fill: '#94a3b8', fontSize: 12}} 
                    tickLine={false}
                    axisLine={false}
                    unit="m"
                />
                <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', borderColor: '#475569', color: '#f8fafc' }}
                    itemStyle={{ color: '#8b5cf6' }}
                    cursor={{ stroke: '#8b5cf6', strokeWidth: 1 }}
                />
                <Area 
                    type="monotone" 
                    dataKey="minutes" 
                    stroke="#8b5cf6" 
                    strokeWidth={3}
                    fillOpacity={1} 
                    fill="url(#colorMinutes)" 
                />
            </AreaChart>
        </ResponsiveContainer>
    </div>
  );
};

export default StatsChart;