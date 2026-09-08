import React from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: string;
  className?: string;
}

/** Shared modal shell: backdrop + centered glass panel. Content (header/body/footer) is left to the caller. */
export const Modal: React.FC<ModalProps> = ({ onClose, children, maxWidth = 'max-w-lg', className = '' }) => (
  <div
    className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200"
    onClick={onClose}
  >
    <div
      className={`glass-panel bg-slate-900/95 w-full ${maxWidth} rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200 ${className}`}
      onClick={(e) => e.stopPropagation()}
    >
      {children}
    </div>
  </div>
);

export const ModalCloseButton: React.FC<{ onClose: () => void; className?: string }> = ({ onClose, className = '' }) => (
  <button onClick={onClose} className={`text-slate-400 hover:text-white transition-colors ${className}`}>
    <X size={20} />
  </button>
);
