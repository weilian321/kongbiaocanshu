export interface BidDocument {
  id: string;
  fileName: string;
  fileType: 'pdf' | 'docx' | 'txt' | 'image';
  uploadTime: string;
  pageCount: number;
  parsedContent: ParsedContent | null;
  parseStatus: 'pending' | 'parsing' | 'completed' | 'failed';
  parseError?: string;
}

export interface ParsedContent {
  technicalParams: TechnicalParam[];
  scoringRules: ScoringRule[];
  qualificationThresholds: QualificationThreshold[];
  substantialClauses: SubstantialClause[];
  rawText: string;
  tables: ParsedTable[];
}

export interface TechnicalParam {
  id: string;
  name: string;
  requirement: string;
  unit: string;
  paramType: ParamType;
  isSubstantial: boolean;
  clauseLocation: string;
  scoringRelation: string | null;
  parentId: string | null;
  children: TechnicalParam[];
}

export type ParamType = 'numeric_range' | 'enum' | 'boolean' | 'functional' | 'qualification';

export interface ScoringRule {
  id: string;
  name: string;
  maxScore: number;
  scoringType: ScoringType;
  ruleParams: Record<string, unknown>;
  relatedParams: string[];
  description: string;
}

export type ScoringType = 'quantitative' | 'qualitative' | 'bonus' | 'deduction' | 'veto';

export interface QualificationThreshold {
  id: string;
  name: string;
  requirement: string;
  threshold: string;
  isMandatory: boolean;
  paramLinks: string[];
}

export interface SubstantialClause {
  id: string;
  content: string;
  location: string;
  relatedParams: string[];
  riskLevel: RiskLevel;
}

export type RiskLevel = 'critical' | 'high' | 'medium' | 'low';

export interface ParsedTable {
  id: string;
  title: string;
  headers: string[];
  rows: string[][];
  location: string;
}

export interface ProductParam {
  id: string;
  productLine: string;
  productModel: string;
  paramName: string;
  nominalValue: string;
  acceptableRange: string;
  complianceThreshold: string;
  proofMaterialIndex: string;
  deviationType: DeviationType;
  applicableScenarios: string[];
  version: string;
  effectiveDate: string;
  expireDate: string | null;
}

export type DeviationType = 'positive' | 'none' | 'negative' | 'unconfirmed';

export interface ComparisonResult {
  paramId: string;
  tenderParam: TechnicalParam;
  productParams: ProductParam[];
  matchScore: number;
  deviationType: DeviationType;
  deviationExplanation: string;
  riskLevel: RiskLevel;
  relatedScoringRules: string[];
  knowledgeBaseRefs: string[];
}

export interface ScoreResult {
  ruleId: string;
  ruleName: string;
  maxScore: number;
  actualScore: number;
  deductionReason: string;
  relatedParams: string[];
  relatedComparisons: string[];
  knowledgeBaseSupport: string[];
  optimizable: boolean;
  optimizationSuggestion: string;
}

export interface RiskItem {
  id: string;
  type: 'substantial_deviation' | 'score_weakness' | 'qualification_gap' | 'compliance_risk' | 'info_missing';
  level: RiskLevel;
  description: string;
  relatedParams: string[];
  suggestion: string;
  isFatal: boolean;
}

export interface AnalysisReport {
  id: string;
  projectName: string;
  generateTime: string;
  decisionLevel: DecisionLevel;
  totalScore: number;
  maxPossibleScore: number;
  scoreRate: number;
  advantages: string[];
  risks: RiskItem[];
  scoreResults: ScoreResult[];
  comparisonResults: ComparisonResult[];
  deviationTable: DeviationTableEntry[];
  optimizationSuggestions: OptimizationSuggestion[];
  knowledgeBaseRefs: KnowledgeBaseRef[];
}

export type DecisionLevel = 'recommend' | 'cautious' | 'not_recommend';

export interface DeviationTableEntry {
  paramName: string;
  tenderRequirement: string;
  bidResponse: string;
  deviationType: DeviationType;
  deviationExplanation: string;
  proofMaterialIndex: string;
  knowledgeBaseRef: string;
  notes: string;
}

export interface OptimizationSuggestion {
  category: 'param' | 'material' | 'clarification' | 'pricing' | 'risk_mitigation';
  priority: 'high' | 'medium' | 'low';
  content: string;
  expectedScoreGain: number;
  relatedParams: string[];
}

export interface KnowledgeBaseRef {
  id: string;
  entryId: string;
  entryTitle: string;
  matchScore: number;
  relevance: string;
  content: string;
  source: string;
}

export interface KnowledgeBaseConfig {
  apiEndpoint: string;
  apiKey: string;
  timeout: number;
  retryCount: number;
  retryDelay: number;
  maxRequestRate: number;
}

export interface TaskStep {
  id: string;
  name: string;
  tool: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
  inputs: Record<string, unknown>;
  outputs: Record<string, unknown> | null;
  error: string | null;
  dependencies: string[];
  startTime: string | null;
  endTime: string | null;
  retryCount: number;
}

export interface SessionMemory {
  sessionId: string;
  projectId: string;
  documents: BidDocument[];
  parsedContent: ParsedContent | null;
  comparisonCache: ComparisonResult[];
  scoreCache: ScoreResult[];
  riskCache: RiskItem[];
  userCorrections: UserCorrection[];
  knowledgeBaseCalls: KnowledgeBaseCallRecord[];
  taskPlan: TaskStep[];
}

export interface UserCorrection {
  timestamp: string;
  paramId: string;
  originalValue: string;
  correctedValue: string;
  reason: string;
}

export interface KnowledgeBaseCallRecord {
  timestamp: string;
  endpoint: string;
  query: string;
  resultCount: number;
  status: 'success' | 'failed';
  error?: string;
}

export interface LongTermMemory {
  historicalProjects: HistoricalProject[];
  correctionPatterns: CorrectionPattern[];
  frequentProducts: FrequentProduct[];
  paramMappingRules: ParamMappingRule[];
  highFreqKBEntries: HighFreqKBEntry[];
}

export interface HistoricalProject {
  projectId: string;
  projectName: string;
  analysisDate: string;
  productModels: string[];
  keyMatches: Record<string, string>;
  finalScore: number;
  decision: DecisionLevel;
}

export interface CorrectionPattern {
  paramName: string;
  pattern: string;
  correctionCount: number;
  lastCorrection: string;
}

export interface FrequentProduct {
  productModel: string;
  useCount: number;
  lastUsed: string;
}

export interface ParamMappingRule {
  tenderParamPattern: string;
  productParamName: string;
  confidence: number;
  createdAt: string;
}

export interface HighFreqKBEntry {
  entryId: string;
  entryTitle: string;
  queryCount: number;
  lastQueried: string;
}

export interface AnalysisProgress {
  sessionId: string;
  currentStep: string;
  completedSteps: number;
  totalSteps: number;
  percentage: number;
  warnings: string[];
  message: string;
}
