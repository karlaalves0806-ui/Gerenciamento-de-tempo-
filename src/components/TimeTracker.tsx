/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Project, Subordinate, TimeLog } from '../types.js';
import { Clock, Play, Pause, Square, Plus, Trash2, Calendar, FileText, CheckCircle2, ListFilter, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface TimeTrackerProps {
  projects: Project[];
  subordinates: Subordinate[];
  timeLogs: TimeLog[];
  onAddTimeLog: (log: TimeLog) => Promise<void>;
  onDeleteTimeLog: (logId: string) => Promise<void>;
  activeTimerProjectId?: string; // Optional trigger from Dashboard
  onClearActiveTimerProject?: () => void;
}

interface ActiveTimer {
  projectId: string;
  subordinateId: string;
  description: string;
  startTime: number; // Date.now() when started
  elapsedSeconds: number; // Seconds already accumulated
  isRunning: boolean;
}

export function TimeTracker({
  projects,
  subordinates,
  timeLogs,
  onAddTimeLog,
  onDeleteTimeLog,
  activeTimerProjectId,
  onClearActiveTimerProject
}: TimeTrackerProps) {
  // Active timer state (loaded from localStorage if exists)
  const [timer, setTimer] = useState<ActiveTimer | null>(() => {
    const saved = localStorage.getItem('active_project_timer');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // If it was running, adjust elapsedSeconds for the offline time
        if (parsed.isRunning && parsed.startTime) {
          const offlineDuration = Math.floor((Date.now() - parsed.startTime) / 1000);
          return {
            ...parsed,
            elapsedSeconds: parsed.elapsedSeconds + offlineDuration,
            startTime: Date.now() // Reset start time to now
          };
        }
        return parsed;
      } catch {
        return null;
      }
    }
    return null;
  });

  const [currentSeconds, setCurrentSeconds] = useState(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Form states for stopwatch configuration
  const [selectedProj, setSelectedProj] = useState('');
  const [selectedSub, setSelectedSub] = useState('');
  const [taskDesc, setTaskDesc] = useState('');

  // Form states for manual entry
  const [manualProj, setManualProj] = useState('');
  const [manualSub, setManualSub] = useState('');
  const [manualDate, setManualDate] = useState(new Date().toISOString().split('T')[0]);
  const [manualHours, setManualHours] = useState('');
  const [manualDesc, setManualDesc] = useState('');
  const [manualSuccess, setManualSuccess] = useState(false);

  // Filters for the table
  const [filterProj, setFilterProj] = useState<string>('todos');
  const [filterSub, setFilterSub] = useState<string>('todos');

  // Sync quick action from Dashboard
  useEffect(() => {
    if (activeTimerProjectId) {
      const proj = projects.find(p => p.id === activeTimerProjectId);
      if (proj) {
        setSelectedProj(activeTimerProjectId);
        // Autoselect first subordinate in project or first subordinate overall
        if (proj.subordinates.length > 0) {
          setSelectedSub(proj.subordinates[0]);
        } else if (subordinates.length > 0) {
          setSelectedSub(subordinates[0].id);
        }
        // Switch view scroll if needed
        onClearActiveTimerProject?.();
      }
    }
  }, [activeTimerProjectId, projects, subordinates, onClearActiveTimerProject]);

  // Set stopwatch defaults when projects or subordinates load
  useEffect(() => {
    if (!selectedProj && projects.length > 0) {
      setSelectedProj(projects[0].id);
    }
    if (!selectedSub && subordinates.length > 0) {
      setSelectedSub(subordinates[0].id);
    }
    if (!manualProj && projects.length > 0) {
      setManualProj(projects[0].id);
    }
    if (!manualSub && subordinates.length > 0) {
      setManualSub(subordinates[0].id);
    }
  }, [projects, subordinates]);

  // Update seconds counter for UI when timer is active
  useEffect(() => {
    if (timer && timer.isRunning) {
      intervalRef.current = setInterval(() => {
        const totalElapsed = timer.elapsedSeconds + Math.floor((Date.now() - timer.startTime) / 1000);
        setCurrentSeconds(totalElapsed);
      }, 1000);
    } else if (timer) {
      setCurrentSeconds(timer.elapsedSeconds);
    } else {
      setCurrentSeconds(0);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [timer]);

  // Sync active timer to localStorage
  const saveTimerState = (newTimer: ActiveTimer | null) => {
    setTimer(newTimer);
    if (newTimer) {
      localStorage.setItem('active_project_timer', JSON.stringify(newTimer));
    } else {
      localStorage.removeItem('active_project_timer');
    }
  };

  // Stopwatch controls
  const handleStartTimer = () => {
    if (!selectedProj || !selectedSub) {
      alert('Selecione um projeto e um colaborador para iniciar o cronômetro.');
      return;
    }
    const newTimer: ActiveTimer = {
      projectId: selectedProj,
      subordinateId: selectedSub,
      description: taskDesc.trim(),
      startTime: Date.now(),
      elapsedSeconds: 0,
      isRunning: true
    };
    saveTimerState(newTimer);
  };

  const handlePauseTimer = () => {
    if (!timer) return;
    const accumulated = timer.elapsedSeconds + Math.floor((Date.now() - timer.startTime) / 1000);
    const pausedTimer: ActiveTimer = {
      ...timer,
      elapsedSeconds: accumulated,
      startTime: 0,
      isRunning: false
    };
    saveTimerState(pausedTimer);
  };

  const handleResumeTimer = () => {
    if (!timer) return;
    const resumedTimer: ActiveTimer = {
      ...timer,
      startTime: Date.now(),
      isRunning: true
    };
    saveTimerState(resumedTimer);
  };

  const handleResetTimer = () => {
    if (confirm('Tem certeza que deseja zerar o cronômetro? O progresso atual será perdido.')) {
      saveTimerState(null);
    }
  };

  const handleStopTimer = async () => {
    if (!timer) return;
    const finalSeconds = timer.isRunning
      ? timer.elapsedSeconds + Math.floor((Date.now() - timer.startTime) / 1000)
      : timer.elapsedSeconds;

    const hours = finalSeconds / 3600;

    // Reject timers shorter than 10 seconds to prevent accidental tiny logs
    if (finalSeconds < 10) {
      if (!confirm('Este registro tem menos de 10 segundos. Deseja salvá-lo mesmo assim?')) {
        saveTimerState(null);
        return;
      }
    }

    const proj = projects.find(p => p.id === timer.projectId);
    const sub = subordinates.find(s => s.id === timer.subordinateId);

    const log: TimeLog = {
      id: `log-${Date.now()}`,
      projectId: timer.projectId,
      projectName: proj ? proj.name : 'Projeto Removido',
      subordinateId: timer.subordinateId,
      subordinateName: sub ? sub.name : 'Colaborador Removido',
      date: new Date().toISOString().split('T')[0],
      hours: Number(hours.toFixed(4)), // Maintain high decimal precision
      description: timer.description || 'Lançamento via cronômetro automático'
    };

    await onAddTimeLog(log);
    saveTimerState(null);
    setTaskDesc('');
  };

  // Manual Lançamento Submit
  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualProj || !manualSub || !manualHours || Number(manualHours) <= 0) {
      alert('Preencha os campos obrigatórios corretamente.');
      return;
    }

    const proj = projects.find(p => p.id === manualProj);
    const sub = subordinates.find(s => s.id === manualSub);

    const log: TimeLog = {
      id: `log-${Date.now()}`,
      projectId: manualProj,
      projectName: proj ? proj.name : 'Projeto Removido',
      subordinateId: manualSub,
      subordinateName: sub ? sub.name : 'Colaborador Removido',
      date: manualDate,
      hours: Number(parseFloat(manualHours).toFixed(2)),
      description: manualDesc.trim() || 'Lançamento manual de horas'
    };

    await onAddTimeLog(log);
    setManualHours('');
    setManualDesc('');
    setManualSuccess(true);
    setTimeout(() => setManualSuccess(false), 3000);
  };

  const handleDeleteLog = async (id: string) => {
    if (confirm('Deseja excluir permanentemente este registro de horas?')) {
      await onDeleteTimeLog(id);
    }
  };

  // Time conversion helpers
  const formatTime = (totalSecs: number) => {
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return {
      hoursStr: String(hrs).padStart(2, '0'),
      minsStr: String(mins).padStart(2, '0'),
      secsStr: String(secs).padStart(2, '0')
    };
  };

  const timeFormatted = formatTime(currentSeconds);

  // Filters application
  const filteredLogs = timeLogs.filter(log => {
    const projMatch = filterProj === 'todos' || log.projectId === filterProj;
    const subMatch = filterSub === 'todos' || log.subordinateId === filterSub;
    return projMatch && subMatch;
  });

  return (
    <div className="space-y-8">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-display font-bold text-gray-900 tracking-tight flex items-center gap-2">
          <Clock className="w-6 h-6 text-indigo-600" />
          Controle de Horas (Time Tracker)
        </h1>
        <p className="text-sm text-gray-500">Rastreie o tempo gasto em cada projeto em tempo real ou lance horas manualmente para fins de custo e faturamento.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Stopwatch Real-Time Timer (7 columns) */}
        <div className="lg:col-span-7 bg-white border border-gray-100 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-indigo-600 animate-ping" />
              Cronômetro de Atividade
            </h2>

            {/* Config before starting */}
            {!timer ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-700 block">Projeto Destino</label>
                    <select
                      value={selectedProj}
                      onChange={e => setSelectedProj(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-sm focus:outline-none transition-colors"
                    >
                      {projects.filter(p => p.status === 'em_andamento').map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                      {projects.filter(p => p.status === 'em_andamento').length === 0 && (
                        <option value="">Nenhum projeto ativo disponível</option>
                      )}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-700 block">Quem vai trabalhar? (Subordinado)</label>
                    <select
                      value={selectedSub}
                      onChange={e => setSelectedSub(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-sm focus:outline-none transition-colors"
                    >
                      {subordinates.map(sub => (
                        <option key={sub.id} value={sub.id}>{sub.name} ({sub.role})</option>
                      ))}
                      {subordinates.length === 0 && (
                        <option value="">Cadastre subordinados primeiro</option>
                      )}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-700 block">O que está desenvolvendo? (Atividade)</label>
                  <input
                    type="text"
                    value={taskDesc}
                    onChange={e => setTaskDesc(e.target.value)}
                    placeholder="Ex: Refatoração do fluxo de checkout do Pix..."
                    className="w-full px-3 py-2.5 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-sm focus:outline-none transition-colors"
                  />
                </div>
              </div>
            ) : (
              // Active tracking details
              <div className="p-4 bg-gray-50 border border-gray-100 rounded-xl mb-4 space-y-1">
                <div className="flex justify-between items-center text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                  <span>Projeto / Colaborador Ativo</span>
                  <span className={`flex items-center gap-1 ${timer.isRunning ? 'text-indigo-600' : 'text-gray-400'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full bg-current ${timer.isRunning ? 'animate-ping' : ''}`} />
                    {timer.isRunning ? 'Gravando Tempo' : 'Pausado'}
                  </span>
                </div>
                <div className="text-xs font-bold text-gray-900 truncate">
                  {projects.find(p => p.id === timer.projectId)?.name || 'Projeto Desconhecido'}
                </div>
                <div className="text-[11px] text-gray-500">
                  Colaborador: {subordinates.find(s => s.id === timer.subordinateId)?.name || 'Ninguém'}
                </div>
                {timer.description && (
                  <div className="text-[11px] text-gray-400 truncate italic">
                    "{timer.description}"
                  </div>
                )}
              </div>
            )}

            {/* Giant Clock Face */}
            <div className="flex justify-center items-center py-6">
              <div className="text-center">
                <div className="flex justify-center items-center gap-1 font-mono text-5xl md:text-6xl font-extrabold text-gray-950 tracking-tight leading-none tabular-nums select-none bg-gray-50 border border-gray-100 px-6 py-4 rounded-3xl shadow-2xs">
                  <span>{timeFormatted.hoursStr}</span>
                  <span className="text-indigo-500 animate-pulse">:</span>
                  <span>{timeFormatted.minsStr}</span>
                  <span className="text-indigo-500 animate-pulse">:</span>
                  <span className="text-indigo-600">{timeFormatted.secsStr}</span>
                </div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mt-2.5 font-mono">
                  Horas : Minutos : Segundos
                </p>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-center gap-3 mt-4 pt-5 border-t border-gray-100">
            {!timer ? (
              <button
                onClick={handleStartTimer}
                disabled={projects.filter(p => p.status === 'em_andamento').length === 0 || subordinates.length === 0}
                className="inline-flex items-center justify-center gap-2 w-full max-w-sm px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-200 disabled:text-gray-400 text-white rounded-xl text-sm font-semibold transition-colors cursor-pointer shadow-xs disabled:cursor-not-allowed"
              >
                <Play className="w-4 h-4 fill-current" />
                Iniciar Rastreamento de Tempo
              </button>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-md">
                {timer.isRunning ? (
                  <button
                    onClick={handlePauseTimer}
                    className="p-3 bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-150 rounded-xl transition-all cursor-pointer"
                    title="Pausar"
                  >
                    <Pause className="w-5 h-5 fill-current" />
                  </button>
                ) : (
                  <button
                    onClick={handleResumeTimer}
                    className="p-3 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-150 rounded-xl transition-all cursor-pointer"
                    title="Retomar"
                  >
                    <Play className="w-5 h-5 fill-current" />
                  </button>
                )}

                <button
                  onClick={handleStopTimer}
                  className="px-5 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold flex items-center gap-2 shadow-xs cursor-pointer"
                  title="Parar e Salvar Registro"
                >
                  <Square className="w-4 h-4 fill-current" />
                  Finalizar e Lançar
                </button>

                <button
                  onClick={handleResetTimer}
                  className="p-3 hover:bg-gray-100 text-gray-400 hover:text-gray-600 rounded-xl transition-all cursor-pointer"
                  title="Resetar / Cancelar"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Manual Hours Entry Form (5 columns) */}
        <div className="lg:col-span-5 bg-white border border-gray-100 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
              <Plus className="w-4 h-4" />
              Lançamento Manual
            </h2>

            <form onSubmit={handleManualSubmit} className="space-y-3">
              {/* Project select */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-gray-700 block">Projeto *</label>
                <select
                  value={manualProj}
                  onChange={e => setManualProj(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-xs focus:outline-none transition-colors"
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              {/* Subordinate select */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-gray-700 block">Colaborador *</label>
                <select
                  value={manualSub}
                  onChange={e => setManualSub(e.target.value)}
                  className="w-full px-3 py-1.5 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-xs focus:outline-none transition-colors"
                >
                  {subordinates.map(sub => (
                    <option key={sub.id} value={sub.id}>{sub.name}</option>
                  ))}
                </select>
              </div>

              {/* Date & Hours input */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-gray-700 block">Data *</label>
                  <input
                    type="date"
                    required
                    value={manualDate}
                    onChange={e => setManualDate(e.target.value)}
                    className="w-full px-3 py-1.5 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-xs font-mono focus:outline-none transition-colors"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-gray-700 block">Horas Realizadas *</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    max="24"
                    required
                    value={manualHours}
                    onChange={e => setManualHours(e.target.value)}
                    placeholder="Ex: 3.5"
                    className="w-full px-3 py-1.5 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-xs font-mono focus:outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-gray-700 block">Descrição da Atividade</label>
                <input
                  type="text"
                  value={manualDesc}
                  onChange={e => setManualDesc(e.target.value)}
                  placeholder="Ex: Reunião geral, homologação final, etc."
                  className="w-full px-3 py-1.5 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-xs focus:outline-none transition-colors"
                />
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={projects.length === 0 || subordinates.length === 0}
                className="w-full mt-2 py-2.5 bg-gray-900 hover:bg-black disabled:bg-gray-100 disabled:text-gray-400 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-1 shadow-2xs"
              >
                Salvar Horas Manuais
              </button>
            </form>
          </div>

          <AnimatePresence>
            {manualSuccess && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-3 p-2 bg-emerald-50 text-emerald-800 text-xs rounded-xl flex items-center gap-1.5 justify-center border border-emerald-100"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                Lançamento salvo e sincronizado com sucesso!
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Historical Time Logs List Table */}
      <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h2 className="text-lg font-display font-semibold text-gray-950 flex items-center gap-2">
            <Clock className="w-4.5 h-4.5 text-indigo-600" />
            Histórico e Custos de Lançamento
          </h2>

          {/* Table Filters */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs text-gray-400">
              <ListFilter className="w-3.5 h-3.5" />
              Filtrar por:
            </div>
            
            <select
              value={filterProj}
              onChange={e => setFilterProj(e.target.value)}
              className="px-2.5 py-1.5 border border-gray-200 text-xs font-semibold text-gray-600 hover:border-gray-300 rounded-lg focus:outline-none bg-white transition-all"
            >
              <option value="todos">Todos Projetos</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>

            <select
              value={filterSub}
              onChange={e => setFilterSub(e.target.value)}
              className="px-2.5 py-1.5 border border-gray-200 text-xs font-semibold text-gray-600 hover:border-gray-300 rounded-lg focus:outline-none bg-white transition-all"
            >
              <option value="todos">Todos Colaboradores</option>
              {subordinates.map(sub => (
                <option key={sub.id} value={sub.id}>{sub.name}</option>
              ))}
            </select>
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 border border-dashed border-gray-150 rounded-xl bg-gray-50/10">
            <FileText className="w-8 h-8 text-gray-300 mb-1.5" />
            <p className="text-xs text-gray-400">Nenhum registro de horas corresponde aos filtros.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-500">
              <thead className="text-[10px] text-gray-400 uppercase bg-gray-50/50 border-y border-gray-100 font-mono tracking-wider">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Colaborador / Equipe</th>
                  <th className="py-2.5 px-4 font-semibold">Projeto</th>
                  <th className="py-2.5 px-4 font-semibold">Data</th>
                  <th className="py-2.5 px-4 font-semibold">Descrição</th>
                  <th className="py-2.5 px-4 text-right font-semibold">Custo Alocado</th>
                  <th className="py-2.5 px-4 text-right font-semibold">Horas</th>
                  <th className="py-2.5 px-4 text-center font-semibold">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-[11px]">
                {filteredLogs.map((log) => {
                  const proj = projects.find(p => p.id === log.projectId);
                  const sub = subordinates.find(s => s.id === log.subordinateId);
                  const rate = sub ? sub.hourlyRate : 0;
                  const estimatedCost = rate * log.hours;

                  return (
                    <tr key={log.id} className="hover:bg-gray-50/30 transition-colors">
                      <td className="py-2.5 px-4">
                        <div className="font-semibold text-gray-800">{sub ? sub.name : log.subordinateName}</div>
                        <div className="text-[9px] text-gray-400">{sub ? `${sub.role} • ${sub.department}` : ''}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: proj?.color || '#cbd5e1' }} />
                          {proj ? proj.name : log.projectName}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[10px]">
                        {new Date(log.date + 'T00:00:00').toLocaleDateString('pt-BR')}
                      </td>
                      <td className="py-2.5 px-4 text-gray-600 max-w-xs truncate leading-relaxed">
                        {log.description}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-medium text-gray-500">
                        R$ {estimatedCost.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono font-bold text-gray-900">
                        {log.hours.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} h
                      </td>
                      <td className="py-2.5 px-4 text-center">
                        <button
                          onClick={() => handleDeleteLog(log.id)}
                          className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          title="Excluir Registro"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
