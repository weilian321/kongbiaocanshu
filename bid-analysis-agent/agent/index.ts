import { TaskPlanner } from './core/task-planner.js';
import { ToolScheduler } from './core/tool-scheduler.js';
import { MemorySystem } from './core/memory.js';
import { ErrorHandler } from './core/error-handler.js';
import { parse } from './tools/document-parser.js';
import { compare } from './tools/param-comparator.js';
import { estimate } from './tools/score-estimator.js';
import { analyze } from './tools/risk-analyzer.js';
import { generate } from './tools/report-generator.js';
import { query } from './integrations/knowledge-base.js';
import type {
  BidDocument,
  AnalysisReport,
  AnalysisProgress,
  SessionMemory,
  ComparisonResult,
  ScoreResult,
  RiskItem,
  KnowledgeBaseRef,
  DeviationTableEntry,
} from './types/index.js';
import { v4 as uuidv4 } from 'uuid';

export class BidAnalysisAgent {
  private planner: TaskPlanner;
  private scheduler: ToolScheduler;
  private memory: MemorySystem;
  private errorHandler: ErrorHandler;
  private currentSessionId: string | null = null;

  constructor(longTermMemoryPath?: string) {
    this.planner = new TaskPlanner();
    this.scheduler = new ToolScheduler();
    this.memory = new MemorySystem(longTermMemoryPath);
    this.errorHandler = new ErrorHandler();
  }

  async startAnalysis(
    projectName: string,
    documentInput: { filePath?: string; rawText?: string; fileName?: string; fileType?: string },
    options?: {
      onlyQualifications?: boolean;
      focusPerformance?: boolean;
      onlyFatalRisks?: boolean;
      skipScoring?: boolean;
    }
  ): Promise<{
    sessionId: string;
    progress: AnalysisProgress;
  }> {
    const projectId = uuidv4();
    const session = this.memory.createSession(projectId, projectName);
    this.currentSessionId = session.sessionId;

    const steps = this.planner.customizePlan(projectId, options || {});

    session.taskPlan = steps;
    const progress = this.planner.getProgress(steps, session.sessionId);
    return { sessionId: session.sessionId, progress };
  }

  async continueAnalysis(sessionId: string): Promise<AnalysisReport> {
    const session = this.memory.getSession(sessionId);
    if (!session) throw new Error('会话不存在');

    const steps = session.taskPlan;
    const executedSteps = await this.scheduler.executePipeline(steps);

    const parseStep = executedSteps.find((s) => s.name === '参数提取' && s.status === 'completed');
    let technicalParams = [];
    if (parseStep?.outputs?.parsedContent) {
      const pc = parseStep.outputs.parsedContent as { technicalParams: Array<Record<string, unknown>> };
      technicalParams = pc.technicalParams;
    }

    const comparisonStep = executedSteps.find((s) => s.name === '符合性比对');
    let comparisons: ComparisonResult[] = [];
    let deviationTable: DeviationTableEntry[] = [];
    if (comparisonStep?.outputs?.comparisons) {
      comparisons = comparisonStep.outputs.comparisons as unknown as ComparisonResult[];
      deviationTable = (comparisonStep.outputs.deviationTable as unknown as DeviationTableEntry[]) || [];
    }

    const scoreStep = executedSteps.find((s) => s.name === '得分估算');
    let scoreResults: ScoreResult[] = [];
    let totalScore = 0;
    let maxPossibleScore = 100;
    let scoreRate = 0;
    if (scoreStep?.outputs?.scores) {
      scoreResults = scoreStep.outputs.scores as unknown as ScoreResult[];
      totalScore = (scoreStep.outputs.totalScore as number) || 0;
      maxPossibleScore = (scoreStep.outputs.maxPossibleScore as number) || 100;
      scoreRate = (scoreStep.outputs.scoreRate as number) || 0;
    }

    let riskData: { risks: RiskItem[]; fatalRisks: RiskItem[]; riskSummary: string } = {
      risks: [], fatalRisks: [], riskSummary: '',
    };
    const riskStep = executedSteps.find((s) => s.name === '风险分析');
    if (riskStep?.outputs) {
      riskData = riskStep.outputs as unknown as typeof riskData;
    }

    let kbRefs: KnowledgeBaseRef[] = [];
    const kbStep = executedSteps.find((s) => s.name === '知识库联动校验');
    if (kbStep?.outputs?.results) {
      kbRefs = kbStep.outputs.results as unknown as KnowledgeBaseRef[];
    }

    const reportInput = {
      projectName: session.documents[0]?.fileName || '投标分析项目',
      comparisonResults: comparisons,
      scoreResults,
      riskAnalysis: riskData,
      knowledgeBaseRefs: kbRefs,
      deviationTable,
      totalScore,
      maxPossibleScore,
      scoreRate,
      outputDir: './data/reports',
    };

    const reportResult = await generate(reportInput as unknown as Record<string, unknown>);

    return reportResult.report as unknown as AnalysisReport;
  }

  async runFullAnalysis(
    projectName: string,
    documentInput: { filePath?: string; rawText?: string; fileName?: string; fileType?: string },
    options?: {
      onlyQualifications?: boolean;
      focusPerformance?: boolean;
      onlyFatalRisks?: boolean;
      skipScoring?: boolean;
    }
  ): Promise<{
    report: AnalysisReport;
    markdownContent: string;
    outputPath?: string;
    progress: AnalysisProgress;
  }> {
    const { sessionId, progress: initialProgress } = await this.startAnalysis(
      projectName,
      documentInput,
      options
    );

    const report = await this.continueAnalysis(sessionId);

    const session = this.memory.getSession(sessionId);
    const finalProgress = session
      ? this.planner.getProgress(session.taskPlan, sessionId)
      : initialProgress;

    this.memory.saveLongTermMemory();

    return {
      report,
      markdownContent: '', // Generated during report generation
      progress: finalProgress,
    };
  }

  getUserCorrectionInput(sessionId: string, paramId: string, correctedValue: string, reason: string) {
    const session = this.memory.getSession(sessionId);
    if (!session) throw new Error('会话不存在');

    const originalValue = session.comparisonCache
      .find((c) => c.paramId === paramId)?.tenderParam.requirement || '';

    this.memory.addUserCorrection(sessionId, {
      timestamp: new Date().toISOString(),
      paramId,
      originalValue,
      correctedValue,
      reason,
    });

    this.memory.invalidateDownstreamCache(sessionId, '符合性比对');
  }

  getProgress(sessionId: string): AnalysisProgress {
    const session = this.memory.getSession(sessionId);
    if (!session) throw new Error('会话不存在');
    return this.planner.getProgress(session.taskPlan, sessionId);
  }

  getPendingInteractions() {
    return this.errorHandler.getPendingInteractions();
  }

  resolveInteraction(index: number, response: string) {
    this.errorHandler.resolveInteraction(index, response);
  }

  getErrorLog() {
    return this.errorHandler.getErrorLog();
  }

  getMemorySystem(): MemorySystem {
    return this.memory;
  }

  async cleanup() {
    this.memory.cleanExpiredSessions();
    this.memory.saveLongTermMemory();
  }
}

export const createAgent = (longTermMemoryPath?: string) => new BidAnalysisAgent(longTermMemoryPath);

export default BidAnalysisAgent;
