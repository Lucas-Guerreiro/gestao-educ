import React, { useState, useEffect, useMemo } from 'react';
import { collection, onSnapshot, doc, deleteDoc } from 'firebase/firestore';
import { db } from './firebase';
import { 
  Escola, Turma, Aluno, Materia, Professor, 
  Bimestre, Atividade, Capitulo, Aula, 
  SequenciaDidatica, Nota, AdminConfig, ExerciciosIA, Apontamento, GradeHoraria, LinkCompartilhado
} from '@/types';

// Layout & Modals
import Sidebar from './components/layout/Sidebar';
import Topbar from './components/layout/Topbar';
import LoginScreen from './components/modals/LoginScreen';
import SenhaModal from './components/modals/SenhaModal';
import BackupModal from './components/modals/BackupModal';
import AulaDetalheModal from './components/modals/AulaDetalheModal';
import IaModal from './components/modals/IaModal';
import SdModal from './components/modals/SdModal';
import AlunoModal from './components/modals/AlunoModal';
import ImportModal from './components/modals/ImportModal';
import ProgramarAulaModal from './components/modals/ProgramarAulaModal';

// Pages
import EscolaPage from './components/pages/EscolaPage';
import AlunosPage from './components/pages/AlunosPage';
import MateriasPage from './components/pages/MateriasPage';
import ProfsPage from './components/pages/ProfsPage';
import BimestresPage from './components/pages/BimestresPage';
import AtividadesPage from './components/pages/AtividadesPage';
import CapitulosPage from './components/pages/CapitulosPage';
import AulasPage from './components/pages/AulasPage';
import GradePage from './components/pages/GradePage';
import SdPage from './components/pages/SdPage';
import NotasPage from './components/pages/NotasPage';
import ConceitosPage from './components/pages/ConceitosPage';
import BoletimPage from './components/pages/BoletimPage';
import RankingPage from './components/pages/RankingPage';
import RelatorioPage from './components/pages/RelatorioPage';
import ApontamentosPage from './components/pages/ApontamentosPage';
import SharedNotasPage from './components/pages/SharedNotasPage';
import ProvasPage from './components/pages/ProvasPage';
import AlunoProvaPage from './components/pages/AlunoProvaPage';
import GradeHorariaPage from './components/pages/GradeHorariaPage';

const App: React.FC = () => {
  // Authentication states
  const [autenticado, setAutenticado] = useState(false);
  const [perfil, setPerfil] = useState<'admin' | 'professor'>('admin');
  const [professorLogadoId, setProfessorLogadoId] = useState<string | null>(() => {
    return localStorage.getItem('es_professor_id');
  });
  const [professorLogadoFallback, setProfessorLogadoFallback] = useState<{ nome: string; email?: string } | null>(() => {
    const nome = localStorage.getItem('es_professor_nome');
    const email = localStorage.getItem('es_professor_email') || undefined;
    return nome ? { nome, email } : null;
  });
  const [adminConfig, setAdminConfig] = useState<AdminConfig>({ senha: 'admin123' });

  // Navigation state
  const [currentSec, setCurrentSec] = useState('visao-aulas');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'ok' | 'saving' | 'err'>('ok');

  // Database Collections States
  const [escolas, setEscolas] = useState<Escola[]>([]);
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [alunos, setAlunos] = useState<Aluno[]>([]);
  const [materias, setMaterias] = useState<Materia[]>([]);
  const [professores, setProfessores] = useState<Professor[]>([]);
  const [bimestres, setBimestres] = useState<Bimestre[]>([]);
  const [atividades, setAtividades] = useState<Atividade[]>([]);
  const [capitulos, setCapitulos] = useState<Capitulo[]>([]);
  const [aulas, setAulas] = useState<Aula[]>([]);
  const [sequencias, setSequencias] = useState<SequenciaDidatica[]>([]);
  const [notas, setNotas] = useState<Nota[]>([]);
  const [apontamentos, setApontamentos] = useState<Apontamento[]>([]);
  const [gradeHoraria, setGradeHoraria] = useState<GradeHoraria[]>([]);
  const [linksCompartilhados, setLinksCompartilhados] = useState<LinkCompartilhado[]>([]);

  // Active School Year State
  const [selectedAno, setSelectedAno] = useState<number>(() => {
    const saved = localStorage.getItem('es_ano_ativo');
    return saved ? Number(saved) : new Date().getFullYear();
  });

  const handleAnoChange = (ano: number) => {
    setSelectedAno(ano);
    localStorage.setItem('es_ano_ativo', String(ano));
  };

  // Active Bimestre State
  const [selectedBimestreId, setSelectedBimestreId] = useState<string>(() => {
    return localStorage.getItem('es_bimestre_ativo') || '';
  });

  const handleBimestreChange = (bimestreId: string) => {
    setSelectedBimestreId(bimestreId);
    localStorage.setItem('es_bimestre_ativo', bimestreId);
  };

  // Estados globais para pré-seleção em redirecionamentos
  const [globalTurmaId, setGlobalTurmaId] = useState('');
  const [globalMateriaId, setGlobalMateriaId] = useState('');

  // Derive unique school years from bimestres letivos
  const anosDisponiveis = Array.from(new Set(bimestres.map(b => b.ano).filter(Boolean)));
  if (!anosDisponiveis.includes(new Date().getFullYear())) {
    anosDisponiveis.push(new Date().getFullYear());
  }
  anosDisponiveis.sort((a, b) => b - a);

  // Active year filters
  const bimestresAtivos = bimestres.filter(b => {
    const bAno = b.ano || new Date().getFullYear();
    return bAno === selectedAno;
  });

  // Synchronize/Default selectedBimestreId when year changes or on load
  useEffect(() => {
    if (bimestresAtivos.length > 0) {
      const exists = bimestresAtivos.some(b => b.id === selectedBimestreId);
      if (!exists || !selectedBimestreId) {
        const defaultId = bimestresAtivos[0].id;
        setSelectedBimestreId(defaultId);
        localStorage.setItem('es_bimestre_ativo', defaultId);
      }
    } else if (selectedBimestreId !== '') {
      setSelectedBimestreId('');
      localStorage.removeItem('es_bimestre_ativo');
    }
  }, [selectedAno, bimestresAtivos, selectedBimestreId]);

  const atividadesAtivas = atividades.filter(a => bimestresAtivos.some(b => b.id === a.bimestreId));

  const aulasAtivas = aulas.filter(a => {
    if (!a.data) return false;
    try {
      const year = a.data.split('-')[0];
      return Number(year) === selectedAno;
    } catch {
      return true;
    }
  });

  const notasAtivas = notas.filter(n => atividadesAtivas.some(a => a.id === n.atividadeId));
  const apontamentosAtivos = apontamentos.filter(ap => bimestresAtivos.some(b => b.id === ap.bimestreId));

  // Identificação do professor logado e isolamento de dados por docente
  const professorLogado = useMemo<Professor | null>(() => {
    if (perfil !== 'professor' || !professorLogadoId) return null;
    return professores.find(p => p.id === professorLogadoId) || null;
  }, [perfil, professorLogadoId, professores]);

  useEffect(() => {
    if (perfil === 'professor' && professorLogado) {
      localStorage.setItem('es_professor_nome', professorLogado.nome || '');
      if (professorLogado.email) {
        localStorage.setItem('es_professor_email', professorLogado.email);
      }
      setProfessorLogadoFallback({
        nome: professorLogado.nome || '',
        email: professorLogado.email,
      });
    }
  }, [perfil, professorLogado]);

  const usuarioLogadoNome = perfil === 'professor'
    ? (professorLogado?.nome || professorLogadoFallback?.nome || 'Professor')
    : 'Administrador';

  const usuarioLogadoEmail = perfil === 'professor'
    ? (professorLogado?.email || professorLogadoFallback?.email || '')
    : 'admin';

  const professorAtuaEm = (prof: Professor, turmaId: string, materiaId?: string): boolean => {
    const vinculos = prof.vinculos || [];
    if (vinculos.length > 0) {
      const vinculoTurma = vinculos.find(v => String(v.turmaId) === String(turmaId));
      if (!vinculoTurma || vinculoTurma.materias.length === 0) return false;
      if (!materiaId) return true;
      return vinculoTurma.materias.some(id => String(id) === String(materiaId));
    }
    if (prof.materias && prof.materias.length > 0) {
      if (!materiaId) return true;
      return prof.materias.some(id => String(id) === String(materiaId));
    }
    return false;
  };

  const professoresVisiveis = useMemo(() => {
    if (perfil !== 'professor') return professores;
    return professorLogado ? [professorLogado] : [];
  }, [perfil, professores, professorLogado]);

  const turmasVisiveis = useMemo(() => {
    if (perfil !== 'professor') return turmas;
    if (!professorLogado) return [];
    const vinculos = professorLogado.vinculos || [];
    if (vinculos.length > 0) {
      const turmaIds = new Set(
        vinculos.filter(v => v.materias && v.materias.length > 0).map(v => String(v.turmaId))
      );
      return turmas.filter(t => turmaIds.has(String(t.id)));
    }
    if (professorLogado.materias && professorLogado.materias.length > 0) {
      const escolasDoProf = new Set(
        materias
          .filter(m => professorLogado.materias.some(id => String(id) === String(m.id)))
          .map(m => m.escolaId)
      );
      return turmas.filter(t => escolasDoProf.has(t.escolaId));
    }
    return [];
  }, [perfil, turmas, materias, professorLogado]);

  const materiasVisiveis = useMemo(() => {
    if (perfil !== 'professor') return materias;
    if (!professorLogado) return [];
    const vinculos = professorLogado.vinculos || [];
    const ids = new Set<string>();
    if (vinculos.length > 0) {
      vinculos.forEach(v => v.materias.forEach(id => ids.add(String(id))));
    } else if (professorLogado.materias && professorLogado.materias.length > 0) {
      professorLogado.materias.forEach(id => ids.add(String(id)));
    }
    return materias.filter(m => ids.has(String(m.id)));
  }, [perfil, materias, professorLogado]);

  const aulasVisiveis = useMemo(() => {
    if (perfil !== 'professor') return aulasAtivas;
    if (!professorLogado) return [];
    return aulasAtivas.filter(a => {
      if (a.professorId) {
        return a.professorId === professorLogado.id;
      }
      if (a.turmaId === 'SOP' || a.turmaId === 'Capela') {
        return false;
      }
      return professorAtuaEm(professorLogado, a.turmaId, a.materiaId);
    });
  }, [perfil, aulasAtivas, professorLogado]);

  const capitulosVisiveis = useMemo(() => {
    if (perfil !== 'professor') return capitulos;
    if (!professorLogado) return [];
    return capitulos.filter(c => professorAtuaEm(professorLogado, c.turmaId, c.materiaId));
  }, [perfil, capitulos, professorLogado]);

  const atividadesVisiveis = useMemo(() => {
    if (perfil !== 'professor') return atividadesAtivas;
    if (!professorLogado) return [];
    return atividadesAtivas.filter(a => professorAtuaEm(professorLogado, a.turmaId, a.materiaId));
  }, [perfil, atividadesAtivas, professorLogado]);

  const notasVisiveis = useMemo(() => {
    if (perfil !== 'professor') return notasAtivas;
    if (!professorLogado) return [];
    const ativIds = new Set(atividadesVisiveis.map(a => a.id));
    return notasAtivas.filter(n => ativIds.has(n.atividadeId));
  }, [perfil, notasAtivas, atividadesVisiveis, professorLogado]);

  const apontamentosVisiveis = useMemo(() => {
    if (perfil !== 'professor') return apontamentosAtivos;
    if (!professorLogado) return [];
    return apontamentosAtivos.filter(ap => professorAtuaEm(professorLogado, ap.turmaId, ap.materiaId));
  }, [perfil, apontamentosAtivos, professorLogado]);

  const sequenciasVisiveis = useMemo(() => {
    if (perfil !== 'professor') return sequencias;
    if (!professorLogado) return [];
    return sequencias.filter(
      sd => sd.professorId === professorLogado.id || professorAtuaEm(professorLogado, sd.turmaId, sd.materiaId)
    );
  }, [perfil, sequencias, professorLogado]);

  const gradeHorariaVisivel = useMemo(() => {
    if (perfil !== 'professor') return gradeHoraria;
    if (!professorLogado) return [];
    return gradeHoraria.filter(g => professorAtuaEm(professorLogado, g.turmaId, g.materiaId));
  }, [perfil, gradeHoraria, professorLogado]);

  // Simulated AI Exercises list to back IaModal and SdModal
  const simulatedExerciciosIA: ExerciciosIA[] = [
    { id: 'ex-1', nome: 'Questão de Interpretação textual', desc: 'Identificar a tese principal do autor e classificar os argumentos apresentados no texto base.' },
    { id: 'ex-2', nome: 'Equações Lineares Aplicadas', desc: 'Resolver problemas práticos do dia a dia utilizando equações de primeiro grau com duas variáveis.' },
    { id: 'ex-3', nome: 'Análise de Gráficos de Funções', desc: 'Identificar raízes, domínio, imagem e crescimento de funções afins a partir de representações gráficas.' },
    { id: 'ex-4', nome: 'Análise Histórica do Período', desc: 'Diferenciar os aspectos econômicos, sociais e políticos da Revolução Industrial nas fases inicial e secundária.' },
    { id: 'ex-5', nome: 'Reações Químicas no Cotidiano', desc: 'Balanceamento de equações químicas simples e identificação de processos endotérmicos e exotérmicos.' },
    { id: 'ex-6', nome: 'Genética Mendeliana Prática', desc: 'Calcular a probabilidade de transmissão de características hereditárias usando cruzamentos de primeira lei.' },
    { id: 'ex-7', nome: 'Dinâmica Newtoniana e Forças', desc: 'Calcular aceleração, força resultante e coeficiente de atrito em blocos sob planos inclinados.' },
    { id: 'ex-8', nome: 'Geopolítica e Globalização', desc: 'Explicar o papel dos blocos econômicos na divisão internacional do trabalho no século XXI.' },
  ];

  // Modals Visibility States
  const [isSenhaModalOpen, setIsSenhaModalOpen] = useState(false);
  const [isBackupModalOpen, setIsBackupModalOpen] = useState(false);
  const [isIaModalOpen, setIsIaModalOpen] = useState(false);
  const [isAlunoModalOpen, setIsAlunoModalOpen] = useState(false);
  const [alunoModalId, setAlunoModalId] = useState<string | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isSdModalOpen, setIsSdModalOpen] = useState(false);
  const [sdModalId, setSdModalId] = useState<string | null>(null);
  const [isAulaDetalheOpen, setIsAulaDetalheOpen] = useState(false);
  const [aulaDetalhe, setAulaDetalhe] = useState<Aula | null>(null);
  const [isBimestreChoiceModalOpen, setIsBimestreChoiceModalOpen] = useState(false);
  const [isProgramarModalOpen, setIsProgramarModalOpen] = useState(false);
  const [aulaParaEditar, setAulaParaEditar] = useState<Aula | null>(null);

  // Read authentication on mount
  useEffect(() => {
    const isAuth = localStorage.getItem('es_autenticado');
    const userPerfil = localStorage.getItem('es_perfil') as 'admin' | 'professor';
    const savedProfId = localStorage.getItem('es_professor_id');
    if (isAuth === 'true') {
      const activePerfil = userPerfil || 'admin';
      if (activePerfil === 'professor' && !savedProfId) {
        localStorage.removeItem('es_autenticado');
        localStorage.removeItem('es_perfil');
        localStorage.removeItem('es_professor_id');
        localStorage.removeItem('es_professor_nome');
        localStorage.removeItem('es_professor_email');
        localStorage.removeItem('es_bimestre_confirmado');
        return;
      }
      setAutenticado(true);
      setPerfil(activePerfil);
      if (activePerfil === 'professor') {
        setProfessorLogadoId(savedProfId);
        setCurrentSec('visao-aulas'); // Ao abrir/recarregar o sistema com professor, abre na Grade Semanal
        const confirmado = localStorage.getItem('es_bimestre_confirmado');
        if (confirmado !== 'true') {
          setIsBimestreChoiceModalOpen(true);
        }
      } else {
        setProfessorLogadoId(null);
        setCurrentSec('visao-aulas');
      }
    }
  }, []);

  // Set up Firebase Realtime Snapshot Listeners
  useEffect(() => {
    const unsubAdmin = onSnapshot(doc(db, 'config', 'admin'), (docSnap) => {
      if (docSnap.exists()) {
        setAdminConfig(docSnap.data() as AdminConfig);
      }
    }, () => setSyncStatus('err'));

    const unsubEscolas = onSnapshot(collection(db, 'escolas'), (snapshot) => {
      const items: Escola[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as Escola));
      items.sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));
      setEscolas(items);
      setSyncStatus('ok');
    }, () => setSyncStatus('err'));

    const unsubTurmas = onSnapshot(collection(db, 'turmas'), (snapshot) => {
      const items: Turma[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as Turma));
      items.sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));
      setTurmas(items);
      setSyncStatus('ok');
    }, () => setSyncStatus('err'));

    const unsubAlunos = onSnapshot(collection(db, 'alunos'), (snapshot) => {
      const items: Aluno[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as Aluno));
      items.sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));
      setAlunos(items);
      setSyncStatus('ok');
    }, () => setSyncStatus('err'));

    const unsubMaterias = onSnapshot(collection(db, 'materias'), (snapshot) => {
      const items: Materia[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as Materia));
      items.sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));
      setMaterias(items);
      setSyncStatus('ok');
    }, () => setSyncStatus('err'));

    const unsubProfessores = onSnapshot(collection(db, 'professores'), (snapshot) => {
      const items: Professor[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as Professor));
      items.sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));
      setProfessores(items);
      setSyncStatus('ok');
    }, () => setSyncStatus('err'));

    const unsubBimestres = onSnapshot(collection(db, 'bimestres'), (snapshot) => {
      const items: Bimestre[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as Bimestre));
      items.sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));
      setBimestres(items);
      setSyncStatus('ok');
    }, () => setSyncStatus('err'));

    const unsubAtividades = onSnapshot(collection(db, 'atividades'), (snapshot) => {
      const items: Atividade[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as Atividade));
      items.sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));
      setAtividades(items);
      setSyncStatus('ok');
    }, () => setSyncStatus('err'));

    const unsubCapitulos = onSnapshot(collection(db, 'capitulos'), (snapshot) => {
      const items: Capitulo[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as Capitulo));
      items.sort((a, b) => (a.nome || '').localeCompare(b.nome || '', 'pt-BR', { sensitivity: 'base' }));
      setCapitulos(items);
      setSyncStatus('ok');
    }, () => setSyncStatus('err'));

    const unsubAulas = onSnapshot(collection(db, 'aulas'), (snapshot) => {
      const items: Aula[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as Aula));
      setAulas(items);
      setSyncStatus('ok');
    }, () => setSyncStatus('err'));

    const unsubSequencias = onSnapshot(collection(db, 'sequencias_didaticas'), (snapshot) => {
      const items: SequenciaDidatica[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as SequenciaDidatica));
      setSequencias(items);
      setSyncStatus('ok');
    }, () => setSyncStatus('err'));

    const unsubNotas = onSnapshot(collection(db, 'notas'), (snapshot) => {
      const items: Nota[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as any as Nota));
      setNotas(items);
      setSyncStatus('ok');
    }, () => setSyncStatus('err'));

    const unsubApontamentos = onSnapshot(collection(db, 'apontamentos'), (snapshot) => {
      const items: Apontamento[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as any as Apontamento));
      setApontamentos(items);
      setSyncStatus('ok');
    }, () => setSyncStatus('err'));

    const unsubGradeHoraria = onSnapshot(collection(db, 'grade_horaria'), (snapshot) => {
      const items: GradeHoraria[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as any as GradeHoraria));
      setGradeHoraria(items);
      setSyncStatus('ok');
    }, () => setSyncStatus('err'));

    const unsubLinks = onSnapshot(collection(db, 'links_compartilhados'), (snapshot) => {
      const items: LinkCompartilhado[] = [];
      snapshot.forEach(d => items.push({ id: d.id, ...d.data() } as LinkCompartilhado));
      items.sort((a, b) => (b.criadoEm || '').localeCompare(a.criadoEm || ''));
      setLinksCompartilhados(items);
      setSyncStatus('ok');
    }, () => setSyncStatus('err'));

    return () => {
      unsubAdmin();
      unsubEscolas();
      unsubTurmas();
      unsubAlunos();
      unsubMaterias();
      unsubProfessores();
      unsubBimestres();
      unsubAtividades();
      unsubCapitulos();
      unsubAulas();
      unsubSequencias();
      unsubNotas();
      unsubApontamentos();
      unsubGradeHoraria();
      unsubLinks();
    };
  }, []);

  const realizarLogout = () => {
    setAutenticado(false);
    setPerfil('admin');
    setProfessorLogadoId(null);
    setProfessorLogadoFallback(null);
    setAulaDetalhe(null);
    setIsAulaDetalheOpen(false);
    setIsProgramarModalOpen(false);
    setAulaParaEditar(null);
    setIsBimestreChoiceModalOpen(false);
    localStorage.removeItem('es_autenticado');
    localStorage.removeItem('es_perfil');
    localStorage.removeItem('es_professor_id');
    localStorage.removeItem('es_professor_nome');
    localStorage.removeItem('es_professor_email');
    localStorage.removeItem('es_bimestre_confirmado');
  };

  const renderActiveSection = () => {
    switch (currentSec) {
      case 'escola':
        return <EscolaPage escolas={escolas} turmas={turmas} setSyncStatus={setSyncStatus} />;
      case 'alunos':
        return (
          <AlunosPage 
            alunos={alunos} 
            turmas={turmas} 
            escolas={escolas} 
            abrirAlunoModal={(id) => { setAlunoModalId(id); setIsAlunoModalOpen(true); }}
            abrirImportModal={() => setIsImportModalOpen(true)}
            setSyncStatus={setSyncStatus}
          />
        );
      case 'materias':
        return <MateriasPage materias={materias} escolas={escolas} setSyncStatus={setSyncStatus} />;
      case 'profs':
        return <ProfsPage professores={professores} materias={materias} escolas={escolas} turmas={turmas} setSyncStatus={setSyncStatus} />;
      case 'bim':
        return <BimestresPage bimestres={bimestres} setSyncStatus={setSyncStatus} />;
      case 'ativ':
        return (
          <AtividadesPage 
            atividades={atividadesVisiveis} 
            turmas={turmasVisiveis} 
            materias={materiasVisiveis} 
            bimestres={bimestresAtivos} 
            escolas={escolas}
            professores={professoresVisiveis}
            setSyncStatus={setSyncStatus}
            selectedBimestreId={selectedBimestreId}
            onNavegarSeccao={(sec) => setCurrentSec(sec)}
            linksCompartilhados={linksCompartilhados}
          />
        );
      case 'capitulos':
        return (
          <CapitulosPage 
            capitulos={capitulosVisiveis} 
            turmas={turmasVisiveis} 
            materias={materiasVisiveis} 
            escolas={escolas}
            professores={professoresVisiveis}
            setSyncStatus={setSyncStatus}
          />
        );
      case 'aulas':
        return (
          <AulasPage 
            aulas={aulasVisiveis} 
            turmas={turmasVisiveis} 
            materias={materiasVisiveis} 
            capitulos={capitulosVisiveis} 
            escolas={escolas}
            professores={professoresVisiveis}
            professorLogadoId={perfil === 'professor' ? professorLogadoId : null}
            setSyncStatus={setSyncStatus}
          />
        );
      case 'visao-aulas':
        return (
          <GradePage 
            aulas={aulasVisiveis} 
            turmas={turmasVisiveis} 
            materias={materiasVisiveis} 
            gradeHoraria={gradeHorariaVisivel}
            professorLogadoId={perfil === 'professor' ? professorLogadoId : null}
            abrirAulaDetalheModal={(a) => { setAulaDetalhe(a); setIsAulaDetalheOpen(true); }}
            onAdicionarAula={() => setIsProgramarModalOpen(true)}
          />
        );
      case 'grade-horaria':
        return (
          <GradeHorariaPage 
            gradeHoraria={gradeHoraria}
            turmas={turmas}
            materias={materias}
          />
        );
      case 'sd':
        return (
          <SdPage 
            sequencias={sequenciasVisiveis} 
            professores={professoresVisiveis} 
            turmas={turmasVisiveis} 
            materias={materiasVisiveis} 
            aulas={aulasVisiveis}
            abrirSdModal={(id) => { setSdModalId(id); setIsSdModalOpen(true); }}
            setSyncStatus={setSyncStatus}
          />
        );
      case 'lan':
        return (
          <NotasPage 
            alunos={alunos} 
            turmas={turmasVisiveis} 
            materias={materiasVisiveis} 
            bimestres={bimestresAtivos} 
            atividades={atividadesVisiveis} 
            notas={notasVisiveis}
            escolas={escolas}
            apontamentos={apontamentosVisiveis}
            professores={professoresVisiveis}
            setSyncStatus={setSyncStatus}
            selectedBimestreId={selectedBimestreId}
            onBimestreChange={handleBimestreChange}
            defaultTurmaId={globalTurmaId}
            defaultMateriaId={globalMateriaId}
          />
        );
      case 'conceito':
        return (
          <ConceitosPage 
            alunos={alunos} 
            turmas={turmas} 
            materias={materias} 
            bimestres={bimestresAtivos} 
            atividades={atividadesAtivas} 
            notas={notasAtivas}
            escolas={escolas}
            apontamentos={apontamentosAtivos}
            professores={professores}
            selectedBimestreId={selectedBimestreId}
            onBimestreChange={handleBimestreChange}
          />
        );
      case 'visao':
        return (
          <BoletimPage 
            alunos={alunos} 
            turmas={turmas} 
            materias={materias} 
            bimestres={bimestresAtivos} 
            atividades={atividadesAtivas} 
            notas={notasAtivas}
            escolas={escolas}
            apontamentos={apontamentosAtivos}
            professores={professores}
            setSyncStatus={setSyncStatus}
            globalBimestreId={selectedBimestreId}
            onBimestreChange={handleBimestreChange}
          />
        );
      case 'ranking':
        return (
          <RankingPage 
            alunos={alunos} 
            turmas={turmas} 
            atividades={atividadesAtivas} 
            notas={notasAtivas}
            escolas={escolas}
            apontamentos={apontamentosAtivos}
          />
        );
      case 'rel':
        return (
          <RelatorioPage 
            alunos={alunos} 
            turmas={turmas} 
            notas={notasAtivas} 
            escolas={escolas}
          />
        );
      case 'apontamentos':
        return (
          <ApontamentosPage 
            alunos={alunos} 
            turmas={turmas} 
            materias={materias} 
            bimestres={bimestresAtivos} 
            escolas={escolas} 
            apontamentos={apontamentosAtivos} 
            professores={professores}
            atividades={atividadesAtivas}
            notas={notasAtivas}
            setSyncStatus={setSyncStatus}
            selectedBimestreId={selectedBimestreId}
            onBimestreChange={handleBimestreChange}
          />
        );
      case 'provas':
        return <ProvasPage setSyncStatus={setSyncStatus} />;
      default:
        return <EscolaPage escolas={escolas} turmas={turmas} setSyncStatus={setSyncStatus} />;
    }
  };

  // Verificar se é acesso compartilhado de notas para professores convidados (bypass de login)
  const queryParams = new URLSearchParams(window.location.search);

  // Bypass para a prova do aluno (Kiosk Mode BYOD)
  const isAlunoProva = queryParams.get('prova') === 'true';
  if (isAlunoProva) {
    return <AlunoProvaPage />;
  }

  const isCompartilhado = queryParams.get('compartilhado') === 'true';
  const sharedLinkId = queryParams.get('linkId') || '';
  const sharedMapStr = queryParams.get('map') || '';
  const sharedAtividadeId = queryParams.get('atividadeId') || '';
  const sharedTurmas = queryParams.get('turmas') ? queryParams.get('turmas')!.split(',') : [];

  const sharedMap: Record<string, string> = {};
  let linkAtividadesIds: string[] = [];

  if (sharedLinkId) {
    const linkObj = linksCompartilhados.find(l => l.id === sharedLinkId);
    if (linkObj && linkObj.atividadesIds) {
      linkAtividadesIds = linkObj.atividadesIds;
      const ativsDoLink = atividades.filter(a => linkObj.atividadesIds.includes(a.id));
      ativsDoLink.forEach(a => {
        sharedMap[a.turmaId] = a.id;
      });
    }
  } else if (sharedMapStr) {
    sharedMapStr.split(',').forEach(entry => {
      const [tId, aId] = entry.split(':');
      if (tId && aId) {
        sharedMap[tId] = aId;
        if (!linkAtividadesIds.includes(aId)) {
          linkAtividadesIds.push(aId);
        }
      }
    });
  } else if (sharedAtividadeId) {
    // Manter retrocompatibilidade se passarem o formato antigo
    if (sharedTurmas.length > 0) {
      sharedTurmas.forEach(tId => {
        sharedMap[tId] = sharedAtividadeId;
      });
    } else {
      const ativ = atividades.find(a => a.id === sharedAtividadeId);
      if (ativ) {
        sharedMap[ativ.turmaId] = sharedAtividadeId;
      }
    }
    linkAtividadesIds = [sharedAtividadeId];
  }

  if (isCompartilhado && (Object.keys(sharedMap).length > 0 || linkAtividadesIds.length > 0 || sharedLinkId)) {
    const fallbackAtividadeId = Object.values(sharedMap)[0] || sharedAtividadeId || linkAtividadesIds[0] || '';
    return (
      <SharedNotasPage
        sharedMap={sharedMap}
        sharedAtividadeId={fallbackAtividadeId}
        sharedLinkId={sharedLinkId}
        linkAtividadesIds={linkAtividadesIds}
        alunos={alunos}
        turmas={turmas}
        materias={materias}
        bimestres={bimestres}
        atividades={atividades}
        escolas={escolas}
        notas={notas}
        setSyncStatus={setSyncStatus}
      />
    );
  }

  // If not authenticated, render Login Lock Screen
  if (!autenticado) {
    return (
      <LoginScreen 
        adminConfig={adminConfig} 
        setAutenticado={(auth, pref, profInfo) => {
          const userPref = pref || 'admin';
          setPerfil(userPref);
          localStorage.setItem('es_perfil', userPref);
          localStorage.setItem('es_autenticado', 'true');
          if (userPref === 'professor') {
            const profId = profInfo?.id || localStorage.getItem('es_professor_id');
            setProfessorLogadoId(profId);
            if (profInfo?.nome) {
              setProfessorLogadoFallback({ nome: profInfo.nome, email: profInfo.email });
            }
            setCurrentSec('visao-aulas'); // Ao abrir o sistema deve abrir na tela Grade semanal
            setIsBimestreChoiceModalOpen(true); // Abre o modal de escolha de bimestre
          } else {
            setProfessorLogadoId(null);
            setProfessorLogadoFallback(null);
            setCurrentSec('visao-aulas');
          }
          setAutenticado(auth);
        }} 
      />
    );
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: 'var(--bg)', width: '100%', maxWidth: '100%', minWidth: 0, overflowX: 'hidden' }}>
      {/* Sidebar Navigation */}
      <Sidebar 
        currentSec={currentSec} 
        setCurrentSec={(sec) => {
          // Bloquear o professor de acessar seções que não sejam as do seu menu por segurança
          if (perfil === 'professor' && !['visao-aulas', 'aulas', 'capitulos', 'ativ', 'lan'].includes(sec)) {
            return;
          }
          setCurrentSec(sec);
          setSidebarCollapsed(true); // Fecha o menu lateral automaticamente após a seleção
        }} 
        syncStatus={syncStatus}
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
        perfil={perfil}
        usuarioNome={usuarioLogadoNome}
        usuarioEmail={usuarioLogadoEmail}
      />

      {/* Overlay Backdrop para fechar a Sidebar ao clicar fora */}
      {!sidebarCollapsed && (
        <div 
          onClick={() => setSidebarCollapsed(true)} 
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.4)',
            zIndex: 1999,
            backdropFilter: 'blur(1px)',
            transition: 'opacity 0.2s ease',
            cursor: 'pointer'
          }}
        />
      )}

      {/* Main Workspace Column */}
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0, width: '100%', maxWidth: '100%', overflowX: 'hidden' }}>
        <Topbar 
          currentSec={currentSec} 
          abrirSenhaModal={() => setIsSenhaModalOpen(true)}
          abrirBackupModal={() => setIsBackupModalOpen(true)}
          realizarLogout={realizarLogout}
          selectedAno={selectedAno}
          anosDisponiveis={anosDisponiveis}
          onAnoChange={handleAnoChange}
          selectedBimestreId={selectedBimestreId}
          bimestresAtivos={bimestresAtivos}
          onBimestreChange={handleBimestreChange}
          collapsed={sidebarCollapsed}
          setCollapsed={setSidebarCollapsed}
          perfil={perfil}
          usuarioNome={usuarioLogadoNome}
          usuarioEmail={usuarioLogadoEmail}
        />

        <div className="main-content-container" style={{ flex: 1, minWidth: 0, width: '100%', maxWidth: '100%', padding: '12px', boxSizing: 'border-box' }}>
          {renderActiveSection()}
        </div>
      </div>

      {/* MODALS RENDER OVERLAYS */}
      
      {isSenhaModalOpen && (
        <SenhaModal 
          adminConfig={adminConfig} 
          setAdminConfig={setAdminConfig}
          fecharModal={() => setIsSenhaModalOpen(false)} 
          setSyncStatus={setSyncStatus}
        />
      )}

      {isBackupModalOpen && (
        <BackupModal 
          fecharModal={() => setIsBackupModalOpen(false)} 
          setSyncStatus={setSyncStatus}
        />
      )}

      {isAulaDetalheOpen && aulaDetalhe && (
        <AulaDetalheModal 
          aula={aulaDetalhe}
          turmas={turmasVisiveis}
          materias={materiasVisiveis}
          capitulos={capitulosVisiveis}
          sequencias={sequenciasVisiveis}
          exerciciosIA={simulatedExerciciosIA}
          alunos={alunos}
          apontamentos={apontamentosVisiveis}
          bimestres={bimestresAtivos}
          selectedBimestreId={selectedBimestreId}
          setSyncStatus={setSyncStatus}
          fecharModal={() => { setAulaDetalhe(null); setIsAulaDetalheOpen(false); }}
          onNavegarSeccao={(sec, tId, mId) => {
            setCurrentSec(sec);
            if (tId) setGlobalTurmaId(tId);
            if (mId) setGlobalMateriaId(mId);
          }}
          onEditar={(aula) => { setAulaParaEditar(aula); setIsAulaDetalheOpen(false); setAulaDetalhe(null); }}
          onExcluir={async (aulaId) => {
            setSyncStatus('saving');
            try {
              await deleteDoc(doc(db, 'aulas', aulaId));
              setSyncStatus('ok');
              setIsAulaDetalheOpen(false);
              setAulaDetalhe(null);
            } catch (err: any) {
              setSyncStatus('err');
              alert('Erro ao excluir aula: ' + err.message);
            }
          }}
        />
      )}

      {isIaModalOpen && (
        <IaModal 
          turmas={turmas}
          materias={materias}
          exerciciosIA={simulatedExerciciosIA}
          fecharModal={() => setIsIaModalOpen(false)}
          setSyncStatus={setSyncStatus}
        />
      )}

      {isSdModalOpen && (
        <SdModal 
          sdId={sdModalId}
          sds={sequencias}
          professores={professores}
          turmas={turmas}
          materias={materias}
          capitulos={capitulos}
          exerciciosIA={simulatedExerciciosIA}
          fecharModal={() => { setSdModalId(null); setIsSdModalOpen(false); }}
          setSyncStatus={setSyncStatus}
        />
      )}

      {isAlunoModalOpen && (
        <AlunoModal 
          alunoId={alunoModalId}
          alunos={alunos}
          turmas={turmas}
          fecharModal={() => { setAlunoModalId(null); setIsAlunoModalOpen(false); }}
          setSyncStatus={setSyncStatus}
        />
      )}

      {isImportModalOpen && (
        <ImportModal 
          turmas={turmas}
          fecharModal={() => setIsImportModalOpen(false)}
          setSyncStatus={setSyncStatus}
        />
      )}

      {(isProgramarModalOpen || aulaParaEditar) && (
        <ProgramarAulaModal 
          turmas={turmasVisiveis}
          materias={materiasVisiveis}
          capitulos={capitulosVisiveis}
          escolas={escolas}
          professores={professoresVisiveis}
          aulas={aulasVisiveis}
          professorLogadoId={perfil === 'professor' ? professorLogadoId : null}
          setSyncStatus={setSyncStatus}
          fecharModal={() => { setIsProgramarModalOpen(false); setAulaParaEditar(null); }}
          aulaEdicao={aulaParaEditar}
        />
      )}
      {/* Modal de Escolha Inicial de Bimestre para o Professor */}
      {isBimestreChoiceModalOpen && (
        <div style={{ display: 'flex', position: 'fixed', inset: 0, background: 'rgba(15,23,42,.65)', zIndex: 4000, alignItems: 'center', justifyContent: 'center', padding: '1rem', backdropFilter: 'blur(3px)' }}>
          <div style={{ background: '#fff', borderRadius: '16px', width: '100%', maxWidth: '380px', boxShadow: 'var(--shadow-lg)', overflow: 'hidden', display: 'flex', flexDirection: 'column', border: '1px solid var(--border)' }}>
            <div style={{ padding: '20px', background: 'linear-gradient(135deg, var(--primary), var(--secondary))', color: '#fff', textAlign: 'center' }}>
              <div style={{ width: '48px', height: '48px', background: 'rgba(255,255,255,0.2)', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px' }}>
                <i className="ti ti-calendar-event" style={{ fontSize: '24px' }}></i>
              </div>
              <div style={{ fontSize: '18px', fontWeight: 800 }}>Olá, {usuarioLogadoNome}!</div>
              <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.85)', marginTop: '4px' }}>Selecione o bimestre ativo para os seus lançamentos</div>
            </div>
            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="f" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label style={{ fontSize: '11px', fontWeight: 800, color: 'var(--text-muted)' }}>Escolha o Bimestre *</label>
                <select 
                  value={selectedBimestreId} 
                  onChange={(e) => handleBimestreChange(e.target.value)}
                  style={{ width: '100%', height: '42px', fontSize: '14px', fontWeight: 700, borderRadius: '8px', border: '1px solid var(--border)', padding: '0 8px' }}
                >
                  <option value="">— selecione o bimestre —</option>
                  {bimestresAtivos.map(b => (
                    <option key={b.id} value={b.id}>{b.nome}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={() => {
                  if (!selectedBimestreId) {
                    alert("Por favor, selecione um bimestre para continuar.");
                    return;
                  }
                  setIsBimestreChoiceModalOpen(false);
                  localStorage.setItem('es_bimestre_confirmado', 'true');
                }}
                className="btn pri"
                style={{ width: '100%', height: '42px', fontSize: '14px', fontWeight: 700, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
              >
                Confirmar e Iniciar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
