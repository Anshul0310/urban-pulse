import React, { useEffect, useRef } from 'react';
import { Terminal, Cpu, Wrench, CheckCircle, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const RightPanel = ({ logs }) => {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  const getLogStyle = (type) => {
    switch(type) {
      case 'info': return { color: 'var(--text-secondary)', icon: <Terminal size={14} /> };
      case 'ai': return { color: 'var(--accent-blue)', icon: <Cpu size={14} />, bg: 'rgba(0, 210, 255, 0.1)' };
      case 'tool': return { color: 'var(--accent-amber)', icon: <Wrench size={14} /> };
      case 'tool_result': return { color: 'var(--accent-green)', icon: <CheckCircle size={14} />, bg: 'rgba(6, 214, 160, 0.1)' };
      case 'error': return { color: 'var(--accent-red)', icon: <AlertCircle size={14} /> };
      case 'warning': return { color: 'var(--accent-amber)', icon: <AlertCircle size={14} /> };
      default: return { color: 'var(--text-primary)', icon: <Terminal size={14} /> };
    }
  };

  return (
    <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="panel-header">
        <Cpu size={20} color="var(--accent-purple)" />
        Agent Event Log
      </div>
      
      <div className="panel-content" style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
        <AnimatePresence>
          {logs.length === 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '50%' }}>
              Awaiting Multimodal Input...
            </motion.div>
          )}
          {logs.map((log, index) => {
            const style = getLogStyle(log.type);
            return (
              <motion.div 
                key={index}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                style={{ 
                  marginBottom: '12px', 
                  color: style.color,
                  background: style.bg || 'transparent',
                  padding: style.bg ? '8px 10px' : '0 10px',
                  borderRadius: '6px',
                  borderLeft: style.bg ? `2px solid ${style.color}` : 'none'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px', opacity: 0.7, fontSize: '0.75rem' }}>
                  {style.icon}
                  <span>[{log.time}] {log.type.toUpperCase()}</span>
                </div>
                <div style={{ paddingLeft: '20px', lineHeight: '1.4' }}>
                  {log.message}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>
    </div>
  );
};

export default RightPanel;
