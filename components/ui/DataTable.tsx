import React from 'react';

interface Column {
  label: React.ReactNode;
  align?: 'left' | 'center' | 'right';
  className?: string;
}

export const TableContainer: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`overflow-x-auto ${className}`}>
    <table className="w-full text-left text-sm text-slate-300">{children}</table>
  </div>
);

const alignClass = (align?: Column['align']) => (align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left');

export const TableHead: React.FC<{ columns: Column[] }> = ({ columns }) => (
  <thead className="text-xs uppercase bg-slate-800/80 text-slate-400 border-b border-white/5 sticky top-0 z-10">
    <tr>
      {columns.map((c, i) => (
        <th key={i} className={`px-4 py-3 ${alignClass(c.align)} ${c.className || ''}`}>
          {c.label}
        </th>
      ))}
    </tr>
  </thead>
);

export const TableBody: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <tbody className="divide-y divide-white/5">{children}</tbody>
);
