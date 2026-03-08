
import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { INITIAL_SUBJECTS, INITIAL_SEMESTERS } from './constants';
import { Subject, SubjectType, MajorType, EntranceYear, SetupConfig, GraduationRequirements, Semester } from './types';

// KU Official Crimson Color
const KU_CRIMSON = '#862633';

// Storage Keys
const STORAGE_KEYS = {
  SUBJECTS: 'roadmap_v3_subjects',
  SEMESTERS: 'roadmap_v3_semesters',
  SETUP: 'roadmap_v3_setup',
  COMPLETE: 'roadmap_v3_is_complete'
};

const getGraduationRequirements = (year: EntranceYear, major: MajorType): GraduationRequirements => {
  if (year === '2017') {
    if (major === 'SINGLE') return { mandatory: 5, elective: 73, totalMajor: 78 };
    if (major === 'DOUBLE') return { mandatory: 19, elective: 55, totalMajor: 74 };
    if (major === 'DUAL') return { mandatory: 19, elective: 29, totalMajor: 48 };
  } else {
    if (major === 'SINGLE') return { mandatory: 5, elective: 73, totalMajor: 78 };
    if (major === 'DOUBLE') return { mandatory: 5, elective: 66, totalMajor: 71 };
    if (major === 'DUAL') return { mandatory: 5, elective: 40, totalMajor: 45 };
  }
  return { mandatory: 5, elective: 73, totalMajor: 78 };
};

// Function helper to check missing prerequisites
function getMissingPrerequisitesForSubject(subject: Subject, currentSemesterId: string, semesters: Semester[], subjects: Subject[]) {
  if (!subject.prerequisites || subject.prerequisites.length === 0) return [];
  const currentSemIdx = semesters.findIndex(s => s.id === currentSemesterId);
  if (currentSemIdx === -1) return [];
  const takenSubjectIds = new Set<string>();
  for (let i = 0; i < currentSemIdx; i++) {
    semesters[i].assignedSubjectIds.forEach(id => takenSubjectIds.add(id));
  }
  const missing = subject.prerequisites.filter(preId => !takenSubjectIds.has(preId));
  return missing.map(preId => {
    const preSubject = subjects.find(s => s.id === preId);
    return preSubject ? preSubject.name : preId;
  });
}

export default function App() {
  // Always start with the setup screen as requested
  const [isSetupComplete, setIsSetupComplete] = useState<boolean>(false);

  const [setup, setSetup] = useState<SetupConfig>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SETUP);
    return saved ? JSON.parse(saved) : {
      entranceYear: '2018-2024',
      majorType: 'SINGLE',
      startYear: 25,
      startTerm: 2,
      endYear: 27,
      endTerm: 1
    };
  });

  const requirements = useMemo(() => getGraduationRequirements(setup.entranceYear, setup.majorType), [setup]);

  const [subjects, setSubjects] = useState<Subject[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SUBJECTS);
    return saved ? JSON.parse(saved) : INITIAL_SUBJECTS;
  });

  const [semesters, setSemesters] = useState<Semester[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SEMESTERS);
    return saved ? JSON.parse(saved) : INITIAL_SEMESTERS;
  });

  const [history, setHistory] = useState<Semester[][]>([]);
  const [redoStack, setRedoStack] = useState<Semester[][]>([]);

  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showAiModal, setShowAiModal] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  
  // Modals state
  const [subjectToDeleteGlobally, setSubjectToDeleteGlobally] = useState<Subject | null>(null);
  const [roadmapDeleteOption, setRoadmapDeleteOption] = useState<{subject: Subject, semesterId: string} | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<any>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  useEffect(() => {
    if (isSetupComplete) {
      localStorage.setItem(STORAGE_KEYS.SUBJECTS, JSON.stringify(subjects));
      localStorage.setItem(STORAGE_KEYS.SEMESTERS, JSON.stringify(semesters));
      localStorage.setItem(STORAGE_KEYS.SETUP, JSON.stringify(setup));
      localStorage.setItem(STORAGE_KEYS.COMPLETE, 'true');
    }
  }, [subjects, semesters, setup, isSetupComplete]);

  // Error message auto-clear
  useEffect(() => {
    if (errorMessage) {
      const timer = setTimeout(() => setErrorMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [errorMessage]);

  const generatedSemesters = useMemo(() => {
    const sems: Semester[] = [];
    let currY = setup.startYear;
    let currT = setup.startTerm;
    while (currY < setup.endYear || (currY === setup.endYear && currT <= setup.endTerm)) {
      sems.push({ id: `sem${currY}-${currT}`, year: currY, term: currT as 1 | 2, assignedSubjectIds: [] });
      if (currT === 2) { currY++; currT = 1; } else { currT = 2; }
    }
    return sems;
  }, [setup.startYear, setup.startTerm, setup.endYear, setup.endTerm]);

  const stats = useMemo(() => {
    let mandatory = 0;
    let elective = 0;
    semesters.forEach(sem => {
      sem.assignedSubjectIds.forEach(id => {
        const sub = subjects.find(s => s.id === id);
        if (sub) {
          const effectiveCredits = sub.isRetake ? 0 : sub.credits;
          if (sub.type === SubjectType.MANDATORY) mandatory += effectiveCredits;
          else elective += effectiveCredits;
        }
      });
    });
    return { mandatory, elective, total: mandatory + elective };
  }, [semesters, subjects]);

  const tableData = useMemo(() => {
    return semesters.map(sem => {
      let m = 0;
      let e = 0;
      sem.assignedSubjectIds.forEach(id => {
        const sub = subjects.find(s => s.id === id);
        if (sub) {
          const credits = sub.isRetake ? 0 : sub.credits;
          if (sub.type === SubjectType.MANDATORY) m += credits;
          else e += credits;
        }
      });
      return { id: sem.id, label: `${sem.year}-${sem.term}`, mandatory: m, elective: e, total: m + e };
    });
  }, [semesters, subjects]);

  const isGraduationPossible = useMemo(() => {
    return stats.mandatory >= requirements.mandatory && stats.elective >= requirements.elective;
  }, [stats, requirements]);

  const handleStartRoadmap = () => {
    // Reconcile: Preserve existing assigned subjects if their semester ID matches the new range
    const mergedSemesters = generatedSemesters.map(newSem => {
      const existing = semesters.find(s => s.id === newSem.id);
      return existing ? { ...newSem, assignedSubjectIds: existing.assignedSubjectIds } : newSem;
    });
    
    setSemesters(mergedSemesters);
    setIsSetupComplete(true);
    setRedoStack([]);
  };

  const handleManualSave = () => {
    setSaveStatus('saving');
    setTimeout(() => { setSaveStatus('saved'); setTimeout(() => setSaveStatus('idle'), 2000); }, 600);
  };

  const pushToHistory = useCallback((currentSemesters: Semester[]) => {
    setHistory(prev => [JSON.parse(JSON.stringify(currentSemesters)), ...prev].slice(0, 20));
    setRedoStack([]);
  }, []);

  const handleUndo = useCallback(() => {
    if (history.length > 0) {
      const [previous, ...rest] = history;
      setRedoStack(prev => [JSON.parse(JSON.stringify(semesters)), ...prev]);
      setSemesters(previous);
      setHistory(rest);
    }
  }, [history, semesters]);

  const handleRedo = useCallback(() => {
    if (redoStack.length > 0) {
      const [next, ...rest] = redoStack;
      setHistory(prev => [JSON.parse(JSON.stringify(semesters)), ...prev]);
      setSemesters(next);
      setRedoStack(rest);
    }
  }, [redoStack, semesters]);

  const handleReset = useCallback(() => {
    pushToHistory(semesters);
    setSemesters(generatedSemesters);
    setShowResetConfirm(false);
  }, [semesters, generatedSemesters, pushToHistory]);

  const handleAiConsult = async () => {
    setIsAiLoading(true);
    setShowAiModal(true);
    try {
      const prompt = `당신은 고려대학교 바이오의공학부 학업 컨설턴트입니다. 
      학번: ${setup.entranceYear}, 전공구분: ${setup.majorType}
      이수 현황: 전공총점 ${stats.total}/${requirements.totalMajor} (필수 ${stats.mandatory}/${requirements.mandatory}, 선택 ${stats.elective}/${requirements.elective})
      남은 학기 동안의 수강 로드맵 조언을 정중하게 Markdown 형식으로 작성해주세요.`;
      
      const response = await fetch('/api/consult', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'AI 요청 실패');
      }
      
      const data = await response.json();
      setAiAnalysis(data.text || "결과 없음");
    } catch (e: any) {
      setAiAnalysis(`오류 발생: ${e.message}`);
    } finally { setIsAiLoading(false); }
  };

  const handleDragStart = (e: React.DragEvent, id: string) => { e.dataTransfer.setData('subjectId', id); };

  const triggerDelete = useCallback((subjectId: string, semesterId: string | null) => {
    const sub = subjects.find(s => s.id === subjectId);
    if (!sub) return;

    if (semesterId === null) {
        setSubjectToDeleteGlobally(sub);
    } else {
        setRoadmapDeleteOption({ subject: sub, semesterId });
    }
  }, [subjects]);

  const confirmGlobalDelete = () => {
    if (!subjectToDeleteGlobally) return;
    const sid = subjectToDeleteGlobally.id;
    setSubjects(prev => prev.filter(s => s.id !== sid));
    setSemesters(prev => prev.map(s => ({...s, assignedSubjectIds: s.assignedSubjectIds.filter(id => id !== sid)})));
    setSubjectToDeleteGlobally(null);
  };

  const removeFromRoadmapOnly = () => {
    if (!roadmapDeleteOption) return;
    const { subject, semesterId } = roadmapDeleteOption;
    pushToHistory(semesters);
    setSemesters(prev => prev.map(s => 
      s.id === semesterId 
        ? { ...s, assignedSubjectIds: s.assignedSubjectIds.filter(id => id !== subject.id) }
        : s
    ));
    setRoadmapDeleteOption(null);
  };

  const deleteRoadmapSubjectPermanently = () => {
    if (!roadmapDeleteOption) return;
    const { subject } = roadmapDeleteOption;
    pushToHistory(semesters);
    setSubjects(prev => prev.filter(s => s.id !== subject.id));
    setSemesters(prev => prev.map(s => ({
      ...s, 
      assignedSubjectIds: s.assignedSubjectIds.filter(id => id !== subject.id)
    })));
    setRoadmapDeleteOption(null);
  };

  const handleDrop = (e: React.DragEvent, semesterId: string | null) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('subjectId');
    if (!semesterId) {
      pushToHistory(semesters);
      setSemesters(prev => prev.map(s => ({ ...s, assignedSubjectIds: s.assignedSubjectIds.filter(sid => sid !== id) })));
      return;
    }

    const subject = subjects.find(s => s.id === id);
    const target = semesters.find(s => s.id === semesterId);

    if (subject && target) {
      if (subject.offeredTerm !== target.term) {
        setErrorMessage(`이 과목은 ${subject.offeredTerm}학기 수강과목입니다!`);
        return;
      }
    }

    setErrorMessage(null);
    pushToHistory(semesters);
    setSemesters(prev => {
      const removed = prev.map(s => ({ ...s, assignedSubjectIds: s.assignedSubjectIds.filter(sid => sid !== id) }));
      return removed.map(s => s.id === semesterId ? { ...s, assignedSubjectIds: [...s.assignedSubjectIds, id] } : s);
    });
  };

  const saveEditedSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubject) return;
    const { originalId, ...newSubjectData } = editingSubject;

    if (newSubjectData.id !== originalId) {
      if (subjects.some(s => s.id === newSubjectData.id)) {
        setModalError(`이미 존재하는 학수번호(${newSubjectData.id})입니다.`);
        return;
      }
    }

    setSubjects(prev => {
      if (originalId === null) return [...prev, newSubjectData];
      if (newSubjectData.id !== originalId) {
        setSemesters(sPrev => sPrev.map(sem => ({
          ...sem,
          assignedSubjectIds: sem.assignedSubjectIds.map(id => id === originalId ? newSubjectData.id : id)
        })));
      }
      return prev.map(s => s.id === originalId ? newSubjectData : s);
    });

    setIsModalOpen(false);
    setEditingSubject(null);
    setModalError(null);
  };

  if (!isSetupComplete) {
    return (
      <div className="h-screen w-full bg-slate-50 flex items-center justify-center p-6 font-sans">
        <div className="bg-white rounded-[48px] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col border border-slate-100 animate-in zoom-in-95 duration-500">
          <div className="p-12 bg-[#862633] text-white">
            <h1 className="text-4xl font-black tracking-tighter mb-2 leading-none uppercase">KOREA UNIVERSITY</h1>
            <h2 className="text-xl font-bold tracking-tight mb-2 opacity-80">바이오의공학부 학업 로드맵 초기 설정</h2>
            <p className="text-white/60 font-medium text-sm">졸업 요건 분석 및 수강 계획 설계를 위해 정보를 입력해주세요.</p>
          </div>
          <div className="p-12 flex flex-col gap-8">
            <div className="grid grid-cols-2 gap-6">
              <div className="flex flex-col gap-3">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest">입학 학번</label>
                <div className="flex gap-2">
                  {(['2017', '2018-2024'] as EntranceYear[]).map(y => (
                    <button key={y} onClick={() => setSetup({...setup, entranceYear: y})} className={`flex-1 py-4 rounded-2xl text-sm font-bold border-2 transition-all ${setup.entranceYear === y ? 'border-[#862633] bg-[#862633]/5 text-[#862633]' : 'border-slate-100 text-slate-400 hover:border-slate-200'}`}>
                      {y === '2017' ? '17학번' : '18~24학번'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest">전공 구분</label>
                <div className="flex gap-2">
                  {(['SINGLE', 'DUAL', 'DOUBLE'] as MajorType[]).map(m => (
                    <button key={m} onClick={() => setSetup({...setup, majorType: m})} className={`flex-1 py-4 rounded-2xl text-[11px] font-bold border-2 transition-all ${setup.majorType === m ? 'border-[#862633] bg-[#862633]/5 text-[#862633]' : 'border-slate-100 text-slate-400 hover:border-slate-200'}`}>
                      {m === 'SINGLE' ? '본전공' : m === 'DUAL' ? '이중전공' : '복수전공'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <label className="text-[11px] font-black text-slate-400 uppercase tracking-widest">설계 학기 범위</label>
              <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-slate-400">시작</span>
                  <input type="number" value={setup.startYear} onChange={e => setSetup({...setup, startYear: parseInt(e.target.value)})} className="w-12 bg-transparent text-center font-black text-[#862633] outline-none border-b-2 border-[#862633]/20 focus:border-[#862633]" />
                  <select value={setup.startTerm} onChange={e => setSetup({...setup, startTerm: parseInt(e.target.value) as 1 | 2})} className="bg-transparent font-bold text-slate-700 outline-none">
                    <option value={1}>1학기</option><option value={2}>2학기</option>
                  </select>
                </div>
                <div className="w-px h-6 bg-slate-200" />
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-slate-400">종료</span>
                  <input type="number" value={setup.endYear} onChange={e => setSetup({...setup, endYear: parseInt(e.target.value)})} className="w-12 bg-transparent text-center font-black text-[#862633] outline-none border-b-2 border-[#862633]/20 focus:border-[#862633]" />
                  <select value={setup.endTerm} onChange={e => setSetup({...setup, endTerm: parseInt(e.target.value) as 1 | 2})} className="bg-transparent font-bold text-slate-700 outline-none">
                    <option value={1}>1학기</option><option value={2}>2학기</option>
                  </select>
                </div>
              </div>
            </div>

            <button onClick={handleStartRoadmap} className="w-full py-6 bg-[#862633] text-white rounded-3xl font-black text-lg shadow-xl hover:opacity-90 transition-all active:scale-95 mt-4">
              설정 저장 및 로드맵 시작
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#fcfcfd] flex flex-col overflow-hidden text-slate-800 font-sans">
      <header className="bg-white border-b border-slate-200 z-40 px-6 py-2 flex flex-row justify-between items-center flex-none shadow-sm h-14">
        <div className="flex items-center gap-4">
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-400">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <div className="flex flex-col justify-center">
            <span className="text-sm font-black text-[#862633] tracking-tight leading-none uppercase">KOREA UNIVERSITY</span>
            <span className="text-[10px] font-bold text-slate-500 tracking-tight leading-none mt-0.5">바이오의공학부 학업 로드맵</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-3 bg-slate-50 px-4 py-1.5 rounded-xl border border-slate-100">
              <div className="flex items-center gap-3">
                <div className="flex flex-col items-center">
                  <span className="text-[8px] font-black text-slate-400 uppercase leading-none mb-0.5">{setup.entranceYear}학번</span>
                  <span className="text-[10px] font-black text-[#862633] leading-none uppercase">{setup.majorType === 'SINGLE' ? '본전공' : setup.majorType === 'DUAL' ? '이중전공' : '복수전공'}</span>
                </div>
                {/* 사용자 정보 수정 버튼: 요청에 맞춘 진한 회색, 네모칸, 투명 스타일 */}
                <button 
                  onClick={() => setIsSetupComplete(false)} 
                  className="w-7 h-7 bg-slate-500/10 border border-slate-500/20 rounded-lg flex items-center justify-center text-slate-500 opacity-30 hover:opacity-100 hover:bg-slate-500/20 transition-all transform active:scale-95" 
                  title="사용자 정보 수정"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </button>
              </div>
              
              <div className="w-px h-6 bg-slate-200" />
              
              <div className="flex items-center gap-3">
                 <div className="flex flex-col gap-0.5">
                    <span className="text-[7px] font-black text-slate-400 uppercase leading-none">필수</span>
                    <div className="w-12 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                       <div className="h-full bg-[#862633]" style={{ width: `${Math.min((stats.mandatory / requirements.mandatory) * 100, 100)}%` }} />
                    </div>
                 </div>
                 <div className="flex flex-col gap-0.5">
                    <span className="text-[7px] font-black text-slate-400 uppercase leading-none">선택</span>
                    <div className="w-12 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                       <div className="h-full bg-slate-800" style={{ width: `${Math.min((stats.elective / requirements.elective) * 100, 100)}%` }} />
                    </div>
                 </div>
              </div>
            </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center bg-slate-50 rounded-xl border border-slate-100 p-0.5">
              <button onClick={handleUndo} disabled={history.length === 0} className={`p-2 rounded-lg transition-all ${history.length === 0 ? 'opacity-20 cursor-not-allowed' : 'hover:bg-white hover:shadow-sm text-slate-600 active:scale-90'}`} title="Undo">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
              </button>
              <button onClick={handleRedo} disabled={redoStack.length === 0} className={`p-2 rounded-lg transition-all ${redoStack.length === 0 ? 'opacity-20 cursor-not-allowed' : 'hover:bg-white hover:shadow-sm text-slate-600 active:scale-90'}`} title="Redo">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M14 5l7 7m0 0l-7 7m7-7H3" /></svg>
              </button>
          </div>

          <button onClick={() => setShowResetConfirm(true)} className="p-2 rounded-xl border border-rose-100 text-rose-300 hover:bg-rose-50 hover:text-rose-500 transition-all active:scale-90" title="Reset">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>

          <div className="w-px h-6 bg-slate-200 mx-1" />

          <button onClick={handleAiConsult} className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-[10px] font-black bg-slate-900 text-white hover:bg-black transition-all shadow-sm active:scale-95">
            AI
          </button>
          <button onClick={handleManualSave} disabled={saveStatus !== 'idle'} className={`px-3 py-1.5 rounded-xl text-[10px] font-black transition-all shadow-sm transform active:scale-95 ${saveStatus === 'saved' ? 'bg-emerald-500 text-white' : 'bg-[#862633] text-white hover:opacity-90'}`}>
             {saveStatus === 'saved' ? 'Saved' : 'Save'}
          </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden relative">
        <aside className={`absolute inset-y-0 left-0 z-30 w-80 bg-white border-r border-slate-200 shadow-2xl transform transition-transform duration-500 ease-in-out flex flex-col ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <div className="p-6 border-b border-slate-100 bg-white sticky top-0 z-10 flex flex-col gap-4">
            <div className="flex justify-between items-center">
              <h2 className="font-black text-slate-800 text-sm tracking-tight uppercase">전공 과목 리스트</h2>
              <button onClick={() => { setEditingSubject({ id: '', name: '', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [], isRetake: false, originalId: null }); setIsModalOpen(true); }} className="p-1.5 hover:bg-[#862633]/5 text-[#862633] rounded-lg transition-colors border border-[#862633]/20">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
              </button>
            </div>
            <input type="text" placeholder="과목 검색..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full pl-4 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold focus:ring-4 focus:ring-[#862633]/5 focus:bg-white outline-none transition-all" />
          </div>

          <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-8 scroll-smooth" onDragOver={e => e.preventDefault()} onDrop={e => handleDrop(e, null)}>
            {[1, 2].map(term => {
              const termSubs = subjects.filter(s => s.offeredTerm === term && !semesters.some(sem => sem.assignedSubjectIds.includes(s.id)));
              const filtered = termSubs.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase()));
              if (filtered.length === 0) return null;
              return (
                <div key={term}>
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 border-b border-slate-100 pb-2">{term}학기 개설</h3>
                  <div className="flex flex-col gap-3">
                    {filtered.map(s => (
                      <div 
                        key={s.id} 
                        draggable 
                        onDragStart={e => handleDragStart(e, s.id)} 
                        className={`group p-4 rounded-2xl border-2 border-l-[10px] bg-white shadow-sm cursor-grab active:cursor-grabbing transition-all hover:shadow-md ${s.type === SubjectType.MANDATORY ? 'border-[#862633]/10 border-l-[#862633]' : 'border-slate-100 border-l-slate-400'}`}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <span className="text-[13px] font-black text-slate-900 leading-tight">{s.name} {s.isRetake && <span className="text-[#862633] text-[9px]">(재)</span>}</span>
                            <span className="text-[9px] font-bold text-slate-300 block mt-1">{s.id}</span>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                             <span className="text-[10px] font-black text-slate-400">{s.isRetake ? '0' : s.credits}P</span>
                             <div className="flex gap-1 opacity-40 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => { setEditingSubject({...s, originalId: s.id}); setIsModalOpen(true); }} className="p-1 hover:bg-slate-100 text-slate-400 rounded-lg"><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" strokeWidth="2"/></svg></button>
                                <button onClick={() => triggerDelete(s.id, null)} className="p-1 hover:bg-rose-50 text-rose-300 rounded-lg"><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" strokeWidth="2"/></svg></button>
                             </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
          
          {errorMessage && (
            <div className="p-4 bg-rose-50 border-t border-rose-100 shrink-0 flex items-center gap-3 animate-in slide-in-from-bottom-5 duration-300">
              <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center text-rose-500 shrink-0">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              </div>
              <p className="text-xs font-black text-rose-600 leading-tight">
                {errorMessage}
              </p>
            </div>
          )}
        </aside>

        <main className={`flex-1 transition-all duration-500 overflow-y-auto p-6 lg:p-10 ${isSidebarOpen ? 'ml-80' : 'ml-0'}`}>
          <div className="max-w-6xl mx-auto flex flex-col gap-10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {semesters.map(semester => (
                <div key={semester.id} onDragOver={e => e.preventDefault()} onDrop={e => handleDrop(e, semester.id)} className="bg-white rounded-[32px] shadow-sm border border-slate-200 flex flex-col min-h-[340px] overflow-hidden group transition-all hover:shadow-lg hover:border-[#862633]/15">
                  <div className="px-6 py-4 bg-slate-50/50 border-b border-slate-100 flex justify-between items-center">
                    <h3 className="text-lg font-black text-slate-900 tracking-tight">{semester.year}학년도 {semester.term}학기</h3>
                    <div className="flex items-center gap-2">
                      <span className="text-xl font-black text-[#862633]">{semester.assignedSubjectIds.reduce((sum, id) => {
                        const s = subjects.find(sub => sub.id === id);
                        return sum + (s?.isRetake ? 0 : (s?.credits || 0));
                      }, 0)}</span>
                      <span className="text-[8px] font-black text-slate-400 pt-1 uppercase tracking-widest opacity-60">Pts</span>
                    </div>
                  </div>
                  <div className="flex-1 p-5 flex flex-col gap-3">
                    {semester.assignedSubjectIds.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-slate-100 rounded-[24px] text-slate-200 gap-2 opacity-30">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>
                      </div>
                    ) : (
                      semester.assignedSubjectIds.map(id => {
                        const s = subjects.find(sub => sub.id === id);
                        if (!s) return null;
                        const missingPre = getMissingPrerequisitesForSubject(s, semester.id, semesters, subjects);
                        return (
                          <div key={id} draggable onDragStart={e => handleDragStart(e, id)} className={`group/item p-3 rounded-2xl border-2 border-l-[8px] bg-white shadow-sm flex flex-col transition-all hover:shadow-md ${s.type === SubjectType.MANDATORY ? 'border-[#862633]/5 border-l-[#862633]' : 'border-slate-50 border-l-slate-800'}`}>
                            <div className="flex justify-between items-start">
                              <span className="text-[12px] font-black text-slate-900">{s.name} {s.isRetake && <span className="text-[#862633] text-[8px] ml-1">(재)</span>}</span>
                              <div className="flex gap-1.5 items-center">
                                <span className="text-[9px] font-black text-slate-400 mr-1">{s.isRetake ? '0' : s.credits}P</span>
                                <div className="flex opacity-30 group-hover/item:opacity-100 transition-opacity">
                                    <button 
                                      onClick={() => { setEditingSubject({...s, originalId: s.id}); setIsModalOpen(true); }} 
                                      className="p-1 hover:bg-slate-100 text-slate-400 rounded-full transition-all"
                                      title="Edit"
                                    >
                                      <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" strokeWidth="3"/></svg>
                                    </button>
                                    <button 
                                      onClick={() => triggerDelete(id, semester.id)} 
                                      className="p-1 hover:bg-rose-50 text-rose-300 rounded-full transition-all"
                                      title="Remove"
                                    >
                                      <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12" /></svg>
                                    </button>
                                </div>
                              </div>
                            </div>
                            {missingPre.length > 0 && (
                              <div className="mt-2 flex flex-col gap-0.5">
                                {missingPre.map((preName, idx) => (
                                  <p key={idx} className="text-[10px] font-bold text-rose-500 flex items-center gap-1">
                                    <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                                    {preName} 선수강이 권장되는 과목입니다.
                                  </p>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-[32px] shadow-sm border border-slate-200 overflow-hidden mb-20">
              <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/30">
                <h3 className="text-lg font-black text-slate-900">학업 이수 트래커</h3>
                {isGraduationPossible ? (
                  <div className="bg-emerald-500 text-white px-4 py-1.5 rounded-full text-[11px] font-black uppercase tracking-widest animate-pulse shadow-lg shadow-emerald-200">
                    졸업 가능 (Graduation Possible)
                  </div>
                ) : (
                  <div className="bg-slate-200 text-slate-500 px-4 py-1.5 rounded-full text-[11px] font-black uppercase tracking-widest">
                    이수 중 (In Progress)
                  </div>
                )}
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      <th className="px-6 py-4 border-b border-slate-100">구분</th>
                      {tableData.map(sem => (
                        <th key={sem.id} className="px-6 py-4 border-b border-slate-100 text-center">{sem.label}</th>
                      ))}
                      <th className="px-6 py-4 border-b border-slate-100 text-center bg-slate-100/50">현재 총합</th>
                      <th className="px-6 py-4 border-b border-slate-100 text-center">졸업 기준</th>
                      <th className="px-6 py-4 border-b border-slate-100 text-center">상태</th>
                    </tr>
                  </thead>
                  <tbody className="text-[13px] font-bold text-slate-700">
                    <tr className="border-b border-slate-50 hover:bg-slate-50/30 transition-colors">
                      <td className="px-6 py-5 flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-[#862633]" />
                        전공필수
                      </td>
                      {tableData.map(sem => (
                        <td key={sem.id} className="px-6 py-5 text-center text-slate-400">{sem.mandatory || '-'}</td>
                      ))}
                      <td className="px-6 py-5 text-center font-black text-[#862633] bg-[#862633]/5">{stats.mandatory}</td>
                      <td className="px-6 py-5 text-center text-slate-900">{requirements.mandatory}</td>
                      <td className="px-6 py-5 text-center">
                        <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase ${stats.mandatory >= requirements.mandatory ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                          {stats.mandatory >= requirements.mandatory ? 'COMPLETED' : 'IN PROGRESS'}
                        </span>
                      </td>
                    </tr>
                    <tr className="border-b border-slate-50 hover:bg-slate-50/30 transition-colors">
                      <td className="px-6 py-5 flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                        전공선택
                      </td>
                      {tableData.map(sem => (
                        <td key={sem.id} className="px-6 py-5 text-center text-slate-400">{sem.elective || '-'}</td>
                      ))}
                      <td className="px-6 py-5 text-center font-black text-emerald-600 bg-emerald-50/50">{stats.elective}</td>
                      <td className="px-6 py-5 text-center text-slate-900">{requirements.elective}</td>
                      <td className="px-6 py-5 text-center">
                        <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase ${stats.elective >= requirements.elective ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                          {stats.elective >= requirements.elective ? 'COMPLETED' : 'IN PROGRESS'}
                        </span>
                      </td>
                    </tr>
                    <tr className="bg-slate-50/50 font-black">
                      <td className="px-6 py-5 text-slate-900 uppercase">전체 총계</td>
                      {tableData.map(sem => (
                        <td key={sem.id} className="px-6 py-5 text-center text-slate-900">{sem.total || '0'}</td>
                      ))}
                      <td className="px-6 py-5 text-center text-blue-600 bg-blue-50">{stats.total}</td>
                      <td className="px-6 py-5 text-center text-slate-900">{requirements.totalMajor}</td>
                      <td className="px-6 py-5 text-center">
                         <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase ${stats.total >= (requirements.mandatory + requirements.elective) ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-500'}`}>
                          {stats.total >= (requirements.mandatory + requirements.elective) ? 'PASSED' : '미달'}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Ai Modal */}
      {showAiModal && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md flex items-center justify-center z-[100] p-6">
          <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col animate-in slide-in-from-bottom-10">
             <div className="p-8 border-b border-slate-100 bg-[#862633] text-white flex justify-between items-center">
                <h2 className="text-xl font-black tracking-tight">AI 학업 컨설팅</h2>
                <button onClick={() => setShowAiModal(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" /></svg></button>
             </div>
             <div className="p-10 overflow-y-auto max-h-[60vh]">
                {isAiLoading ? <div className="animate-pulse flex flex-col gap-4"><div className="h-4 bg-slate-100 rounded w-3/4"></div><div className="h-4 bg-slate-100 rounded w-full"></div></div> : <div className="prose prose-slate max-w-none prose-strong:text-[#862633]">{aiAnalysis?.split('\n').map((l, i) => <p key={i}>{l}</p>)}</div>}
             </div>
             <div className="p-6 bg-slate-50 flex justify-end">
                <button onClick={() => setShowAiModal(false)} className="px-8 py-3 bg-[#862633] text-white rounded-2xl font-black">닫기</button>
             </div>
          </div>
        </div>
      )}

      {/* Edit/Add Modal */}
      {isModalOpen && editingSubject && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[120] p-4">
          <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
              <h2 className="text-lg font-black text-slate-900">{editingSubject.originalId === null ? '과목 추가' : '과목 정보 수정'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600"><svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg></button>
            </div>
            <form onSubmit={saveEditedSubject} className="p-8 flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">학수번호</label>
                <input type="text" value={editingSubject.id} onChange={e => setEditingSubject({...editingSubject, id: e.target.value.toUpperCase()})} placeholder="학수번호" className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none focus:ring-4 focus:ring-[#862633]/5" required />
                {modalError && <p className="text-[9px] text-[#862633] font-bold px-1">{modalError}</p>}
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">과목명</label>
                <input type="text" value={editingSubject.name} onChange={e => setEditingSubject({...editingSubject, name: e.target.value})} placeholder="과목명" className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none focus:ring-4 focus:ring-[#862633]/5" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">학점</label>
                  <input type="number" value={editingSubject.credits} onChange={e => setEditingSubject({...editingSubject, credits: parseInt(e.target.value)})} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none" required />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">개설 학기</label>
                  <select value={editingSubject.offeredTerm} onChange={e => setEditingSubject({...editingSubject, offeredTerm: parseInt(e.target.value)})} className="w-full px-5 py-3.5 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none">
                    <option value={1}>1학기</option>
                    <option value={2}>2학기</option>
                  </select>
                </div>
              </div>
              <div className="flex items-center gap-3 px-4 py-3 bg-[#862633]/5 rounded-xl border border-[#862633]/10">
                <input type="checkbox" id="retake-check" checked={editingSubject.isRetake || false} onChange={e => setEditingSubject({...editingSubject, isRetake: e.target.checked})} className="w-4 h-4 rounded accent-[#862633] cursor-pointer" />
                <label htmlFor="retake-check" className="text-xs font-black text-[#862633] cursor-pointer uppercase tracking-tight">재수강 (0학점 처리)</label>
              </div>
              <button type="submit" className="w-full py-4 bg-[#862633] text-white rounded-2xl font-black shadow-lg hover:opacity-90 transition-all active:scale-95 mt-2 uppercase tracking-widest text-xs">저장</button>
            </form>
          </div>
        </div>
      )}

      {/* Global Delete Confirmation Modal */}
      {subjectToDeleteGlobally && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md flex items-center justify-center z-[130] p-6">
          <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-xs p-10 flex flex-col gap-6 text-center border border-rose-100">
            <div className="mx-auto w-14 h-14 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 leading-tight">과목을 삭제하시겠습니까?</h2>
              <div className="mt-3 px-3 py-2 bg-rose-50 rounded-xl">
                 <p className="text-sm font-black text-[#862633] leading-tight">
                   [{subjectToDeleteGlobally.id}] {subjectToDeleteGlobally.name}
                 </p>
              </div>
              <p className="text-[11px] font-medium text-slate-400 mt-5 leading-relaxed">
                이 과목은 전체 리스트와 모든 로드맵에서<br/>영구적으로 삭제됩니다.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <button onClick={confirmGlobalDelete} className="w-full py-4 bg-rose-500 text-white rounded-2xl font-black shadow-lg shadow-rose-200 hover:bg-rose-600 active:scale-95 transition-all text-sm uppercase tracking-wider">삭제</button>
              <button onClick={() => setSubjectToDeleteGlobally(null)} className="w-full py-4 bg-slate-100 text-slate-500 rounded-2xl font-black hover:bg-slate-200 active:scale-95 transition-all text-sm uppercase tracking-wider">취소</button>
            </div>
          </div>
        </div>
      )}

      {/* Roadmap Delete Choice Modal */}
      {roadmapDeleteOption && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md flex items-center justify-center z-[130] p-6">
          <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-sm p-10 flex flex-col gap-6 text-center">
            <div className="mx-auto w-14 h-14 bg-slate-50 text-slate-400 rounded-full flex items-center justify-center">
               <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-900 leading-tight">과목 삭제 옵션</h2>
              <div className="mt-3 px-3 py-2 bg-slate-50 rounded-xl">
                 <p className="text-sm font-black text-slate-600 leading-tight">
                   [{roadmapDeleteOption.subject.id}] {roadmapDeleteOption.subject.name}
                 </p>
              </div>
              <p className="text-[13px] font-bold text-slate-500 mt-5">
                과목을 어떻게 삭제하시겠습니까?
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <button onClick={removeFromRoadmapOnly} className="w-full py-4 bg-slate-800 text-white rounded-2xl font-black shadow-lg shadow-slate-200 hover:bg-slate-900 active:scale-95 transition-all text-sm">전체 리스트로 이동</button>
              <button onClick={deleteRoadmapSubjectPermanently} className="w-full py-4 bg-rose-500 text-white rounded-2xl font-black shadow-lg shadow-rose-200 hover:bg-rose-600 active:scale-95 transition-all text-sm">영구 삭제</button>
              <button onClick={() => setRoadmapDeleteOption(null)} className="w-full py-4 bg-slate-100 text-slate-500 rounded-2xl font-black hover:bg-slate-200 active:scale-95 transition-all text-sm">취소</button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md flex items-center justify-center z-[130] p-6">
          <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-xs p-8 flex flex-col gap-6 text-center border border-rose-100">
            <div className="mx-auto w-12 h-12 bg-rose-50 text-rose-500 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">로드맵 초기화</h2>
              <p className="text-xs font-medium text-slate-400 mt-1 leading-relaxed">배치된 모든 과목을 삭제하시겠습니까?</p>
            </div>
            <div className="flex flex-col gap-2">
              <button onClick={handleReset} className="w-full py-3.5 bg-rose-500 text-white rounded-xl font-black shadow-md hover:bg-rose-600 active:scale-95 transition-all text-xs uppercase">초기화 확정</button>
              <button onClick={() => setShowResetConfirm(false)} className="w-full py-3.5 bg-slate-100 text-slate-500 rounded-xl font-black hover:bg-slate-200 active:scale-95 transition-all text-xs uppercase">취소</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
