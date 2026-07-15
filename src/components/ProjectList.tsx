/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Project, Subordinate, ProjectStatus, TimeLog } from '../types.js';
import { Briefcase, Calendar, Clock, PlusCircle, Edit2, Trash2, Filter, X, ChevronRight, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ProjectListProps {
  projects: Project[];
  subordinates: Subordinate[];
  timeLogs: TimeLog[];
  onAddProject: (project: Project) => Promise<void>;
  onUpdateProject: (project: Project) => Promise<void>;
  onDeleteProject: (projectId: string) => Promise<void>;
}

const PROJECT_COLORS = [
  '#3b82f6', // Blue
  '#10b981', // Green
  '#f59e0b', // Amber
  '#8b5cf6', // Purple
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#ef4444', // Red
  '#64748b'  // Slate
];

export function ProjectList({
  projects,
  subordinates,
  timeLogs,
  onAddProject,
  onUpdateProject,
  onDeleteProject
}: ProjectListProps) {
  const [filter, setFilter] = useState<ProjectStatus | 'todos'>('todos');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('em_andamento');
  const [startDate, setStartDate] = useState('');
  const [deadline, setDeadline] = useState('');
  const [estimatedHours, setEstimatedHours] = useState<number>(100);
  const [selectedSubordinates, setSelectedSubordinates] = useState<string[]>([]);
  const [color, setColor] = useState(PROJECT_COLORS[0]);

  const resetForm = () => {
    setName('');
    setDescription('');
    setStatus('em_andamento');
    setStartDate(new Date().toISOString().split('T')[0]);
    setDeadline(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
    setEstimatedHours(100);
    setSelectedSubordinates([]);
    setColor(PROJECT_COLORS[0]);
    setEditingProject(null);
  };

  const handleOpenAddModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (project: Project) => {
    setEditingProject(project);
    setName(project.name);
    setDescription(project.description);
    setStatus(project.status);
    setStartDate(project.startDate);
    setDeadline(project.deadline);
    setEstimatedHours(project.estimatedHours);
    setSelectedSubordinates(project.subordinates);
    setColor(project.color);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const projectData: Project = {
      id: editingProject ? editingProject.id : `proj-${Date.now()}`,
      name: name.trim(),
      description: description.trim(),
      status,
      startDate,
      deadline,
      estimatedHours: Number(estimatedHours),
      subordinates: selectedSubordinates,
      color
    };

    if (editingProject) {
      await onUpdateProject(projectData);
    } else {
      await onAddProject(projectData);
    }
    setIsModalOpen(false);
    resetForm();
  };

  const handleDelete = async (id: string) => {
    if (confirm('Tem certeza que deseja excluir este projeto? Todos os registros de horas e compromissos vinculados a ele serão apagados permanentemente.')) {
      await onDeleteProject(id);
    }
  };

  const toggleSubordinateSelection = (subId: string) => {
    if (selectedSubordinates.includes(subId)) {
      setSelectedSubordinates(selectedSubordinates.filter(id => id !== subId));
    } else {
      setSelectedSubordinates([...selectedSubordinates, subId]);
    }
  };

  // Helper: calculate total logged hours for a project
  const getProjectLoggedHours = (projectId: string) => {
    return timeLogs
      .filter(log => log.projectId === projectId)
      .reduce((sum, log) => sum + log.hours, 0);
  };

  // Filtering
  const filteredProjects = projects.filter(p => filter === 'todos' || p.status === filter);

  return (
    <div className="space-y-6">
      {/* Title / Action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900 tracking-tight flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-indigo-600" />
            Meus Projetos
          </h1>
          <p className="text-sm text-gray-500">Crie, edite, defina equipes e acompanhe os orçamentos de prazos e horas.</p>
        </div>
        <button
          onClick={handleOpenAddModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium transition-colors cursor-pointer shadow-xs"
        >
          <PlusCircle className="w-4.5 h-4.5" />
          Novo Projeto
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-100 pb-2">
        {[
          { id: 'todos', label: 'Todos Projetos' },
          { id: 'em_andamento', label: 'Em Andamento' },
          { id: 'planejado', label: 'Planejados' },
          { id: 'concluido', label: 'Concluídos' },
          { id: 'suspenso', label: 'Suspensos' }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id as any)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition-colors cursor-pointer ${
              filter === tab.id
                ? 'bg-indigo-50 text-indigo-700 border-b-2 border-indigo-600'
                : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Grid of Projects */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredProjects.map((p) => {
          const loggedHours = getProjectLoggedHours(p.id);
          const percentHours = p.estimatedHours > 0 ? Math.min((loggedHours / p.estimatedHours) * 100, 100) : 0;
          
          return (
            <motion.div
              layout
              key={p.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="bg-white border border-gray-100 hover:border-gray-200 hover:shadow-xs p-5 rounded-2xl flex flex-col justify-between transition-all group"
            >
              <div className="space-y-4">
                {/* Header info */}
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <span className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/5" style={{ backgroundColor: p.color }} />
                    <h3 className="font-display font-semibold text-gray-900 text-base tracking-tight truncate max-w-xs md:max-w-xs">
                      {p.name}
                    </h3>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      onClick={() => handleOpenEditModal(p)}
                      className="p-1.5 hover:bg-gray-50 text-gray-400 hover:text-indigo-600 rounded-lg transition-colors cursor-pointer"
                      title="Editar"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDelete(p.id)}
                      className="p-1.5 hover:bg-gray-50 text-gray-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                      title="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Status Badge */}
                <div className="flex flex-wrap gap-1.5">
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    p.status === 'em_andamento' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                    p.status === 'planejado' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                    p.status === 'concluido' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' :
                    'bg-slate-50 text-slate-700 border border-slate-100'
                  }`}>
                    {p.status === 'em_andamento' ? 'Em Andamento' :
                     p.status === 'planejado' ? 'Planejado / Futuro' :
                     p.status === 'concluido' ? 'Concluído' : 'Suspenso'}
                  </span>
                </div>

                {/* Description */}
                <p className="text-xs text-gray-500 leading-relaxed min-h-12 line-clamp-3">
                  {p.description || <span className="italic">Sem descrição disponível.</span>}
                </p>

                {/* Date & Subordinates */}
                <div className="grid grid-cols-2 gap-3 pt-3 border-t border-gray-50 text-xs text-gray-500">
                  <div className="space-y-1">
                    <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">Prazos</span>
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span className="font-mono text-[11px] truncate">
                        {new Date(p.startDate + 'T00:00:00').toLocaleDateString('pt-BR')} - {new Date(p.deadline + 'T00:00:00').toLocaleDateString('pt-BR')}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">Equipe Alocada</span>
                    <div className="flex items-center gap-1">
                      <div className="flex -space-x-1.5 overflow-hidden">
                        {p.subordinates.length === 0 ? (
                          <span className="text-gray-400 italic text-[11px]">Nenhum alocado</span>
                        ) : (
                          p.subordinates.slice(0, 3).map((subId, index) => {
                            const sub = subordinates.find(s => s.id === subId);
                            const initials = sub?.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() || 'EQ';
                            return (
                              <div
                                key={subId}
                                className="w-5.5 h-5.5 rounded-full bg-gray-100 border border-white text-[9px] font-bold text-gray-700 flex items-center justify-center cursor-default"
                                title={sub?.name}
                                style={{ zIndex: 10 - index }}
                              >
                                {initials}
                              </div>
                            );
                          })
                        )}
                        {p.subordinates.length > 3 && (
                          <div className="w-5.5 h-5.5 rounded-full bg-indigo-50 border border-white text-[8px] font-bold text-indigo-700 flex items-center justify-center cursor-default">
                            +{p.subordinates.length - 3}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Progress Hours Section */}
              <div className="mt-5 pt-3.5 border-t border-gray-50 space-y-1.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-gray-400">Total de Horas Trabalhadas:</span>
                  <span className="font-mono font-bold text-gray-900">
                    {loggedHours.toFixed(1)}h <span className="font-normal text-gray-400">/ {p.estimatedHours}h</span>
                  </span>
                </div>
                <div className="w-full h-2 bg-gray-50 rounded-full overflow-hidden border border-gray-100/50">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${percentHours}%`,
                      backgroundColor: p.color
                    }}
                  />
                </div>
              </div>
            </motion.div>
          );
        })}

        {filteredProjects.length === 0 && (
          <div className="col-span-full bg-white border border-dashed border-gray-200 p-12 rounded-2xl flex flex-col items-center justify-center text-center">
            <Briefcase className="w-10 h-10 text-gray-300 mb-3 animate-pulse" />
            <p className="font-semibold text-gray-700 text-sm">Nenhum projeto encontrado</p>
            <p className="text-xs text-gray-400 mt-1 max-w-xs">Tente mudar o filtro de status ou crie um novo projeto para começar.</p>
          </div>
        )}
      </div>

      {/* Add / Edit Project Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-xl rounded-2xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col border border-gray-100"
            >
              {/* Modal Header */}
              <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                <h3 className="font-display font-bold text-gray-900 text-lg">
                  {editingProject ? 'Editar Projeto' : 'Cadastrar Novo Projeto'}
                </h3>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 hover:bg-gray-150 text-gray-400 hover:text-gray-700 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Form */}
              <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto flex-1">
                {/* Name */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-700 block">Nome do Projeto *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Ex: Plataforma E-commerce Alvorada"
                    className="w-full px-3 py-2 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-sm focus:outline-none transition-colors"
                  />
                </div>

                {/* Description */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-700 block">Descrição do Projeto</label>
                  <textarea
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    placeholder="Descreva os objetivos, especificações técnicas e escopo..."
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-sm focus:outline-none transition-colors resize-none"
                  />
                </div>

                {/* Status & Estimated Hours */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-700 block">Status do Projeto</label>
                    <select
                      value={status}
                      onChange={e => setStatus(e.target.value as ProjectStatus)}
                      className="w-full px-3 py-2 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-sm focus:outline-none transition-colors"
                    >
                      <option value="planejado">Planejado (Futuro)</option>
                      <option value="em_andamento">Em Andamento</option>
                      <option value="concluido">Concluído</option>
                      <option value="suspenso">Suspenso</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-700 block">Orçamento de Horas (Estimativa)</label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={estimatedHours}
                      onChange={e => setEstimatedHours(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-sm font-mono focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                {/* Dates */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-700 block">Data de Início</label>
                    <input
                      type="date"
                      required
                      value={startDate}
                      onChange={e => setStartDate(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-sm font-mono focus:outline-none transition-colors"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-700 block">Data de Prazo Final (Deadline)</label>
                    <input
                      type="date"
                      required
                      value={deadline}
                      onChange={e => setDeadline(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-sm font-mono focus:outline-none transition-colors"
                    />
                  </div>
                </div>

                {/* Color Selector */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-gray-700 block">Cor de Identificação</label>
                  <div className="flex flex-wrap gap-2.5">
                    {PROJECT_COLORS.map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setColor(c)}
                        className={`w-6.5 h-6.5 rounded-full border flex items-center justify-center transition-all cursor-pointer ${
                          color === c ? 'scale-110 ring-2 ring-indigo-600 ring-offset-2 border-black/10' : 'border-black/5 hover:scale-105'
                        }`}
                        style={{ backgroundColor: c }}
                      >
                        {color === c && <Check className="w-3.5 h-3.5 text-white stroke-[3px]" />}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Allocate Subordinates / Team Selection */}
                <div className="space-y-2 pt-2 border-t border-gray-100">
                  <label className="text-xs font-semibold text-gray-700 block">Equipe Alocada (Subordinados)</label>
                  {subordinates.length === 0 ? (
                    <p className="text-xs text-gray-400 italic">Cadastre subordinados/membros na aba de equipe primeiro para poder alocá-los.</p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1 border border-gray-100 p-2.5 rounded-xl bg-gray-50/50">
                      {subordinates.map(sub => {
                        const isSelected = selectedSubordinates.includes(sub.id);
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => toggleSubordinateSelection(sub.id)}
                            className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-900 font-semibold'
                                : 'bg-white border-gray-150 text-gray-600 hover:bg-gray-50'
                            }`}
                          >
                            <span className={`w-4 h-4 rounded-xs border flex items-center justify-center shrink-0 ${
                              isSelected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-300'
                            }`}>
                              {isSelected && <Check className="w-3 h-3 stroke-[3px]" />}
                            </span>
                            <div className="truncate">
                              <p className="truncate font-medium">{sub.name}</p>
                              <p className="text-[10px] text-gray-400 truncate">{sub.role}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Modal Footer */}
                <div className="pt-5 border-t border-gray-100 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 border border-gray-200 text-gray-500 hover:text-gray-800 hover:bg-gray-50 rounded-xl text-sm font-medium transition-colors cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold transition-colors cursor-pointer shadow-xs"
                  >
                    {editingProject ? 'Salvar Alterações' : 'Criar Projeto'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
