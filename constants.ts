
import { Subject, SubjectType, Semester, GraduationRequirements } from './types';

export const INITIAL_SUBJECTS: Subject[] = [
  // --- 2학년 ---
  { id: 'BMED202', name: '공학수학II', credits: 3, type: SubjectType.MANDATORY, offeredTerm: 2, prerequisites: ['BMED205'] },
  { id: 'BMED205', name: '공학수학I', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED208', name: '생체유체역학', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED211', name: '생체역학', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: [] },
  { id: 'BMED212', name: '기초광학', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED215', name: '해부학', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED217', name: '회로이론', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED218', name: '생리학', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: ['BMED215'] },
  { id: 'BMED219', name: '유기화학', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED223', name: '의공학프로그래밍', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED224', name: '물리화학', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: [] },
  { id: 'BMED228', name: '의공학의이해', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED230', name: '전자회로', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: ['BMED217'] },

  // --- 3학년 ---
  { id: 'BMED301', name: '생화학', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED303', name: '분자생물학', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED306', name: '세포생물학', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: [] },
  { id: 'BMED307', name: '생체전달시스템', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: [] },
  { id: 'BMED309', name: '의료영상', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: [] },
  { id: 'BMED311', name: '생체신호처리', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED312', name: '생체정보계측', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: ['BMED217', 'BMED311'] },
  { id: 'BMED313', name: '생체재료', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED318', name: '의학영상처리', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: ['BMED311'] },
  { id: 'BMED325', name: '생체데이터과학', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: ['BMED223'] },
  { id: 'BMED321', name: '디지털시스템', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: ['BMED217', 'BMED230'] },
  { id: 'BMED323', name: '의공학실험Ⅰ', credits: 2, type: SubjectType.MANDATORY, offeredTerm: 1, prerequisites: ['BMED217', 'BMED230'] },
  { id: 'BMED326', name: '의공학실험Ⅱ', credits: 2, type: SubjectType.MANDATORY, offeredTerm: 2, prerequisites: ['BMED313'] },
  { id: 'BMED328', name: '수치해석의생체응용', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED329', name: '의공학실험Ⅲ', credits: 2, type: SubjectType.MANDATORY, offeredTerm: 1, prerequisites: ['BMED212', 'BMED309'] },
  { id: 'BMED330', name: '바이오메디컬소재공정', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: [] },
  { id: 'BMED332', name: '생체정보학', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED334', name: '의학물리', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: [] },
  { id: 'BMED336', name: '바이오메디컬빅데이터', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: [] },

  // --- 4학년 ---
  { id: 'BMED403', name: '바이오포토닉스', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: ['BMED212'] },
  { id: 'BMED404', name: '신경및뇌공학', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: [] },
  { id: 'BMED415', name: '바이오 나노소재 전달', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED419', name: '생체적합성', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED420', name: '바이오메디컬통계학', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: [] },
  { id: 'BMED422', name: '바이오인공장기', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: [] },
  { id: 'BMED423', name: '현대방사선치료학', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: ['BMED334'] },
  { id: 'BMED424', name: '의공학특강Ⅱ', credits: 1, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: [] },
  { id: 'BMED429', name: '바이오마이크로 나노기기', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: ['BMED312'] },
  { id: 'BMED431', name: '의공학특강Ⅰ', credits: 1, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED432', name: '의료기기법제도와기술사업화', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED433', name: '캡스톤디자인Ⅰ', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED434', name: '캡스톤디자인Ⅱ', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: [] },
  { id: 'BMED435', name: '바이오메디컬인공지능Ⅰ', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 1, prerequisites: [] },
  { id: 'BMED436', name: '의료로봇', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: ['BMED202'] },
  { id: 'BMED438', name: '바이오메디컬인공지능Ⅱ', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: [] },
  { id: 'BMED440', name: '의료산업및비즈니스모델', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: [] },
  { id: 'BMED442', name: '의공학 반도체 공정', credits: 3, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: ['BMED217', 'BMED230', 'BMED429'] },
  { id: 'COOP', name: '현장 실습', credits: 12, type: SubjectType.ELECTIVE, offeredTerm: 2, prerequisites: [] },
];

export const INITIAL_SEMESTERS: Semester[] = [
  { id: 'sem25-2', year: 25, term: 2, assignedSubjectIds: [] },
  { id: 'sem26-1', year: 26, term: 1, assignedSubjectIds: [] },
  { id: 'sem26-2', year: 26, term: 2, assignedSubjectIds: [] },
  { id: 'sem27-1', year: 27, term: 1, assignedSubjectIds: [] },
];

export const GRADUATION_REQUIREMENTS: GraduationRequirements = {
  mandatory: 9, 
  elective: 40,
  totalMajor: 49,
};
