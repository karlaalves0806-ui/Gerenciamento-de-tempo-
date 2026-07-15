/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { DatabaseState, Project, Subordinate, TimeLog, Appointment } from '../types.js';
import { Briefcase, Clock, Users, Calendar, AlertCircle, Play, FileSpreadsheet, CheckCircle2, TrendingUp } from 'lucide-react';
import { motion } from 'motion/react';

interface DashboardProps {
  state: DatabaseState;
  onNavigate: (tab: string) => void;
  onQuickStartTimer: (projectId: string) => void;
}

export function Dashboard({ state, onNavigate, onQuickStartTimer }: DashboardProps) {
  const { projects, subordinates, timeLogs, appointments } = state;

  // Stat Calculations
  const activeProjects = projects.filter(p => p.status === 'em_andamento').length;
  const totalProjectsCount = projects.length;
  
  const totalHours = timeLogs.reduce((sum, log) => sum + log.hours, 0);
  
  // Calculate total labor costs based on hourlyRate of subordinate
  const totalLaborCost = timeLogs.reduce((sum, log) => {
    const sub = subordinates.find(s => s.id === log.subordinateId);
    const rate = sub ? sub.hourlyRate : 0;
    return sum + (log.hours * rate);
  }, 0);

  // Next 3 upcoming appointments
  const nowStr = new Date().toISOString().split('T')[0];
  const upcomingAppointments = [...appointments]
    .filter(app => app.date >= nowStr)
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))
    .slice(0, 3);

  // Time tracked per project (top 4 projects)
  const projectTimeMap: { [id: string]: { name: string; hours: number; color: string; limit: number } } = {};
  projects.forEach(p => {
    projectTimeMap[p.id] = { name: p.name, hours: 0, color: p.color, limit: p.estimatedHours };
  });
  timeLogs.forEach(log => {
    if (projectTimeMap[log.projectId]) {
      projectTimeMap[log.projectId].hours += log.hours;
    }
  });
  const projectTimeList = Object.values(projectTimeMap)
    .sort((a, b) => b.hours - a.hours)
    .slice(0, 4);

  // Status distribution
  const statusCounts = {
    planejado: projects.filter(p => p.status === 'planejado').length,
    em_andamento: projects.filter(p => p.status === 'em_andamento').length,
    suspenso: projects.filter(p => p.status === 'suspenso').length,
    concluido: projects.filter(p => p.status === 'concluido').length,
  };

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-white border border-gray-100 p-6 rounded-2xl shadow-xs">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-gray-900 tracking-tight">
            Olá, Karla! 👋
          </h1>
          <p className="text-gray-500 mt-1 font-sans text-sm md:text-base">
            Aqui está o panorama geral dos seus projetos, contagem de horas e compromissos da equipe.
          </p>
        </div>
        <div className="mt-4 md:mt-0 flex gap-3">
          <button
            onClick={() => onNavigate('export')}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-100 rounded-xl text-sm font-medium transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Exportar Excel / Power BI
          </button>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          {
            title: 'Projetos Ativos',
            value: `${activeProjects} / ${totalProjectsCount}`,
            desc: `${statusCounts.concluido} concluídos, ${statusCounts.planejado} planejados`,
            icon: Briefcase,
            color: 'text-blue-600 bg-blue-50 border-blue-100',
            tab: 'projects'
          },
          {
            title: 'Horas Apontadas',
            value: `${totalHours.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} h`,
            desc: `Investimento total estimado: R$ ${totalLaborCost.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
            icon: Clock,
            color: 'text-amber-600 bg-amber-50 border-amber-100',
            tab: 'tracker'
          },
          {
            title: 'Subordinados / Equipe',
            value: subordinates.length,
            desc: `${subordinates.filter(s => s.active).length} profissionais ativos alocados`,
            icon: Users,
            color: 'text-indigo-600 bg-indigo-50 border-indigo-100',
            tab: 'team'
          },
          {
            title: 'Compromissos',
            value: appointments.length,
            desc: `${upcomingAppointments.length} agendados para os próximos dias`,
            icon: Calendar,
            color: 'text-rose-600 bg-rose-50 border-rose-100',
            tab: 'schedule'
          }
        ].map((card, idx) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            onClick={() => onNavigate(card.tab)}
            className="bg-white border border-gray-100 hover:border-gray-300 p-5 rounded-2xl shadow-xs transition-all duration-250 cursor-pointer group flex flex-col justify-between"
          >
            <div className="flex items-start justify-between">
              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-gray-400 tracking-wider uppercase">{card.title}</span>
                <h3 className="text-3xl font-display font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">
                  {card.value}
                </h3>
              </div>
              <div className={`p-3 rounded-xl border ${card.color}`}>
                <card.icon className="w-5 h-5" />
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-4 border-t border-gray-50 pt-3 font-sans">
              {card.desc}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Main Content Dashboard Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Project Hours Progress (8 columns) */}
        <div className="lg:col-span-7 bg-white border border-gray-100 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-display font-semibold text-gray-950 flex items-center gap-2">
                <TrendingUp className="w-4.5 h-4.5 text-indigo-600" />
                Alocação de Horas por Projeto
              </h2>
              <button onClick={() => onNavigate('projects')} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer">
                Ver todos
              </button>
            </div>
            
            {projectTimeList.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 border border-dashed border-gray-100 rounded-xl">
                <Clock className="w-8 h-8 text-gray-300 mb-2" />
                <p className="text-sm text-gray-400">Nenhuma hora apontada ainda.</p>
              </div>
            ) : (
              <div className="space-y-5">
                {projectTimeList.map((item) => {
                  const percentage = item.limit > 0 ? Math.min((item.hours / item.limit) * 100, 100) : 0;
                  return (
                    <div key={item.name} className="space-y-2">
                      <div className="flex justify-between items-center text-sm">
                        <span className="font-medium text-gray-800 truncate max-w-[65%]">{item.name}</span>
                        <span className="text-xs font-mono text-gray-500">
                          {item.hours.toFixed(1)}h / <span className="text-gray-400">{item.limit}h estimadas</span>
                        </span>
                      </div>
                      <div className="w-full h-3 bg-gray-50 rounded-full overflow-hidden border border-gray-100/50">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${percentage}%`,
                            backgroundColor: item.color || '#4f46e5'
                          }}
                        />
                      </div>
                      <div className="flex justify-between items-center text-[10px] text-gray-400">
                        <span>Progresso do orçamento de horas</span>
                        <span className="font-medium" style={{ color: item.color }}>{percentage.toFixed(0)}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Actions Panel */}
          <div className="mt-8 pt-5 border-t border-gray-100">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Iniciar Cronômetro Rápido</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {projects.filter(p => p.status === 'em_andamento').slice(0, 2).map(p => (
                <div
                  key={`quick-${p.id}`}
                  className="flex items-center justify-between p-3 border border-gray-100 bg-gray-50/50 hover:bg-gray-50 hover:border-gray-200 rounded-xl text-sm transition-all group"
                >
                  <div className="truncate pr-2">
                    <p className="font-medium text-gray-800 truncate">{p.name}</p>
                    <p className="text-[11px] text-gray-400 truncate">Clique para iniciar o timer</p>
                  </div>
                  <button
                    onClick={() => onQuickStartTimer(p.id)}
                    className="p-2 bg-indigo-50 hover:bg-indigo-600 text-indigo-600 hover:text-white rounded-lg border border-indigo-100/30 transition-all cursor-pointer shadow-xs"
                  >
                    <Play className="w-3.5 h-3.5" fill="currentColor" />
                  </button>
                </div>
              ))}
              {projects.filter(p => p.status === 'em_andamento').length === 0 && (
                <p className="text-xs text-gray-400 italic">Nenhum projeto em andamento para iniciar timer rápido.</p>
              )}
            </div>
          </div>
        </div>

        {/* Upcoming Appointments (5 columns) */}
        <div className="lg:col-span-5 bg-white border border-gray-100 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-display font-semibold text-gray-950 flex items-center gap-2">
                <Calendar className="w-4.5 h-4.5 text-indigo-600" />
                Próximos Compromissos
              </h2>
              <button onClick={() => onNavigate('schedule')} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer">
                Ver agenda
              </button>
            </div>

            {upcomingAppointments.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 border border-dashed border-gray-100 rounded-xl">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mb-2" />
                <p className="text-sm text-gray-400 font-sans">Sem compromissos marcados para hoje.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {upcomingAppointments.map((app) => {
                  const proj = projects.find(p => p.id === app.projectId);
                  return (
                    <div
                      key={app.id}
                      className="p-4 border border-gray-100 hover:border-gray-200 bg-gray-50/20 hover:bg-white rounded-xl transition-all space-y-2 shadow-2xs"
                    >
                      <div className="flex justify-between items-start">
                        <span className="text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full"
                          style={{
                            backgroundColor: `${proj?.color || '#cbd5e1'}22`,
                            color: proj?.color || '#64748b'
                          }}
                        >
                          {proj ? proj.name : app.projectName}
                        </span>
                        <span className="text-xs font-mono text-indigo-600 font-semibold flex items-center gap-1">
                          {app.time}
                        </span>
                      </div>
                      <h4 className="font-semibold text-gray-900 text-sm tracking-tight">{app.title}</h4>
                      {app.description && (
                        <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
                          {app.description}
                        </p>
                      )}
                      <div className="flex justify-between items-center text-[10px] text-gray-400 pt-1.5 border-t border-gray-50/50">
                        <span>Data: {new Date(app.date + 'T00:00:00').toLocaleDateString('pt-BR')}</span>
                        <span>Duração: {app.durationMinutes} min</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-6 pt-4 border-t border-gray-100">
            <div className="p-3.5 bg-indigo-50/30 border border-indigo-100/30 rounded-xl flex items-start gap-3">
              <AlertCircle className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
              <div className="text-xs text-indigo-900">
                <span className="font-semibold">Dica de Produtividade:</span> Sincronize seus dados com o Power BI para analisar desvios de prazos e o custo real versus orçado de cada projeto.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Time Logs History */}
      <div className="bg-white border border-gray-100 p-6 rounded-2xl shadow-xs">
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-lg font-display font-semibold text-gray-950 flex items-center gap-2">
            <Clock className="w-4.5 h-4.5 text-indigo-600" />
            Últimos Lançamentos de Horas
          </h2>
          <button onClick={() => onNavigate('tracker')} className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer">
            Ver todos registros
          </button>
        </div>

        {timeLogs.length === 0 ? (
          <p className="text-sm text-gray-400 italic text-center py-6">Nenhum registro de hora lançado recentemente.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-500">
              <thead className="text-xs text-gray-400 uppercase bg-gray-50/50 border-y border-gray-100 font-mono tracking-wider">
                <tr>
                  <th className="py-3 px-4 font-semibold">Colaborador</th>
                  <th className="py-3 px-4 font-semibold">Projeto</th>
                  <th className="py-3 px-4 font-semibold">Data</th>
                  <th className="py-3 px-4 font-semibold">Descrição</th>
                  <th className="py-3 px-4 text-right font-semibold">Horas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {timeLogs.slice(0, 5).map((log) => {
                  const proj = projects.find(p => p.id === log.projectId);
                  const sub = subordinates.find(s => s.id === log.subordinateId);
                  return (
                    <tr key={log.id} className="hover:bg-gray-50/40 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-gray-800 text-xs">{sub ? sub.name : log.subordinateName}</div>
                        <div className="text-[10px] text-gray-400">{sub ? sub.role : ''}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: proj?.color || '#94a3b8' }} />
                          {proj ? proj.name : log.projectName}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs">
                        {new Date(log.date + 'T00:00:00').toLocaleDateString('pt-BR')}
                      </td>
                      <td className="py-3 px-4 max-w-xs truncate text-xs text-gray-600">
                        {log.description}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-gray-900 text-xs">
                        {log.hours.toLocaleString('pt-BR', { minimumFractionDigits: 1 })} h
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
