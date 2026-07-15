/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Subordinate, Project, TimeLog } from '../types.js';
import { Users, Plus, Mail, DollarSign, Briefcase, Trash2, Edit2, X, Check, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface TeamManagerProps {
  subordinates: Subordinate[];
  projects: Project[];
  timeLogs: TimeLog[];
  onAddSubordinate: (subordinate: Subordinate) => Promise<void>;
  onUpdateSubordinate: (subordinate: Subordinate) => Promise<void>;
  onDeleteSubordinate: (subordinateId: string) => Promise<void>;
}

export function TeamManager({
  subordinates,
  projects,
  timeLogs,
  onAddSubordinate,
  onUpdateSubordinate,
  onDeleteSubordinate
}: TeamManagerProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSub, setEditingSub] = useState<Subordinate | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [hourlyRate, setHourlyRate] = useState('');
  const [department, setDepartment] = useState('Tecnologia');
  const [active, setActive] = useState(true);

  const resetForm = () => {
    setName('');
    setRole('');
    setEmail('');
    setHourlyRate('');
    setDepartment('Tecnologia');
    setActive(true);
    setEditingSub(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEdit = (sub: Subordinate) => {
    setEditingSub(sub);
    setName(sub.name);
    setRole(sub.role);
    setEmail(sub.email);
    setHourlyRate(String(sub.hourlyRate));
    setDepartment(sub.department);
    setActive(sub.active);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !role.trim() || !email.trim()) return;

    const subData: Subordinate = {
      id: editingSub ? editingSub.id : `sub-${Date.now()}`,
      name: name.trim(),
      role: role.trim(),
      email: email.trim().toLowerCase(),
      hourlyRate: Number(hourlyRate) || 0,
      department,
      active
    };

    if (editingSub) {
      await onUpdateSubordinate(subData);
    } else {
      await onAddSubordinate(subData);
    }
    setIsModalOpen(false);
    resetForm();
  };

  const handleDelete = async (id: string) => {
    if (confirm('Aviso Crítico: Tem certeza que deseja remover este colaborador? Todos os seus lançamentos de horas e suas alocações em projetos ativos serão apagados permanentemente.')) {
      await onDeleteSubordinate(id);
    }
  };

  // Helper calculations for subordinates
  const getSubordinateStats = (subId: string) => {
    const assignedProjects = projects.filter(p => p.subordinates.includes(subId));
    const logs = timeLogs.filter(log => log.subordinateId === subId);
    const totalHours = logs.reduce((sum, log) => sum + log.hours, 0);
    const hourlyRate = subordinates.find(s => s.id === subId)?.hourlyRate || 0;
    const totalCostAccumulated = totalHours * hourlyRate;

    return {
      projectCount: assignedProjects.length,
      projectNameList: assignedProjects.map(p => p.name).join(', '),
      totalHours,
      totalCostAccumulated
    };
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900 tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-indigo-600" />
            Gestão de Equipe (Subordinados)
          </h1>
          <p className="text-sm text-gray-500">Cadastre colaboradores subordinados, defina valores de hora-homem (R$) e veja as alocações e custos acumulados.</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-medium transition-colors cursor-pointer shadow-xs"
        >
          <Plus className="w-4.5 h-4.5" />
          Cadastrar Colaborador
        </button>
      </div>

      {/* Grid of Subordinates */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {subordinates.map((sub) => {
          const stats = getSubordinateStats(sub.id);
          const initials = sub.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();

          return (
            <motion.div
              layout
              key={sub.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white border border-gray-100 hover:border-gray-200 hover:shadow-2xs p-5 rounded-2xl flex flex-col justify-between transition-all"
            >
              <div className="space-y-4">
                {/* Profile Header */}
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-xl font-bold flex items-center justify-center text-sm shadow-2xs">
                      {initials}
                    </div>
                    <div className="truncate max-w-[200px]">
                      <h3 className="font-display font-bold text-gray-900 text-sm tracking-tight truncate">
                        {sub.name}
                      </h3>
                      <p className="text-xs text-gray-400 font-mono font-medium">{sub.role}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border mr-1 ${
                      sub.active
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                        : 'bg-slate-50 text-slate-500 border-slate-100'
                    }`}>
                      {sub.active ? 'Ativo' : 'Inativo'}
                    </span>
                    <button
                      onClick={() => handleOpenEdit(sub)}
                      className="p-1.5 hover:bg-gray-50 text-gray-400 hover:text-indigo-600 rounded-lg transition-colors cursor-pointer"
                      title="Editar"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(sub.id)}
                      className="p-1.5 hover:bg-gray-50 text-gray-400 hover:text-red-500 rounded-lg transition-colors cursor-pointer"
                      title="Remover"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Subordinate Details */}
                <div className="grid grid-cols-2 gap-3 text-xs text-gray-500 bg-gray-50/50 p-3 rounded-xl border border-gray-100/50">
                  <div className="space-y-1 truncate pr-1">
                    <span className="text-[9px] font-bold uppercase text-gray-400 block tracking-wider">Contato</span>
                    <span className="flex items-center gap-1.5 text-gray-700 truncate" title={sub.email}>
                      <Mail className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      {sub.email}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[9px] font-bold uppercase text-gray-400 block tracking-wider">Valor Hora (Custo)</span>
                    <span className="flex items-center gap-1 text-gray-900 font-mono font-bold">
                      R$ {sub.hourlyRate.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="space-y-1 col-span-2 border-t border-gray-100/50 pt-2 mt-1">
                    <span className="text-[9px] font-bold uppercase text-gray-400 block tracking-wider">Departamento</span>
                    <span className="font-semibold text-gray-800 text-[11px]">{sub.department}</span>
                  </div>
                </div>
              </div>

              {/* Accumulating stats */}
              <div className="mt-5 pt-3.5 border-t border-gray-50 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="space-y-1">
                  <span className="text-[9px] text-gray-400 uppercase font-bold tracking-wider block">Projetos</span>
                  <span className="font-bold text-gray-800">{stats.projectCount} alocado(s)</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] text-gray-400 uppercase font-bold tracking-wider block">Horas Realizadas</span>
                  <span className="font-bold text-gray-900 font-mono">{stats.totalHours.toFixed(1)} h</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] text-gray-400 uppercase font-bold tracking-wider block">Custo Gerado</span>
                  <span className="font-bold text-indigo-600 font-mono">
                    R$ {stats.totalCostAccumulated.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}

        {subordinates.length === 0 && (
          <div className="col-span-full bg-white border border-dashed border-gray-200 p-12 rounded-2xl flex flex-col items-center justify-center text-center">
            <Users className="w-10 h-10 text-gray-300 mb-3" />
            <p className="font-semibold text-gray-700 text-sm">Nenhum colaborador cadastrado</p>
            <p className="text-xs text-gray-400 mt-1 max-w-xs">Adicione seus subordinados e aloque-os para gerenciar e precificar as horas dos projetos.</p>
          </div>
        )}
      </div>

      {/* Add / Edit Subordinate Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white w-full max-w-md rounded-2xl shadow-xl overflow-hidden border border-gray-100"
            >
              {/* Modal Header */}
              <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                <h3 className="font-display font-bold text-gray-900 text-lg">
                  {editingSub ? 'Editar Colaborador' : 'Adicionar Colaborador'}
                </h3>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 hover:bg-gray-150 text-gray-400 hover:text-gray-700 rounded-lg transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Form */}
              <form onSubmit={handleSubmit} className="p-5 space-y-4">
                {/* Name */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-700 block">Nome Completo *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Ex: Ana Costa"
                    className="w-full px-3 py-2 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-sm focus:outline-none transition-colors"
                  />
                </div>

                {/* Role */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-700 block">Cargo *</label>
                  <input
                    type="text"
                    required
                    value={role}
                    onChange={e => setRole(e.target.value)}
                    placeholder="Ex: Desenvolvedor Frontend Full"
                    className="w-full px-3 py-2 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-sm focus:outline-none transition-colors"
                  />
                </div>

                {/* Email */}
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-700 block">E-mail Corporativo *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="Ex: ana.costa@empresa.com"
                    className="w-full px-3 py-2 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-sm font-mono focus:outline-none transition-colors"
                  />
                </div>

                {/* Hourly Rate & Department */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-700 block">Valor da Hora (Custo/h) *</label>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-xs text-gray-400 font-bold">R$</span>
                      <input
                        type="number"
                        min="0"
                        required
                        value={hourlyRate}
                        onChange={e => setHourlyRate(e.target.value)}
                        placeholder="Ex: 85"
                        className="w-full pl-9 pr-3 py-2 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-sm font-mono focus:outline-none transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-gray-700 block">Departamento</label>
                    <select
                      value={department}
                      onChange={e => setDepartment(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 hover:border-gray-300 focus:border-indigo-500 rounded-xl text-sm focus:outline-none transition-colors"
                    >
                      <option value="Tecnologia">Tecnologia</option>
                      <option value="Infraestrutura">Infraestrutura</option>
                      <option value="Marketing">Marketing</option>
                      <option value="Vendas">Vendas / Comercial</option>
                      <option value="Financeiro">Financeiro</option>
                      <option value="RH">Recursos Humanos</option>
                    </select>
                  </div>
                </div>

                {/* Active Switch */}
                <div className="flex items-center gap-2.5 pt-1.5">
                  <button
                    type="button"
                    onClick={() => setActive(!active)}
                    className={`w-10 h-5.5 rounded-full p-0.5 transition-colors duration-200 cursor-pointer focus:outline-none ${
                      active ? 'bg-emerald-500' : 'bg-gray-350'
                    }`}
                  >
                    <div className={`w-4.5 h-4.5 rounded-full bg-white transition-transform duration-200 ${
                      active ? 'translate-x-4.5' : 'translate-x-0'
                    }`} />
                  </button>
                  <span className="text-xs font-semibold text-gray-700">Colaborador Ativo na Equipe</span>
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
                    {editingSub ? 'Salvar Alterações' : 'Criar Colaborador'}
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
