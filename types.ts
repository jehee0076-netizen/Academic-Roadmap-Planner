
export enum SubjectType {
  MANDATORY = '전공필수',
  ELECTIVE = '전공선택',
}

export interface Subject {
  id: string;
  name: string;
  credits: number;
  type: SubjectType;
  offeredTerm: 1 | 2; // Which semester it's usually opened in
  prerequisites: string[]; // List of subject IDs
  isRetake?: boolean;
}

export interface Semester {
  id: string;
  year: number;
  term: 1 | 2;
  assignedSubjectIds: string[];
}

export interface GraduationRequirements {
  mandatory: number;
  elective: number;
  totalMajor: number;
}

export type MajorType = 'SINGLE' | 'DUAL' | 'DOUBLE';
export type EntranceYear = '2017' | '2018-2024';

export interface SetupConfig {
  entranceYear: EntranceYear;
  majorType: MajorType;
  startYear: number;
  startTerm: 1 | 2;
  endYear: number;
  endTerm: 1 | 2;
}
