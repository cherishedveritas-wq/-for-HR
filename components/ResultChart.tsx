import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';
import { CalculationResult } from '../types';

interface ResultChartProps {
  result: CalculationResult;
}

const COLORS = ['#3b82f6', '#0ea5e9', '#ef4444', '#6366f1'];

const ResultChart: React.FC<ResultChartProps> = ({ result }) => {
  // 기본급(주휴포함), 통상수당, 연장수당, 야간수당으로 구성
  const data = [
    { name: '기본급(주휴포함)', amount: result.basePay, color: COLORS[0] },
    { name: '통상수당', amount: result.fixedAllowance, color: COLORS[1] },
    { name: '연장수당', amount: result.overtimeAllowance, color: COLORS[2] },
    { name: '야간수당', amount: result.nightAllowance, color: COLORS[3] },
  ].filter(d => d.amount > 0);

  return (
    <div className="w-full h-72 bg-white rounded-xl shadow-sm border border-slate-100 p-4 flex flex-col">
      <h3 className="text-sm font-semibold text-slate-500 mb-4">급여 구성 (세전 월급)</h3>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          layout="vertical"
          data={data}
          margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} />
          <XAxis type="number" hide />
          <YAxis 
            dataKey="name" 
            type="category" 
            width={110} 
            tick={{fontSize: 11, fontWeight: 500}} 
          />
          <Tooltip 
            formatter={(value: number) => [`${Math.floor(value).toLocaleString()} 원`, '금액']}
            cursor={{fill: '#f8fafc'}}
          />
          <Bar dataKey="amount" radius={[0, 4, 4, 0]} barSize={24}>
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ResultChart;