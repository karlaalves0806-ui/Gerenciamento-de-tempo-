/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Project, Appointment } from '../types.js';
import { Calendar as CalendarIcon, Clock, Plus, Trash2, ChevronLeft, ChevronRight, MapPin, AlignLeft, Info, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ScheduleViewProps {
  projects: Project[];
  appointments: Appointment[];
  onAddAppointment: (app: Appointment) => Promise<void>;
  onDeleteAppointment: (appId: string) => Promise<void>;
}

export function ScheduleView({
  projects,
  appointments,
  onAddAppointment,
  onDeleteAppointment
}: ScheduleViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [isAddOpen, setIsAddOpen] = useState(false);

  // Form states for new commitment
  const [title, setTitle] = useState('');
  const [projId, setProjId] = useState('');
  const [time, setTime] = useState('14:00');
  const [duration, setDuration] = useState('60');
  const [desc, setDesc] = useState('');

  // Auto-select first project for appointment form
  React.useEffect(() => {
    if (!projId && projects.length > 0) {
      setProjId(projects[0].id);
    }
  }, [projects]);

  // Calendar Helpers
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Sunday, 1 = Monday, etc.

  const monthsBr = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const getDayString = (dayNum: number): string => {
    const d = new Date(year, month, dayNum);
    return d.toISOString().split('T')[0];
  };

  // Get all items (appointments + deadlines) for a specific date
  const getDayEvents = (dateStr: string) => {
    const dayApps = appointments.filter(app => app.date === dateStr);
    const dayDeadlines = projects.filter(p => p.deadline === dateStr);
    const dayStarts = projects.filter(p => p.startDate === dateStr);
    return {
      appointments: dayApps,
      deadlines: dayDeadlines,
      starts: dayStarts,
      totalCount: dayApps.length + dayDeadlines.length + dayStarts.length
    };
  };

  const selectedDateEvents = getDayEvents(selectedDateStr);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !projId) return;

    const proj = projects.find(p => p.id === projId);

    const newApp: Appointment = {
      id: `app-${Date.now()}`,
      projectId: projId,
      projectName: proj ? proj.name : 'Projeto Geral',
      title: title.trim(),
      description: desc.trim(),
      date: selectedDateStr,
      time,
      durationMinutes: Number(duration)
    };

    await onAddAppointment(newApp);
    setTitle('');
    setDesc('');
    setIsAddOpen(false);
  };

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir este compromisso?')) {
      await onDeleteAppointment(id);
    }
  };

  // Chronological Pipeline of Future/Planned Projects
  const futureProjects = [...projects]
    .filter(p => p.status === 'planejado' || p.status === 'em_andamento')
    .sort((a, b) => a.startDate.localeCompare(b.startDate));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-display font-bold text-gray-900 tracking-tight flex items-center gap-2">
          <CalendarIcon className="w-6 h-6 text-indigo-600" />
          Agenda e Cronograma
        </h1>
        <p className="text-sm text-gray-500">Agende reuniões de alinhamento e organize prazos. Acompanhe abaixo o cronograma de projetos futuros.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Calendar Grid (7 columns) */}
        <div className="lg:col-span-7 bg-white border border-gray-100 rounded-2xl p-5 shadow-xs">
          {/* Month Navigation */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-display font-bold text-gray-900">
              {monthsBr[month]} de {year}
            </h2>
            <div className="flex gap-1">
              <button
                onClick={handlePrevMonth}
                className="p-1.5 hover:bg-gray-50 rounded-lg text-gray-600 border border-gray-100 cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-4.5 h-4.5" />
              </button>
              <button
                onClick={handleNextMonth}
                className="p-1.5 hover:bg-gray-50 rounded-lg text-gray-600 border border-gray-100 cursor-pointer transition-colors"
              >
                <ChevronRight className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7 gap-1 text-center font-mono text-xs font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50 pb-2 mb-2">
            <div>dom</div>
            <div>seg</div>
            <div>ter</div>
            <div>qua</div>
            <div>qui</div>
            <div>sex</div>
            <div>sáb</div>
          </div>

          <div className="grid grid-cols-7 gap-1">
            {/* Empty cells before month start */}
            {Array.from({ length: firstDayIndex }).map((_, i) => (
              <div key={`empty-${i}`} className="calendar-cell bg-gray-50/20 rounded-lg" />
            ))}

            {/* Days in month */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const dateStr = getDayString(dayNum);
              const events = getDayEvents(dateStr);
              const isSelected = dateStr === selectedDateStr;
              const isToday = new Date().toISOString().split('T')[0] === dateStr;

              return (
                <button
                  key={`day-${dayNum}`}
                  onClick={() => setSelectedDateStr(dateStr)}
                  className={`calendar-cell p-1.5 border hover:border-indigo-400 rounded-xl relative flex flex-col justify-between items-start transition-all cursor-pointer ${
                    isSelected ? 'bg-indigo-50 border-indigo-500 ring-2 ring-indigo-200' :
                    isToday ? 'bg-indigo-50/20 border-indigo-200 font-bold text-indigo-700' :
                    'bg-white border-gray-100'
                  }`}
                >
                  <span className={`text-[10px] md:text-xs font-semibold ${isSelected ? 'text-indigo-800' : 'text-gray-700'}`}>
                    {dayNum}
                  </span>

                  {/* Dot / line Indicators */}
                  <div className="w-full flex flex-wrap gap-0.5 mt-auto">
                    {events.starts.map(p => (
                      <span
                        key={`start-${p.id}`}
                        className="h-1 w-full rounded-xs block text-[7px]"
                        style={{ backgroundColor: p.color }}
                        title={`Início: ${p.name}`}
                      />
                    ))}
                    {events.deadlines.map(p => (
                      <span
                        key={`dl-${p.id}`}
                        className="h-1 w-full rounded-xs block border-t-2 border-dashed text-[7px]"
                        style={{ borderColor: p.color, backgroundColor: `${p.color}40` }}
                        title={`Prazo Final: ${p.name}`}
                      />
                    ))}
                    {events.appointments.map(app => {
                      const p = projects.find(proj => proj.id === app.projectId);
                      return (
                        <span
                          key={`app-${app.id}`}
                          className="h-1 w-1 rounded-full block"
                          style={{ backgroundColor: p?.color || '#3b82f6' }}
                          title={`Reunião: ${app.title}`}
                        />
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Agenda Side panel (5 columns) */}
        <div className="lg:col-span-5 bg-white border border-gray-100 rounded-2xl p-5 shadow-xs flex flex-col justify-between min-h-[400px]">
          <div>
            <div className="flex items-center justify-between border-b border-gray-100 pb-3.5 mb-4">
              <div>
                <h3 className="font-display font-bold text-gray-900 text-sm tracking-tight">
                  {new Date(selectedDateStr + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
                </h3>
                <p className="text-[10px] font-mono text-indigo-600 font-bold uppercase tracking-wider mt-0.5">Meus compromissos do dia</p>
              </div>
              
              <button
                onClick={() => setIsAddOpen(!isAddOpen)}
                disabled={projects.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-100 disabled:text-gray-400 text-white rounded-lg text-xs font-semibold cursor-pointer transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Agendar
              </button>
            </div>

            {isAddOpen && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="border border-gray-100 rounded-xl p-4 bg-gray-50/50 mb-4"
              >
                <form onSubmit={handleSubmit} className="space-y-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-semibold text-gray-700 block">Título do Compromisso *</label>
                    <input
                      type="text"
                      required
                      value={title}
                      onChange={e => setTitle(e.target.value)}
                      placeholder="Ex: Alinhamento de Protótipos Pix"
                      className="w-full px-2.5 py-1.5 border border-gray-200 focus:border-indigo-500 rounded-lg text-xs focus:outline-none bg-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-semibold text-gray-700 block">Projeto Destino *</label>
                      <select
                        value={projId}
                        onChange={e => setProjId(e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-gray-200 focus:border-indigo-500 rounded-lg text-xs focus:outline-none bg-white"
                      >
                        {projects.map(p => (
                          <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="font-semibold text-gray-700 block">Hora *</label>
                        <input
                          type="time"
                          required
                          value={time}
                          onChange={e => setTime(e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-gray-200 focus:border-indigo-500 rounded-lg text-[11px] font-mono focus:outline-none bg-white"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="font-semibold text-gray-700 block">Duração (m) *</label>
                        <input
                          type="number"
                          required
                          min="5"
                          value={duration}
                          onChange={e => setDuration(e.target.value)}
                          className="w-full px-2.5 py-1.5 border border-gray-200 focus:border-indigo-500 rounded-lg text-[11px] font-mono focus:outline-none bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-gray-700 block">Descrição / Notas</label>
                    <input
                      type="text"
                      value={desc}
                      onChange={e => setDesc(e.target.value)}
                      placeholder="Pauta da reunião, links importantes..."
                      className="w-full px-2.5 py-1.5 border border-gray-200 focus:border-indigo-500 rounded-lg text-xs focus:outline-none bg-white"
                    />
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsAddOpen(false)}
                      className="px-2.5 py-1.5 hover:bg-gray-150 rounded-lg text-[11px] font-medium transition-colors cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      Salvar
                    </button>
                  </div>
                </form>
              </motion.div>
            )}

            {/* List of events of selected date */}
            {selectedDateEvents.totalCount === 0 ? (
              <p className="text-xs text-gray-400 italic text-center py-10">Não há compromissos ou prazos para esta data.</p>
            ) : (
              <div className="space-y-3.5 max-h-[300px] overflow-y-auto pr-1">
                {/* Project startings */}
                {selectedDateEvents.starts.map(p => (
                  <div key={`start-list-${p.id}`} className="p-3 bg-emerald-50/50 border border-emerald-150 rounded-xl text-xs space-y-1">
                    <div className="flex justify-between items-center text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                      <span>Início de Projeto</span>
                      <span>🏁 Kick-off</span>
                    </div>
                    <p className="font-semibold text-gray-900">{p.name}</p>
                    <p className="text-gray-500 text-[11px] leading-relaxed line-clamp-2">{p.description}</p>
                  </div>
                ))}

                {/* Project deadlines */}
                {selectedDateEvents.deadlines.map(p => (
                  <div key={`dl-list-${p.id}`} className="p-3 bg-red-50/50 border border-red-150 rounded-xl text-xs space-y-1">
                    <div className="flex justify-between items-center text-[10px] font-bold text-red-800 uppercase tracking-wider">
                      <span>Prazo Final (Deadline)</span>
                      <span>⏰ Entrega</span>
                    </div>
                    <p className="font-semibold text-gray-900">{p.name}</p>
                    <p className="text-gray-500 text-[11px] leading-relaxed line-clamp-2">{p.description}</p>
                  </div>
                ))}

                {/* Custom Appointments */}
                {selectedDateEvents.appointments.map(app => {
                  const p = projects.find(proj => proj.id === app.projectId);
                  return (
                    <div
                      key={`app-list-${app.id}`}
                      className="p-3 border border-gray-100 bg-white hover:border-gray-200 rounded-xl text-xs space-y-1.5 shadow-2xs relative group"
                    >
                      <div className="flex justify-between items-start">
                        <span className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                          Reunião / Compromisso
                        </span>
                        <button
                          onClick={() => handleDelete(app.id)}
                          className="p-1 hover:bg-red-50 text-gray-300 hover:text-red-500 rounded-md opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          title="Excluir"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <h4 className="font-semibold text-gray-900 tracking-tight text-xs leading-none">{app.title}</h4>
                      {app.description && <p className="text-[11px] text-gray-500 leading-normal">{app.description}</p>}
                      
                      <div className="flex items-center gap-4 text-[10px] text-indigo-600 font-mono pt-1.5 border-t border-gray-50 font-semibold">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {app.time} ({app.durationMinutes} min)
                        </span>
                        <span className="truncate max-w-[200px]" style={{ color: p?.color }}>
                          • {p ? p.name : app.projectName}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick legend info */}
          <div className="mt-4 pt-4 border-t border-gray-100 flex justify-between items-center text-[10px] text-gray-400 font-medium">
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-blue-500" /> Reunião</span>
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-xs bg-emerald-500" /> Início Projeto</span>
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-xs border border-dashed border-red-500" /> Deadline</span>
          </div>
        </div>
      </div>

      {/* Gantt Chronological Timeline / Pipeline */}
      <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-xs space-y-5">
        <div>
          <h2 className="text-lg font-display font-semibold text-gray-950 flex items-center gap-2">
            <Info className="w-4.5 h-4.5 text-indigo-600" />
            Cronograma e Pipeline de Projetos (Gantt Simplificado)
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">Visualize a cronologia de início, término e encadeamento dos seus projetos em andamento e planejados.</p>
        </div>

        {futureProjects.length === 0 ? (
          <p className="text-xs text-gray-400 italic text-center py-6">Nenhum projeto futuro ou ativo cadastrado para exibir no cronograma.</p>
        ) : (
          <div className="space-y-5">
            {futureProjects.map((p) => {
              const start = new Date(p.startDate + 'T00:00:00');
              const end = new Date(p.deadline + 'T00:00:00');
              const durationDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
              
              return (
                <div key={`gantt-${p.id}`} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center border-b border-gray-50 pb-4 last:border-0 last:pb-0">
                  {/* Left Metadata (4 columns) */}
                  <div className="md:col-span-4 space-y-1 truncate pr-2">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: p.color }} />
                      <h4 className="font-semibold text-gray-800 text-xs truncate">{p.name}</h4>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-gray-400">
                      <span className={`font-semibold uppercase tracking-wider px-1.5 py-0.2 rounded-xs text-[8px] ${
                        p.status === 'em_andamento' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'
                      }`}>
                        {p.status === 'em_andamento' ? 'Em Andamento' : 'Planejado'}
                      </span>
                      <span>• {durationDays} dias de duração</span>
                    </div>
                  </div>

                  {/* Visual Bar representation (8 columns) */}
                  <div className="md:col-span-8 grid grid-cols-12 gap-1 bg-gray-50/50 p-2 border border-gray-100 rounded-xl relative">
                    <div className="col-span-3 text-[9px] text-gray-400 text-left font-mono leading-none">
                      <p className="font-bold">Início</p>
                      <p className="mt-1 text-gray-500 font-semibold">{start.toLocaleDateString('pt-BR')}</p>
                    </div>
                    
                    {/* Gantt fill bar */}
                    <div className="col-span-6 flex items-center justify-center">
                      <div
                        className="h-3 rounded-full w-full relative group transition-transform duration-300 hover:scale-x-[1.02] shadow-2xs"
                        style={{ backgroundColor: p.color }}
                      >
                        <span className="absolute hidden group-hover:block bottom-5 left-1/2 -translate-x-1/2 px-2 py-1 bg-gray-900 text-white text-[8px] rounded-md font-sans whitespace-nowrap z-10 pointer-events-none">
                          Orçamento: {p.estimatedHours} horas estimadas
                        </span>
                      </div>
                    </div>

                    <div className="col-span-3 text-[9px] text-gray-400 text-right font-mono leading-none">
                      <p className="font-bold">Prazo Final</p>
                      <p className="mt-1 text-gray-500 font-semibold">{end.toLocaleDateString('pt-BR')}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
