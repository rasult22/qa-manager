import { getProject } from './project.js';
import { listTasks } from './task.js';
import { listTestCases } from './test-case.js';
import { listFeedback } from './feedback.js';
import { TaskData, TestCaseData, FeedbackEntry } from './types.js';

export interface ProjectContext {
  project: {
    name: string;
    status: string;
    content: string;
  };
  summary: {
    totalTasks: number;
    tasksByStatus: Record<string, number>;
    totalTests: number;
    testsByStatus: Record<string, number>;
    passRate: string;
  };
  tasks: Array<{
    id: string;
    title: string;
    status: string;
    priority: string;
    testCases: Array<{
      id: string;
      title: string;
      status: string;
      lastFeedback: FeedbackEntry | null;
    }>;
    feedbackCount: number;
    lastFeedback: FeedbackEntry | null;
  }>;
  actionNeeded: Array<{
    type: string;
    id: string;
    title: string;
    reason: string;
  }>;
}

export function getContext(qaDir: string): ProjectContext {
  const project = getProject(qaDir);
  const tasks = listTasks(qaDir);
  const allTests = listTestCases(qaDir);

  // Summary
  const tasksByStatus: Record<string, number> = {};
  tasks.forEach(t => {
    tasksByStatus[t.data.status] = (tasksByStatus[t.data.status] || 0) + 1;
  });

  const testsByStatus: Record<string, number> = {};
  allTests.forEach(t => {
    testsByStatus[t.data.status] = (testsByStatus[t.data.status] || 0) + 1;
  });

  const testedCount = (testsByStatus['pass'] || 0) + (testsByStatus['fail'] || 0) + (testsByStatus['neutral'] || 0);
  const passRate = testedCount > 0
    ? ((testsByStatus['pass'] || 0) / testedCount * 100).toFixed(0) + '%'
    : 'N/A';

  // Tasks with their test cases and feedback
  const taskDetails = tasks.map(t => {
    const taskTests = allTests
      .filter(tc => tc.data.taskId === t.data.id)
      .map(tc => {
        let lastFb: FeedbackEntry | null = null;
        try {
          const fbs = listFeedback(qaDir, tc.data.id);
          if (fbs.length > 0) lastFb = fbs[fbs.length - 1];
        } catch {}
        return {
          id: tc.data.id,
          title: tc.data.title,
          status: tc.data.status,
          lastFeedback: lastFb,
        };
      });

    let taskLastFb: FeedbackEntry | null = null;
    try {
      const fbs = listFeedback(qaDir, t.data.id);
      if (fbs.length > 0) taskLastFb = fbs[fbs.length - 1];
    } catch {}

    return {
      id: t.data.id,
      title: t.data.title,
      status: t.data.status,
      priority: t.data.priority,
      testCases: taskTests,
      feedbackCount: taskTests.reduce((acc, tc) => {
        try { return acc + listFeedback(qaDir, tc.id).length; } catch { return acc; }
      }, 0),
      lastFeedback: taskLastFb,
    };
  });

  // Action needed — things that require attention
  const actionNeeded: ProjectContext['actionNeeded'] = [];

  // Failed tests
  allTests.forEach(tc => {
    if (tc.data.status === 'fail') {
      actionNeeded.push({
        type: 'failed-test',
        id: tc.data.id,
        title: tc.data.title,
        reason: `Test failed — linked to ${tc.data.taskId}`,
      });
    }
  });

  // Tasks with no tests
  tasks.forEach(t => {
    if (t.data.status !== 'done' && t.data.testCases.length === 0) {
      actionNeeded.push({
        type: 'no-tests',
        id: t.data.id,
        title: t.data.title,
        reason: 'Task has no test cases',
      });
    }
  });

  // Pending tests (waiting for human/AI testing)
  allTests.forEach(tc => {
    if (tc.data.status === 'pending') {
      actionNeeded.push({
        type: 'pending-test',
        id: tc.data.id,
        title: tc.data.title,
        reason: `Awaiting testing — linked to ${tc.data.taskId}`,
      });
    }
  });

  return {
    project: {
      name: project.data.name,
      status: project.data.status,
      content: project.content,
    },
    summary: {
      totalTasks: tasks.length,
      tasksByStatus,
      totalTests: allTests.length,
      testsByStatus,
      passRate,
    },
    tasks: taskDetails,
    actionNeeded,
  };
}
