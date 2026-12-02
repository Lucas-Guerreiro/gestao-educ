import React from 'react';
import { Bimestre } from '@/types';

interface TopbarProps {
  currentSec: string;
  abrirSenhaModal: () => void;
  abrirBackupModal: () => void;
  realizarLogout: () => void;
  selectedAno: number;
  anosDisponiveis: number[];
  onAnoChange: (ano: number) => void;
  selectedBimestreId: string;
  bimestresAtivos: Bimestre[];
  onBimestreChange: (id: string) => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  perfil?: 'admin' | 'professor';
  usuarioNome?: string;
  usuarioEmail?: string;
}

const Topbar: React.FC<TopbarProps> = ({
  currentSec,
  abrirSenhaModal,
  abrirBackupModal,
  realizarLogout,
  selectedAno,
  anosDisponiveis,
  onAnoChange,
  selectedBimestreId,
  bimestresAtivos,
  onBimestreChange,
  collapsed,
  setCollapsed,
  perfil = 'admin',
  usuarioNome = 'Administrador',
  usuarioEmail = '',
}) => {
  const sectionMeta: Record<string, { label: string; icon: string }> = {
    'escola': { label: 'Escola Turma', icon: 'ti-building' },
    'alunos': { label: 'Alunos', icon: 'ti-users' },
    'materias': { label: 'Matérias', icon: 'ti-book' },
    'profs': { label: 'Professores', icon: 'ti-user-check' },
    'bim': { label: 'Bimestres', icon: 'ti-calendar' },
    'ativ': { label: 'Atividades', icon: 'ti-clipboard-list' },
    'capitulos': { label: 'Capítulos', icon: 'ti-folder' },
    'aulas': { label: 'Aulas', icon: 'ti-clock-hour-4' },
    'visao-aulas': { label: 'Grade Semanal', icon: 'ti-layout-grid' },
    'sd': { label: 'Seq. Didática', icon: 'ti-notebook' },
    'lan': { label: 'Lançar Notas', icon: 'ti-pencil' },
    'conceito': { label: 'Conceitos', icon: 'ti-star' },
    'visao': { label: 'Visão do Aluno', icon: 'ti-eye' },
    'ranking': { label: 'Ranking', icon: 'ti-trophy' },
    'rel': { label: 'Relatório', icon: 'ti-chart-bar' },
    'apontamentos': { label: 'Apontamento de Alunos', icon: 'ti-checklist' },
  };

  const meta = sectionMeta[currentSec] || { label: 'Painel Geral', icon: 'ti-school' };

  return (
    <div className="topbar">
      <button 
        className="tb-btn tb-menu-toggle" 
        id="btn-toggle-menu-topbar" 
        style={{ 
          background: '#f1f5f9', 
          border: '1px solid var(--border)', 
          borderRadius: '8px', 
          width: '36px', 
          height: '36px', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center', 
          cursor: 'pointer', 
          marginRight: '12px', 
          color: '#1e293b', 
          boxShadow: 'var(--shadow-sm)',
          transition: 'all 0.2s ease'
        }}
        onClick={() => setCollapsed(!collapsed)}
        title={collapsed ? "Expandir menu" : "Recolher menu"}
      >
        <i className="ti ti-menu-2" style={{ fontSize: '18px', color: '#1e293b' }}></i>
      </button>

      <div className="topbar-title" id="topbar-title">
        <i className={`ti ${meta.icon}`}></i> {meta.label}
      </div>

      {/* Seletores Globais (Ano Letivo e Bimestre) */}
      <div className="topbar-selectors" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto', marginRight: '12px', flexWrap: 'wrap' }}>
        {/* Seletor Global de Ano Letivo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#f8fafc', border: '1px solid var(--border)', padding: '6px 12px', borderRadius: '10px' }}>
          <i className="ti ti-calendar" style={{ color: 'var(--primary)', fontWeight: 'bold' }}></i>
          <span style={{ fontSize: '10.5px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Ano Letivo:</span>
          <select 
            value={selectedAno} 
            onChange={(e) => onAnoChange(Number(e.target.value))}
            style={{ 
              background: 'transparent', 
              border: 'none', 
              fontSize: '12.5px', 
              fontWeight: 800, 
              color: 'var(--text-main)', 
              cursor: 'pointer',
              paddingRight: '2px',
              outline: 'none'
            }}
          >
            {anosDisponiveis.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>

        {/* Seletor Global de Bimestre */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: '#f8fafc', border: '1px solid var(--border)', padding: '6px 12px', borderRadius: '10px' }}>
          <i className="ti ti-calendar-event" style={{ color: 'var(--primary)', fontWeight: 'bold' }}></i>
          <span style={{ fontSize: '10.5px', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Bimestre:</span>
          <select 
            value={selectedBimestreId} 
            onChange={(e) => onBimestreChange(e.target.value)}
            style={{ 
              background: 'transparent', 
              border: 'none', 
              fontSize: '12.5px', 
              fontWeight: 800, 
              color: 'var(--text-main)', 
              cursor: 'pointer',
              paddingRight: '2px',
              outline: 'none'
            }}
          >
            {bimestresAtivos.map(b => <option key={b.id} value={b.id}>{b.nome}</option>)}
          </select>
        </div>
      </div>

      <div className="tb-btns" style={{ alignItems: 'center' }}>
        {/* Identificação do Usuário Logado */}
        <div
          id="topbar-usuario-logado"
          title={usuarioEmail ? `${usuarioNome} (${usuarioEmail})` : usuarioNome}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: perfil === 'professor' ? '#eff6ff' : '#f1f5f9',
            border: perfil === 'professor' ? '1px solid #bfdbfe' : '1px solid var(--border)',
            color: perfil === 'professor' ? '#1e3a8a' : '#334155',
            padding: '5px 12px',
            borderRadius: '10px',
            height: '34px',
            boxSizing: 'border-box',
            maxWidth: '260px',
          }}
        >
          <i
            className={`ti ${perfil === 'professor' ? 'ti-user-check' : 'ti-shield-check'}`}
            style={{ fontSize: '16px', color: perfil === 'professor' ? '#2563eb' : '#475569', flexShrink: 0 }}
          ></i>
          <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15, overflow: 'hidden' }}>
            <span style={{ fontSize: '9px', fontWeight: 800, textTransform: 'uppercase', color: perfil === 'professor' ? '#3b82f6' : '#64748b', letterSpacing: '0.03em' }}>
              {perfil === 'professor' ? 'Professor(a)' : 'Administrador'}
            </span>
            <span style={{ fontSize: '12px', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {usuarioNome}
            </span>
          </div>
        </div>

        {perfil === 'admin' && (
          <button 
            className="tb-btn" 
            id="btn-alterar-senha" 
            style={{ background: '#334155', color: '#fff' }}
            onClick={abrirSenhaModal}
          >
            <i className="ti ti-lock"></i> Alterar Senha
          </button>
        )}
        <button 
          className="tb-btn" 
          id="btn-sair" 
          style={{ background: '#dc2626', color: '#fff' }}
          onClick={realizarLogout}
        >
          <i className="ti ti-logout"></i> Sair
        </button>
        {perfil === 'admin' && (
          <button 
            className="tb-btn tb-bk" 
            id="btn-backup"
            onClick={abrirBackupModal}
          >
            <i className="ti ti-cloud-upload"></i> Backup
          </button>
        )}
      </div>
    </div>
  );
};

export default Topbar;
