import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Circle, Loader2, Brain, Layers, Sparkles, Shield, ChevronRight, FileText, LayoutTemplate } from 'lucide-react';

const AgentPanel = ({ tasks, isThinking, validation, onApplyRecommendation }) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', background: 'white' }}>

      {/* Header */}
      <div style={{ padding: '16px 20px', borderBottom: '1px solid #f1f5f9', flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '28px', height: '28px', borderRadius: '8px', background: 'linear-gradient(135deg, #6366f1, #a855f7)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', flexShrink: 0 }}>
            <Sparkles size={14} />
          </div>
          <div>
            <div style={{ fontSize: '13px', fontWeight: '700', color: '#0f172a' }}>Aura Agent</div>
            <div style={{ fontSize: '11px', color: '#94a3b8', fontWeight: '500' }}>Slide Architect</div>
          </div>
        </div>
      </div>

      {/* Scrollable stream */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>

        {/* Validation / Design Audit */}
        {validation && (
          <motion.div
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            style={{ marginBottom: '20px', padding: '18px', background: '#f8fafc', borderRadius: '14px', border: '1px solid #e2e8f0' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#6366f1', marginBottom: '4px' }}>
                  <Shield size={14} />
                  <span style={{ fontSize: '11px', fontWeight: '800', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Design Audit</span>
                </div>
                <div style={{ fontSize: '22px', fontWeight: '800', color: '#0f172a' }}>Grade {validation.grade}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '22px', fontWeight: '800', color: validation.score >= 80 ? '#10b981' : '#f59e0b' }}>{validation.score}%</div>
                <div style={{ fontSize: '10px', fontWeight: '700', color: '#94a3b8' }}>SCORE</div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginBottom: '16px' }}>
              {(validation.checks || []).map((check, idx) => (
                <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '5px 8px', background: 'white', borderRadius: '8px', border: '1px solid #f1f5f9' }}>
                  {check.status === 'pass'
                    ? <CheckCircle2 size={10} style={{ color: '#10b981' }} />
                    : <Circle size={10} style={{ color: '#f59e0b' }} />}
                  <span style={{ fontSize: '10px', fontWeight: '600', color: '#475569' }}>{check.category}</span>
                </div>
              ))}
            </div>

            {validation.recommendations?.length > 0 && (
              <div>
                <div style={{ fontSize: '10px', fontWeight: '800', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Recommendations</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {validation.recommendations.map((rec, idx) => (
                    <div key={idx} style={{ padding: '10px 12px', background: 'white', borderRadius: '10px', border: '1px solid #f1f5f9' }}>
                      <div style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a', marginBottom: '3px', display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <Sparkles size={11} style={{ color: '#6366f1' }} />
                        {rec.label}
                      </div>
                      <p style={{ fontSize: '11px', color: '#64748b', lineHeight: '1.5', marginBottom: '8px' }}>{rec.description}</p>
                      <button
                        onClick={() => onApplyRecommendation(rec.prompt)}
                        style={{ width: '100%', padding: '5px', borderRadius: '6px', background: '#f1f5f9', border: 'none', color: '#6366f1', fontSize: '11px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
                      >
                        Apply <ChevronRight size={11} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* Task stream */}
        <AnimatePresence>
          {tasks.map((task, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.06 }}
              style={{ marginBottom: '14px' }}
            >
              {/* Tool badge */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '3px 10px', background: task.tool === 'template' ? '#f0fdf4' : '#f8fafc', borderRadius: '6px', border: `1px solid ${task.tool === 'template' ? '#86efac' : '#e2e8f0'}` }}>
                  {task.tool === 'thinking' && <Brain size={11} style={{ color: '#6366f1' }} />}
                  {task.tool === 'presentation' && <Layers size={11} style={{ color: '#6366f1' }} />}
                  {task.tool === 'template' && <LayoutTemplate size={11} style={{ color: '#16a34a' }} />}
                  <span style={{ fontSize: '10px', fontWeight: '700', color: task.tool === 'template' ? '#15803d' : '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    {task.tool === 'thinking' ? 'Reasoning' : task.tool === 'template' ? 'Template' : 'Building'}
                  </span>
                  <span style={{ fontSize: '10px', color: '#cbd5e1' }}>·</span>
                  <span style={{ fontSize: '11px', fontWeight: '600', color: task.tool === 'template' ? '#15803d' : '#475569' }}>{task.toolLabel}</span>
                </div>
              </div>

              {/* Color swatches for template tasks */}
              {task.swatches && (
                <div style={{ marginLeft: '2px', marginBottom: '6px', display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                  {task.swatches.map((color, ci) => (
                    <div key={ci} title={color} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                      <div style={{ width: '20px', height: '20px', borderRadius: '5px', background: color, border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }} />
                      <span style={{ fontSize: '8px', color: '#94a3b8', fontFamily: 'monospace' }}>{color.slice(1)}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Description — for presentation tasks */}
              {task.description && (
                <div style={{ marginLeft: '2px', padding: '8px 12px', background: task.tool === 'template' ? '#f0fdf4' : '#fafafa', borderRadius: '8px', border: `1px solid ${task.tool === 'template' ? '#bbf7d0' : '#f1f5f9'}`, borderLeft: `3px solid ${task.tool === 'template' ? '#4ade80' : '#6366f120'}` }}>
                  {task.description.split('\n').map((line, li) => (
                    <div key={li} style={{
                      fontSize: li === 0 ? '12px' : '11px',
                      fontWeight: li === 0 ? '600' : '400',
                      color: li === 0 ? (task.tool === 'template' ? '#15803d' : '#1e293b') : '#94a3b8',
                      lineHeight: '1.5',
                      marginTop: li > 0 ? '3px' : 0,
                      fontFamily: li > 0 ? 'monospace' : 'inherit',
                    }}>
                      {line}
                    </div>
                  ))}
                </div>
              )}

              {/* Subtask checklist — for thinking tasks */}
              {task.subtasks && (
                <div style={{ marginLeft: '2px', padding: '4px 0' }}>
                  {task.remaining > 0 && (
                    <div style={{ fontSize: '11px', fontWeight: '700', color: '#94a3b8', marginBottom: '6px', paddingLeft: '4px' }}>
                      {task.remaining} step{task.remaining !== 1 ? 's' : ''} remaining
                    </div>
                  )}
                  {task.subtasks.map((sub, sIdx) => (
                    <div key={sIdx} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '6px', padding: '6px 8px', borderRadius: '8px', background: sub.status === 'active' ? '#f5f3ff' : 'transparent', transition: 'background 0.2s' }}>
                      <div style={{ flexShrink: 0, marginTop: '1px' }}>
                        {sub.status === 'done' && <CheckCircle2 size={13} style={{ color: '#22c55e' }} />}
                        {sub.status === 'active' && <Loader2 size={13} style={{ color: '#6366f1', animation: 'spin 1s linear infinite' }} />}
                        {sub.status === 'pending' && <Circle size={13} style={{ color: '#e2e8f0' }} />}
                      </div>
                      <span style={{
                        fontSize: '12px',
                        color: sub.status === 'active' ? '#4338ca' : sub.status === 'done' ? '#94a3b8' : '#cbd5e1',
                        fontWeight: sub.status === 'active' ? '600' : '400',
                        textDecoration: sub.status === 'done' ? 'line-through' : 'none',
                        lineHeight: '1.5',
                      }}>
                        {sub.label}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {/* Thinking pulse */}
        {isThinking && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 12px', background: '#f5f3ff', borderRadius: '8px', border: '1px solid #e8e5ff' }}
          >
            <Loader2 size={13} style={{ color: '#6366f1', animation: 'spin 1s linear infinite', flexShrink: 0 }} />
            <span style={{ fontSize: '12px', fontWeight: '600', color: '#4338ca' }}>Crafting your deck…</span>
          </motion.div>
        )}

        {/* Empty state */}
        {!isThinking && tasks.length === 0 && !validation && (
          <div style={{ padding: '24px 8px', textAlign: 'left' }}>
            <div style={{ fontSize: '12px', fontWeight: '700', color: '#cbd5e1', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>How to start</div>
            {[
              'Create a 4-slide pitch deck for a SaaS startup',
              'Build a Q3 performance review with KPI metrics',
              'Make a competitive comparison slide — us vs. competitor',
            ].map((tip, i) => (
              <div key={i} style={{ fontSize: '12px', color: '#94a3b8', padding: '6px 0', borderBottom: i < 2 ? '1px solid #f8fafc' : 'none', lineHeight: '1.5' }}>
                "{tip}"
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AgentPanel;
