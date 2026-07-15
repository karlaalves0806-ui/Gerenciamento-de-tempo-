/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { DatabaseState, Project, Subordinate, TimeLog, Appointment } from './src/types.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const DB_FILE_PATH = path.join(__dirname, 'db_store.json');

// Helper to convert objects to CSV string
function convertToCSV(data: any[]): string {
  if (data.length === 0) return '';
  const headers = Object.keys(data[0]);
  const csvRows = [];
  
  // Header row
  csvRows.push(headers.join(';')); // Use semicolon for better compatibility with Portuguese Excel
  
  // Data rows
  for (const row of data) {
    const values = headers.map(header => {
      const val = row[header];
      if (val === null || val === undefined) {
        return '';
      }
      const stringVal = typeof val === 'object' ? JSON.stringify(val) : String(val);
      // Clean up string: escape double quotes, wrap in quotes if has separator
      const escaped = stringVal.replace(/"/g, '""');
      if (escaped.includes(';') || escaped.includes('\n') || escaped.includes('"') || escaped.includes(',')) {
        return `"${escaped}"`;
      }
      return escaped;
    });
    csvRows.push(values.join(';'));
  }
  
  return '\uFEFF' + csvRows.join('\n'); // Prepend UTF-8 BOM for Excel Portuguese compatibility
}

// Rich Initial Seed Data
const defaultSeedData: DatabaseState = {
  projects: [
    {
      id: 'p-1',
      name: 'Plataforma E-commerce Alvorada',
      description: 'Desenvolvimento do novo portal de vendas online responsivo com carrinho integrado e pagamentos via Pix.',
      status: 'em_andamento',
      startDate: '2026-06-01',
      deadline: '2026-08-15',
      estimatedHours: 180,
      subordinates: ['sub-1', 'sub-2'],
      color: '#3b82f6' // Blue
    },
    {
      id: 'p-2',
      name: 'Migração de Banco de Dados SQL',
      description: 'Migração e reestruturação do banco legado para uma infraestrutura na nuvem altamente disponível.',
      status: 'planejado',
      startDate: '2026-08-01',
      deadline: '2026-09-30',
      estimatedHours: 120,
      subordinates: ['sub-2', 'sub-3'],
      color: '#10b981' // Green
    },
    {
      id: 'p-3',
      name: 'Otimização de SEO e Analytics',
      description: 'Auditoria completa de SEO, otimização técnica de indexação e estruturação de painéis de telemetria.',
      status: 'concluido',
      startDate: '2026-05-10',
      deadline: '2026-06-25',
      estimatedHours: 60,
      subordinates: ['sub-1', 'sub-4'],
      color: '#f59e0b' // Amber
    },
    {
      id: 'p-4',
      name: 'Aplicativo Mobile de Logística',
      description: 'Projeto futuro de desenvolvimento de aplicativo para motoristas controlarem entregas em tempo real.',
      status: 'planejado',
      startDate: '2026-10-01',
      deadline: '2026-12-15',
      estimatedHours: 240,
      subordinates: ['sub-3', 'sub-4'],
      color: '#8b5cf6' // Purple
    }
  ],
  subordinates: [
    {
      id: 'sub-1',
      name: 'Ana Costa',
      role: 'Desenvolvedora Frontend',
      email: 'ana.costa@empresa.com',
      hourlyRate: 85,
      department: 'Tecnologia',
      active: true
    },
    {
      id: 'sub-2',
      name: 'Bruno Souza',
      role: 'Desenvolvedor Backend',
      email: 'bruno.souza@empresa.com',
      hourlyRate: 90,
      department: 'Tecnologia',
      active: true
    },
    {
      id: 'sub-3',
      name: 'Carlos Silva',
      role: 'Arquiteto de Cloud/DevOps',
      email: 'carlos.silva@empresa.com',
      hourlyRate: 120,
      department: 'Infraestrutura',
      active: true
    },
    {
      id: 'sub-4',
      name: 'Diana Lima',
      role: 'Analista de Marketing & SEO',
      email: 'diana.lima@empresa.com',
      hourlyRate: 75,
      department: 'Marketing',
      active: true
    }
  ],
  timeLogs: [
    {
      id: 'log-1',
      projectId: 'p-1',
      projectName: 'Plataforma E-commerce Alvorada',
      subordinateId: 'sub-1',
      subordinateName: 'Ana Costa',
      date: '2026-07-10',
      hours: 6.5,
      description: 'Implementação do layout das telas de login e listagem de produtos.'
    },
    {
      id: 'log-2',
      projectId: 'p-1',
      projectName: 'Plataforma E-commerce Alvorada',
      subordinateId: 'sub-2',
      subordinateName: 'Bruno Souza',
      date: '2026-07-11',
      hours: 8,
      description: 'Configuração da API de pagamentos Pix e testes de integração.'
    },
    {
      id: 'log-3',
      projectId: 'p-3',
      projectName: 'Otimização de SEO e Analytics',
      subordinateId: 'sub-4',
      subordinateName: 'Diana Lima',
      date: '2026-06-15',
      hours: 4.5,
      description: 'Geração e auditoria técnica de palavras-chave competitivas.'
    },
    {
      id: 'log-4',
      projectId: 'p-1',
      projectName: 'Plataforma E-commerce Alvorada',
      subordinateId: 'sub-1',
      subordinateName: 'Ana Costa',
      date: '2026-07-14',
      hours: 5,
      description: 'Refatoração dos componentes do carrinho de compras e design responsivo.'
    },
    {
      id: 'log-5',
      projectId: 'p-3',
      projectName: 'Otimização de SEO e Analytics',
      subordinateId: 'sub-1',
      subordinateName: 'Ana Costa',
      date: '2026-06-20',
      hours: 7.5,
      description: 'Correção de erros de acessibilidade e tags de metadados das landing pages.'
    }
  ],
  appointments: [
    {
      id: 'app-1',
      projectId: 'p-1',
      projectName: 'Plataforma E-commerce Alvorada',
      title: 'Reunião de Alinhamento - Sprint 3',
      description: 'Apresentação dos protótipos de pagamento Pix e validação de fluxo de checkout.',
      date: '2026-07-16',
      time: '14:00',
      durationMinutes: 60
    },
    {
      id: 'app-2',
      projectId: 'p-2',
      projectName: 'Migração de Banco de Dados SQL',
      title: 'Kick-off e Definição de Arquitetura',
      description: 'Reunião de kick-off do projeto com o arquiteto de Cloud para validar o modelo relacional.',
      date: '2026-08-03',
      time: '09:30',
      durationMinutes: 90
    },
    {
      id: 'app-3',
      projectId: 'p-1',
      projectName: 'Plataforma E-commerce Alvorada',
      title: 'Demonstração de Homologação',
      description: 'Apresentação dos resultados da plataforma responsiva para o patrocinador do projeto.',
      date: '2026-07-22',
      time: '16:00',
      durationMinutes: 60
    }
  ]
};

// Memory-based state with File Fallback
let appState: DatabaseState = { ...defaultSeedData };

// Load state from file if exists
try {
  if (fs.existsSync(DB_FILE_PATH)) {
    const rawData = fs.readFileSync(DB_FILE_PATH, 'utf-8');
    appState = JSON.parse(rawData);
    console.log('Database state successfully loaded from file.');
  } else {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(defaultSeedData, null, 2), 'utf-8');
    console.log('Initialized database with default seed data.');
  }
} catch (err) {
  console.error('Failed to load database state from file, fallback to seed data.', err);
}

// Save state helper
function saveStateToFile() {
  try {
    fs.writeFileSync(DB_FILE_PATH, JSON.stringify(appState, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving state to database store:', err);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // API Routes
  app.get('/api/data', (req, res) => {
    res.json(appState);
  });

  app.post('/api/data', (req, res) => {
    const newState = req.body as DatabaseState;
    if (newState && Array.isArray(newState.projects) && Array.isArray(newState.subordinates)) {
      appState = newState;
      saveStateToFile();
      res.json({ success: true, message: 'Dados salvos com sucesso no servidor!' });
    } else {
      res.status(400).json({ error: 'Formato de dados inválido' });
    }
  });

  // Power BI & Excel Direct Live Connections (CSV format)
  app.get('/api/powerbi/projects', (req, res) => {
    const formatted = appState.projects.map(p => ({
      ID: p.id,
      Nome: p.name,
      Descricao: p.description,
      Status: p.status,
      Data_Inicio: p.startDate,
      Prazo: p.deadline,
      Horas_Estimadas: p.estimatedHours,
      Qtd_Membros: p.subordinates.length
    }));
    
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=projetos.csv');
    res.send(convertToCSV(formatted));
  });

  app.get('/api/powerbi/time-logs', (req, res) => {
    const formatted = appState.timeLogs.map(log => {
      const proj = appState.projects.find(p => p.id === log.projectId);
      const sub = appState.subordinates.find(s => s.id === log.subordinateId);
      return {
        ID_Registro: log.id,
        ID_Projeto: log.projectId,
        Projeto: proj ? proj.name : log.projectName,
        ID_Colaborador: log.subordinateId,
        Colaborador: sub ? sub.name : log.subordinateName,
        Cargo: sub ? sub.role : '',
        Departamento: sub ? sub.department : '',
        Custo_Hora: sub ? sub.hourlyRate : 0,
        Custo_Total: sub ? (sub.hourlyRate * log.hours) : 0,
        Data: log.date,
        Horas_Trabalhadas: log.hours,
        Descricao: log.description
      };
    });
    
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=horas_trabalhadas.csv');
    res.send(convertToCSV(formatted));
  });

  app.get('/api/powerbi/appointments', (req, res) => {
    const formatted = appState.appointments.map(app => {
      const proj = appState.projects.find(p => p.id === app.projectId);
      return {
        ID: app.id,
        ID_Projeto: app.projectId,
        Projeto: proj ? proj.name : app.projectName,
        Titulo: app.title,
        Descricao: app.description,
        Data: app.date,
        Horario: app.time,
        Duracao_Minutos: app.durationMinutes
      };
    });
    
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=compromissos.csv');
    res.send(convertToCSV(formatted));
  });

  app.get('/api/powerbi/team', (req, res) => {
    const formatted = appState.subordinates.map(sub => {
      const assignedProjCount = appState.projects.filter(p => p.subordinates.includes(sub.id)).length;
      const totalHoursTracked = appState.timeLogs
        .filter(log => log.subordinateId === sub.id)
        .reduce((sum, log) => sum + log.hours, 0);
      const totalCostAccumulated = appState.timeLogs
        .filter(log => log.subordinateId === sub.id)
        .reduce((sum, log) => sum + (log.hours * sub.hourlyRate), 0);

      return {
        ID_Colaborador: sub.id,
        Nome: sub.name,
        Cargo: sub.role,
        Email: sub.email,
        Valor_Hora: sub.hourlyRate,
        Departamento: sub.department,
        Ativo: sub.active ? 'Sim' : 'Não',
        Projetos_Alocados: assignedProjCount,
        Total_Horas: totalHoursTracked,
        Custo_Total: totalCostAccumulated
      };
    });
    
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=equipe.csv');
    res.send(convertToCSV(formatted));
  });

  // Power BI endpoints also supporting JSON for developers who want it
  app.get('/api/powerbi/json', (req, res) => {
    res.json(appState);
  });

  // Vite development middleware vs. static build production middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Express] Server listening on http://localhost:${PORT}`);
  });
}

startServer();
