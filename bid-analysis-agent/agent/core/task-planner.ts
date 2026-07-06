import { TaskStep, AnalysisProgress } from '../types/index.js';
import { v4 as uuidv4 } from 'uuid';

const STANDARD_PIPELINE: Omit<TaskStep, 'id' | 'status' | 'outputs' | 'error' | 'startTime' | 'endTime' | 'retryCount'>[] = [
  { name: '文档解析', tool: 'document_parser', inputs: {}, dependencies: [] },
  { name: '参数提取', tool: 'document_parser', inputs: {}, dependencies: ['文档解析'] },
  { name: '产品匹配', tool: 'param_comparator', inputs: {}, dependencies: ['参数提取'] },
  { name: '知识库联动校验', tool: 'knowledge_base', inputs: {}, dependencies: ['产品匹配'] },
  { name: '符合性比对', tool: 'param_comparator', inputs: {}, dependencies: ['产品匹配', '知识库联动校验'] },
  { name: '得分估算', tool: 'score_estimator', inputs: {}, dependencies: ['符合性比对'] },
  { name: '风险分析', tool: 'risk_analyzer', inputs: {}, dependencies: ['符合性比对', '得分估算'] },
  { name: '报告生成', tool: 'report_generator', inputs: {}, dependencies: ['风险分析', '得分估算'] },
  { name: '结果自校验', tool: 'report_generator', inputs: {}, dependencies: ['报告生成'] },
];

export class TaskPlanner {
  private pipeline: TaskStep[];

  constructor() {
    this.pipeline = [];
  }

  buildStandardPlan(documentId: string): TaskStep[] {
    this.pipeline = STANDARD_PIPELINE.map((step) => ({
      ...step,
      id: uuidv4(),
      status: 'pending',
      outputs: null,
      error: null,
      startTime: null,
      endTime: null,
      retryCount: 0,
      inputs: { documentId, ...step.inputs },
    }));
    return this.pipeline;
  }

  customizePlan(
    documentId: string,
    options: {
      onlyQualifications?: boolean;
      focusPerformance?: boolean;
      onlyFatalRisks?: boolean;
      skipScoring?: boolean;
    }
  ): TaskStep[] {
    let steps = this.buildStandardPlan(documentId);

    if (options.onlyQualifications) {
      steps = steps.filter((s) =>
        ['文档解析', '参数提取', '符合性比对', '风险分析'].includes(s.name)
      );
    }

    if (options.focusPerformance) {
      steps = steps.filter((s) =>
        ['文档解析', '参数提取', '产品匹配', '符合性比对', '知识库联动校验', '报告生成'].includes(s.name)
      );
    }

    if (options.onlyFatalRisks) {
      steps = steps.filter((s) =>
        ['文档解析', '参数提取', '符合性比对', '风险分析'].includes(s.name)
      );
    }

    if (options.skipScoring) {
      steps = steps.filter((s) => s.name !== '得分估算');
    }

    return steps;
  }

  detectMissingScoringRules(steps: TaskStep[]): boolean {
    return !steps.some((s) => s.name === '得分估算');
  }

  detectMultiProduct(steps: TaskStep[]): boolean {
    return steps.some((s) => s.name === '产品匹配' && s.status === 'running');
  }

  getNextStep(steps: TaskStep[]): TaskStep | null {
    const completed = new Set(steps.filter((s) => s.status === 'completed').map((s) => s.name));
    for (const step of steps) {
      if (step.status !== 'pending') continue;
      if (step.dependencies.every((d) => completed.has(d))) {
        return step;
      }
    }
    return null;
  }

  getProgress(steps: TaskStep[], sessionId: string): AnalysisProgress {
    const completed = steps.filter((s) => s.status === 'completed').length;
    const current = steps.find((s) => s.status === 'running');
    const warnings = steps
      .filter((s) => s.status === 'failed')
      .map((s) => `${s.name}执行失败: ${s.error}`);
    return {
      sessionId,
      currentStep: current?.name ?? '',
      completedSteps: completed,
      totalSteps: steps.length,
      percentage: steps.length > 0 ? Math.round((completed / steps.length) * 100) : 0,
      warnings,
      message: current ? `正在执行: ${current.name}...` : completed === steps.length ? '分析完成' : '等待执行',
    };
  }

  getPipeline(): TaskStep[] {
    return [...this.pipeline];
  }
}
