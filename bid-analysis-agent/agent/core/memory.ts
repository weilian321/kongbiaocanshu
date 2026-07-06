import {
  SessionMemory,
  LongTermMemory,
  UserCorrection,
  KnowledgeBaseCallRecord,
  ComparisonResult,
  ScoreResult,
  RiskItem,
  CorrectionPattern,
  FrequentProduct,
  ParamMappingRule,
  HighFreqKBEntry,
  HistoricalProject,
  DecisionLevel,
} from '../types/index.js';
import { v4 as uuidv4 } from 'uuid';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';

export class MemorySystem {
  private shortTermStore: Map<string, SessionMemory> = new Map();
  private longTermStore: LongTermMemory;
  private longTermPath: string;
  private maxShortTermSessions: number = 50;

  constructor(longTermPath?: string) {
    this.longTermPath = longTermPath ?? './data/long-term-memory.json';
    this.longTermStore = this.loadLongTermMemory();
  }

  createSession(projectId: string, projectName: string): SessionMemory {
    const sessionId = uuidv4();
    const session: SessionMemory = {
      sessionId,
      projectId,
      documents: [],
      parsedContent: null,
      comparisonCache: [],
      scoreCache: [],
      riskCache: [],
      userCorrections: [],
      knowledgeBaseCalls: [],
      taskPlan: [],
    };

    if (this.shortTermStore.size >= this.maxShortTermSessions) {
      const oldestKey = this.shortTermStore.keys().next().value;
      if (oldestKey) this.shortTermStore.delete(oldestKey);
    }
    this.shortTermStore.set(sessionId, session);
    return session;
  }

  getSession(sessionId: string): SessionMemory | null {
    return this.shortTermStore.get(sessionId) ?? null;
  }

  addUserCorrection(sessionId: string, correction: UserCorrection): void {
    const session = this.shortTermStore.get(sessionId);
    if (!session) return;
    session.userCorrections.push(correction);
    this.recordCorrectionPattern(correction);
  }

  addKBRecord(sessionId: string, record: KnowledgeBaseCallRecord): void {
    const session = this.shortTermStore.get(sessionId);
    if (!session) return;
    session.knowledgeBaseCalls.push(record);
  }

  cacheComparisons(sessionId: string, results: ComparisonResult[]): void {
    const session = this.shortTermStore.get(sessionId);
    if (!session) return;
    session.comparisonCache = results;
  }

  cacheScores(sessionId: string, results: ScoreResult[]): void {
    const session = this.shortTermStore.get(sessionId);
    if (!session) return;
    session.scoreCache = results;
  }

  cacheRisks(sessionId: string, risks: RiskItem[]): void {
    const session = this.shortTermStore.get(sessionId);
    if (!session) return;
    session.riskCache = risks;
  }

  invalidateDownstreamCache(sessionId: string, fromStep: string): void {
    const session = this.shortTermStore.get(sessionId);
    if (!session) return;
    const stepOrder = ['参数提取', '产品匹配', '符合性比对', '得分估算', '风险分析'];
    const startIdx = stepOrder.indexOf(fromStep);
    if (startIdx === -1) return;
    for (let i = startIdx; i < stepOrder.length; i++) {
      switch (stepOrder[i]) {
        case '符合性比对':
          session.comparisonCache = [];
          break;
        case '得分估算':
          session.scoreCache = [];
          break;
        case '风险分析':
          session.riskCache = [];
          break;
      }
    }
  }

  private recordCorrectionPattern(correction: UserCorrection): void {
    const existing = this.longTermStore.correctionPatterns.find(
      (p) => p.paramName === correction.paramId
    );
    if (existing) {
      existing.correctionCount++;
      existing.lastCorrection = correction.timestamp;
    } else {
      this.longTermStore.correctionPatterns.push({
        paramName: correction.paramId,
        pattern: `${correction.originalValue} -> ${correction.correctedValue}`,
        correctionCount: 1,
        lastCorrection: correction.timestamp,
      });
    }
  }

  recordProductUsage(productModel: string): void {
    const existing = this.longTermStore.frequentProducts.find(
      (p) => p.productModel === productModel
    );
    if (existing) {
      existing.useCount++;
      existing.lastUsed = new Date().toISOString();
    } else {
      this.longTermStore.frequentProducts.push({
        productModel,
        useCount: 1,
        lastUsed: new Date().toISOString(),
      });
    }
  }

  addMappingRule(rule: ParamMappingRule): void {
    const existing = this.longTermStore.paramMappingRules.find(
      (r) => r.tenderParamPattern === rule.tenderParamPattern
    );
    if (existing) {
      existing.confidence = Math.max(existing.confidence, rule.confidence);
    } else {
      this.longTermStore.paramMappingRules.push(rule);
    }
  }

  recordKBEntry(entryId: string, entryTitle: string): void {
    const existing = this.longTermStore.highFreqKBEntries.find(
      (e) => e.entryId === entryId
    );
    if (existing) {
      existing.queryCount++;
      existing.lastQueried = new Date().toISOString();
    } else {
      this.longTermStore.highFreqKBEntries.push({
        entryId,
        entryTitle,
        queryCount: 1,
        lastQueried: new Date().toISOString(),
      });
    }
  }

  archiveProject(
    sessionId: string,
    projectName: string,
    productModels: string[],
    finalScore: number,
    decision: DecisionLevel
  ): void {
    const session = this.shortTermStore.get(sessionId);
    if (!session) return;

    const keyMatches: Record<string, string> = {};
    for (const comp of session.comparisonCache) {
      keyMatches[comp.paramId] = comp.productParams[0]?.paramName ?? '';
    }

    this.longTermStore.historicalProjects.push({
      projectId: session.projectId,
      projectName,
      analysisDate: new Date().toISOString(),
      productModels,
      keyMatches,
      finalScore,
      decision,
    });

    this.longTermStore.historicalProjects = this.longTermStore.historicalProjects.slice(-100);
    this.saveLongTermMemory();
  }

  findSimilarProjects(
    productModels: string[],
    paramNames: string[]
  ): HistoricalProject[] {
    return this.longTermStore.historicalProjects
      .filter((p) =>
        productModels.some((m) => p.productModels.includes(m)) ||
        paramNames.some((n) => Object.keys(p.keyMatches).includes(n))
      )
      .sort(
        (a, b) =>
          new Date(b.analysisDate).getTime() - new Date(a.analysisDate).getTime()
      );
  }

  getBestMapping(tenderParamName: string): string | null {
    const rules = this.longTermStore.paramMappingRules
      .filter((r) => {
        const regex = new RegExp(r.tenderParamPattern, 'i');
        return regex.test(tenderParamName);
      })
      .sort((a, b) => b.confidence - a.confidence);
    return rules[0]?.productParamName ?? null;
  }

  getFrequentKBEntries(limit: number = 10): HighFreqKBEntry[] {
    return this.longTermStore.highFreqKBEntries
      .sort((a, b) => b.queryCount - a.queryCount)
      .slice(0, limit);
  }

  saveLongTermMemory(): void {
    try {
      const dir = this.longTermPath.replace(/\/[^/]+$/, '');
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }
      writeFileSync(this.longTermPath, JSON.stringify(this.longTermStore, null, 2), 'utf-8');
    } catch {
      // 静默保存失败
    }
  }

  private loadLongTermMemory(): LongTermMemory {
    try {
      if (existsSync(this.longTermPath)) {
        const data = readFileSync(this.longTermPath, 'utf-8');
        return JSON.parse(data);
      }
    } catch {
      // 加载失败使用默认
    }
    return {
      historicalProjects: [],
      correctionPatterns: [],
      frequentProducts: [],
      paramMappingRules: [],
      highFreqKBEntries: [],
    };
  }

  getAllMappings(): ParamMappingRule[] {
    return [...this.longTermStore.paramMappingRules];
  }

  cleanExpiredSessions(maxAgeMinutes: number = 30): void {
    const now = Date.now();
    for (const [key, session] of this.shortTermStore.entries()) {
      const age = (now - new Date(session.documents[0]?.uploadTime ?? 0).getTime()) / 60000;
      if (age > maxAgeMinutes) {
        this.shortTermStore.delete(key);
      }
    }
  }
}
