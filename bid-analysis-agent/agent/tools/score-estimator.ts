import { ScoringRule, ComparisonResult, ScoreResult } from '../types/index.js';
import { v4 as uuidv4 } from 'uuid';

interface EstimateInput {
  scoringRules: ScoringRule[];
  comparisonResults: ComparisonResult[];
  knowledgeBaseRefs?: { entryId: string; entryTitle: string }[];
}

export async function estimate(inputs: Record<string, unknown>): Promise<{
  scores: ScoreResult[];
  totalScore: number;
  maxPossibleScore: number;
  scoreRate: number;
  optimizationTargets: ScoreResult[];
}> {
  const input = inputs as unknown as EstimateInput;
  const rules = input.scoringRules || [];
  const comparisons = input.comparisonResults || [];

  const scores: ScoreResult[] = [];

  for (const rule of rules) {
    const score = calculateRuleScore(rule, comparisons);
    scores.push(score);
  }

  const totalScore = scores.reduce((sum, s) => sum + s.actualScore, 0);
  const maxPossibleScore = rules.reduce((sum, r) => sum + r.maxScore, 0);
  const scoreRate = maxPossibleScore > 0 ? (totalScore / maxPossibleScore) * 100 : 0;

  const optimizationTargets = scores
    .filter((s) => s.optimizable && s.actualScore < s.maxScore)
    .sort((a, b) => (b.maxScore - b.actualScore) - (a.maxScore - a.actualScore));

  return { scores, totalScore, maxPossibleScore, scoreRate, optimizationTargets };
}

function calculateRuleScore(rule: ScoringRule, comparisons: ComparisonResult[]): ScoreResult {
  if (rule.scoringType === 'quantitative') {
    return calculateQuantitative(rule, comparisons);
  }
  if (rule.scoringType === 'qualitative') {
    return calculateQualitative(rule);
  }
  if (rule.scoringType === 'veto') {
    return calculateVeto(rule, comparisons);
  }
  return {
    ruleId: rule.id,
    ruleName: rule.name,
    maxScore: rule.maxScore,
    actualScore: rule.maxScore,
    deductionReason: '',
    relatedParams: rule.relatedParams,
    relatedComparisons: [],
    knowledgeBaseSupport: [],
    optimizable: false,
    optimizationSuggestion: '',
  };
}

function calculateQuantitative(rule: ScoringRule, comparisons: ComparisonResult[]): ScoreResult {
  const relatedComparisons = comparisons.filter((c) =>
    rule.relatedParams.some((p) => c.tenderParam.name.includes(p) || c.tenderParam.id === p)
  );

  if (relatedComparisons.length === 0) {
    return {
      ruleId: rule.id,
      ruleName: rule.name,
      maxScore: rule.maxScore,
      actualScore: Math.round(rule.maxScore * 0.7),
      deductionReason: '部分参数无匹配产品数据，按70%估算',
      relatedParams: rule.relatedParams,
      relatedComparisons: [],
      knowledgeBaseSupport: [],
      optimizable: true,
      optimizationSuggestion: '完善产品参数库数据，可提升得分准确性',
    };
  }

  const perDeviation = (rule.ruleParams?.perDeviation as number) || 0;
  const negativeCount = relatedComparisons.filter((c) => c.deviationType === 'negative').length;
  const unconfirmedCount = relatedComparisons.filter((c) => c.deviationType === 'unconfirmed').length;
  const deductions = negativeCount * perDeviation + unconfirmedCount * (perDeviation * 0.5);
  const actualScore = Math.max(0, rule.maxScore - deductions);

  const positiveCount = relatedComparisons.filter((c) => c.deviationType === 'positive').length;

  return {
    ruleId: rule.id,
    ruleName: rule.name,
    maxScore: rule.maxScore,
    actualScore: Math.round(actualScore),
    deductionReason: negativeCount > 0
      ? `${negativeCount}项负偏离，扣${negativeCount * perDeviation}分`
      : unconfirmedCount > 0
        ? `${unconfirmedCount}项待确认，预估扣${unconfirmedCount * perDeviation * 0.5}分`
        : '全部参数满足要求',
    relatedParams: rule.relatedParams,
    relatedComparisons: relatedComparisons.map((c) => c.paramId),
    knowledgeBaseSupport: [],
    optimizable: unconfirmedCount > 0,
    optimizationSuggestion: unconfirmedCount > 0
      ? `确认${unconfirmedCount}条待定参数后可提升得分`
      : positiveCount > 0
        ? `${positiveCount}项正偏离已获取技术优势`
        : '当前已是最优得分',
  };
}

function calculateQualitative(rule: ScoringRule): ScoreResult {
  const levels = (rule.ruleParams?.levels as Record<string, number>) || { '优': rule.maxScore, '良': Math.round(rule.maxScore * 0.7), '中': Math.round(rule.maxScore * 0.5), '差': Math.round(rule.maxScore * 0.3) };
  const defaultLevel = '良';
  const actualScore = levels[defaultLevel] ?? Math.round(rule.maxScore * 0.7);

  return {
    ruleId: rule.id,
    ruleName: rule.name,
    maxScore: rule.maxScore,
    actualScore,
    deductionReason: `${defaultLevel}等(综合评估)`,
    relatedParams: rule.relatedParams,
    relatedComparisons: [],
    knowledgeBaseSupport: [],
    optimizable: actualScore < rule.maxScore,
    optimizationSuggestion: actualScore < rule.maxScore
      ? `通过补充材料和优化方案可争取达"优"等，增加${rule.maxScore - actualScore}分`
      : '当前已取得最高等级',
  };
}

function calculateVeto(rule: ScoringRule, comparisons: ComparisonResult[]): ScoreResult {
  const relatedComparisons = comparisons.filter((c) =>
    rule.relatedParams.some((p) => c.tenderParam.name.includes(p))
  );
  const hasNegative = relatedComparisons.some((c) => c.deviationType === 'negative');
  return {
    ruleId: rule.id,
    ruleName: rule.name,
    maxScore: rule.maxScore,
    actualScore: hasNegative ? 0 : rule.maxScore,
    deductionReason: hasNegative ? '不满足实质性条款，一票否决' : '满足要求',
    relatedParams: rule.relatedParams,
    relatedComparisons: relatedComparisons.map((c) => c.paramId),
    knowledgeBaseSupport: [],
    optimizable: false,
    optimizationSuggestion: hasNegative ? '该条款为一票否决项，必须满足' : '',
  };
}

export default { estimate };
