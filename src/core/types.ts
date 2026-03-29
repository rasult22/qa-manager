export type ProjectStatus = 'active' | 'paused' | 'completed';
export type TaskStatus = 'todo' | 'in-progress' | 'done' | 'blocked';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type TestCaseStatus = 'pending' | 'pass' | 'fail' | 'skip' | 'neutral';
export type FeedbackAuthor = 'human' | 'ai';

export interface ProjectData {
  name: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  data: ProjectData;
  content: string;
}

export interface TaskData {
  id: string;
  title: string;
  module: string;
  status: TaskStatus;
  priority: TaskPriority;
  testCases: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Task {
  data: TaskData;
  content: string;
}

export interface TestCaseData {
  id: string;
  title: string;
  taskId: string;
  module: string;
  path: string;
  status: TestCaseStatus;
  testedAt: string | null;
  testedBy: FeedbackAuthor | null;
  createdAt: string;
  updatedAt: string;
}

export interface TestCase {
  data: TestCaseData;
  content: string;
}

export interface FeedbackEntry {
  timestamp: string;
  author: FeedbackAuthor;
  status?: TestCaseStatus;
  message: string;
}

export interface Config {
  version: string;
  port: number;
  nextTaskId: number;
  nextTestCaseId: number;
}

export interface Stats {
  tasks: {
    total: number;
    todo: number;
    'in-progress': number;
    done: number;
    blocked: number;
  };
  testCases: {
    total: number;
    pending: number;
    pass: number;
    fail: number;
    skip: number;
    neutral: number;
  };
}
