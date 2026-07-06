import { ComparisonResult, RiskItem, RiskLevel, QualificationThreshold, SubstantialClause } from '../types/index.js';
import { v4 as uuidv4 } from 'uuid';

interface AnalyzeInput {
  comparisonResults: ComparisonResult[];
  qualificationThresholds?: QualificationThreshold[];
  substantialClauses?: SubstantialClause[];
  scoreResults?: { actualScore: number; maxScore: number; ruleName: string }[];
  knowledgeBaseRefs?: { entryId: string; entryTitle: string }[];
  totalScore?: number;
  maxPossibleScore?: number;
}

export async function analyze(inputs: Record<string, unknown>): Promise<{
  risks: RiskItem[];
  fatalRisks: RiskItem[];
  scoreRisks: RiskItem[];
  qualificationRisks: RiskItem[];
  complianceRisks: RiskItem[];
  infoGaps: RiskItem[];
  riskSummary: string;
}> {
  const input = inputs as unknown as AnalyzeInput;
  const risks: RiskItem[] = [];

  risks.push(...analyzeSubstantialDeviations(input.comparisonResults || []));
  risks.push(...analyzeScoreWeaknesses(input));
  risks.push(...analyzeQualificationGaps(input));
  risks.push(...analyzeCompliance(input));
  risks.push(...analyzeInfoGaps(input.comparisonResults || []));

  return {
    risks,
    fatalRisks: risks.filter((r) => r.isFatal),
    scoreRisks: risks.filter((r) => r.type === 'score_weakness'),
    qualificationRisks: risks.filter((r) => r.type === 'qualification_gap'),
    complianceRisks: risks.filter((r) => r.type === 'compliance_risk'),
    infoGaps: risks.filter((r) => r.type === 'info_missing'),
    riskSummary: generateRiskSummary(risks),
  };
}

function analyzeSubstantialDeviations(comparisons: ComparisonResult[]): RiskItem[] {
  const risks: RiskItem[] = [];
  for (const comp of comparisons) {
    if (comp.tenderParam.isSubstantial && comp.deviationType === 'negative') {
      risks.push({
        id: uuidv4(),
        type: 'substantial_deviation',
        level: 'critical',
        description: `实质性条款"${comp.tenderParam.name}"负偏离：${comp.deviationExplanation}`,
        relatedParams: [comp.paramId],
        suggestion: '该条款为废标级风险，必须调整产品方案或澄清响应',
        isFatal: true,
      });
    }
    if (comp.tenderParam.isSubstantial && comp.deviationType === 'unconfirmed') {
      risks.push({
        id: uuidv4(),
        type: 'substantial_deviation',
        level: 'high',
        description: `实质性条款"${comp.tenderParam.name}"符合性无法确认，需人工核实`,
        relatedParams: [comp.paramId],
        suggestion: '尽快确认产品参数，如不满足则构成废标风险',
        isFatal: false,
      });
    }
  }
  return risks;
}

function analyzeScoreWeaknesses(input: AnalyzeInput): RiskItem[] {
  const risks: RiskItem[] = [];
  const scores = input.scoreResults || [];
  const comparisons = input.comparisonResults || [];

  const negativeComparisons = comparisons.filter((c) => c.deviationType === 'negative');
  for (const comp of negativeComparisons.filter((c) => !c.tenderParam.isSubstantial)) {
    risks.push({
      id: uuidv4(),
      type: 'score_weakness',
      level: comp.riskLevel,
      description: `参数"${comp.tenderParam.name}"负偏离，可能导致扣分`,
      relatedParams: [comp.paramId],
      suggestion: '评估是否可调整产品选型或提供替代方案',
      isFatal: false,
    });
  }

  const totalScore = input.totalScore ?? 0;
  const maxScore = input.maxPossibleScore ?? 100;
  const scoreRate = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
  if (scoreRate < 60 && scoreRate > 0) {
    risks.push({
      id: uuidv4(),
      type: 'score_weakness',
      level: 'high',
      description: `技术得分率仅${scoreRate.toFixed(1)}%，显著偏低，投标竞争力不足`,
      relatedParams: [],
      suggestion: '全面优化产品选型，补充佐证材料，力争提升得分至70%以上',
      isFatal: false,
    });
  }

  return risks;
}

function analyzeQualificationGaps(input: AnalyzeInput): RiskItem[] {
  const risks: RiskItem[] = [];
  const qualifications = input.qualificationThresholds || [];

  for (const qual of qualifications) {
    if (qual.isMandatory) {
      risks.push({
        id: uuidv4(),
        type: 'qualification_gap',
        level: qual.isMandatory ? 'critical' : 'medium',
        description: `资格门槛: ${qual.name}(${qual.requirement})，需确认企业资质满足情况`,
        relatedParams: qual.paramLinks,
        suggestion: `准备${qual.name}相关证明材料`,
        isFatal: qual.isMandatory,
      });
    }
  }

  return risks;
}

function analyzeCompliance(input: AnalyzeInput): RiskItem[] {
  const risks: RiskItem[] = [];
  const kbRefs = input.knowledgeBaseRefs || [];

  if (kbRefs.length === 0) {
    risks.push({
      id: uuidv4(),
      type: 'compliance_risk',
      level: 'medium',
      description: '知识库未检索到相关合规参考信息，投标响应合规性支撑不足',
      relatedParams: [],
      suggestion: '手工查阅公司知识库，补充合规佐证材料',
      isFatal: false,
    });
  }

  return risks;
}

function analyzeInfoGaps(comparisons: ComparisonResult[]): RiskItem[] {
  const risks: RiskItem[] = [];
  const unconfirmed = comparisons.filter((c) => c.deviationType === 'unconfirmed');

  if (unconfirmed.length > 0) {
    risks.push({
      id: uuidv4(),
      type: 'info_missing',
      level: unconfirmed.length > 5 ? 'high' : 'medium',
      description: `共${unconfirmed.length}条参数符合性待确认，可能影响分析准确性`,
      relatedParams: unconfirmed.map((c) => c.paramId),
      suggestion: '逐条确认待定参数对应关系，或补充产品参数库数据',
      isFatal: false,
    });
  }

  return risks;
}

function generateRiskSummary(risks: RiskItem[]): string {
  if (risks.length === 0) return '未发现重大风险';

  const fatal = risks.filter((r) => r.isFatal);
  const critical = risks.filter((r) => r.level === 'critical');
  const high = risks.filter((r) => r.level === 'high');

  const lines: string[] = [];
  if (fatal.length > 0) {
    lines.push(`废标级风险${fatal.length}项: ${fatal.map((r) => r.description).join('; ')}`);
  }
  if (critical.length > 0) {
    lines.push(`高危风险${critical.length}项`);
  }
  if (high.length > 0) {
    lines.push(`中高风险${high.length}项`);
  }
  lines.push(`共识别${risks.length}项风险`);

  return lines.join('\n');
}

export default { analyze };
