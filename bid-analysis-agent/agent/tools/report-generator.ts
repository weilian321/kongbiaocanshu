import {
  AnalysisReport,
  DecisionLevel,
  DeviationTableEntry,
  OptimizationSuggestion,
  ComparisonResult,
  ScoreResult,
  RiskItem,
  KnowledgeBaseRef,
} from '../types/index.js';
import { v4 as uuidv4 } from 'uuid';
import { writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';

interface GenerateInput {
  projectName: string;
  comparisonResults: ComparisonResult[];
  scoreResults: ScoreResult[];
  riskAnalysis: { risks: RiskItem[]; fatalRisks: RiskItem[]; riskSummary: string };
  knowledgeBaseRefs: KnowledgeBaseRef[];
  deviationTable: DeviationTableEntry[];
  totalScore: number;
  maxPossibleScore: number;
  scoreRate: number;
  outputDir?: string;
}

export async function generate(inputs: Record<string, unknown>): Promise<{
  report: AnalysisReport;
  markdownContent: string;
  outputPath?: string;
}> {
  const input = inputs as unknown as GenerateInput;

  const decision = makeDecision(input);
  const advantages = extractAdvantages(input.comparisonResults || []);
  const optimizationSuggestions = generateOptimizations(input);

  const report: AnalysisReport = {
    id: uuidv4(),
    projectName: input.projectName || '投标分析项目',
    generateTime: new Date().toISOString(),
    decisionLevel: decision,
    totalScore: input.totalScore || 0,
    maxPossibleScore: input.maxPossibleScore || 100,
    scoreRate: input.scoreRate || 0,
    advantages,
    risks: input.riskAnalysis?.risks || [],
    scoreResults: input.scoreResults || [],
    comparisonResults: input.comparisonResults || [],
    deviationTable: input.deviationTable || [],
    optimizationSuggestions,
    knowledgeBaseRefs: input.knowledgeBaseRefs || [],
  };

  const markdownContent = buildMarkdownReport(report);

  let outputPath: string | undefined;
  if (input.outputDir) {
    if (!existsSync(input.outputDir)) {
      mkdirSync(input.outputDir, { recursive: true });
    }
    const path = join(input.outputDir, `${report.id}.md`);
    writeFileSync(path, markdownContent, 'utf-8');
    outputPath = path;
  }

  return { report, markdownContent, outputPath };
}

function makeDecision(input: GenerateInput): DecisionLevel {
  const fatalRisks = input.riskAnalysis?.fatalRisks || [];
  if (fatalRisks.length > 0) return 'not_recommend';

  const scoreRate = input.scoreRate || 0;
  if (scoreRate >= 80) return 'recommend';
  if (scoreRate >= 60) return 'cautious';
  return 'not_recommend';
}

function extractAdvantages(comparisons: ComparisonResult[]): string[] {
  const advantages: string[] = [];
  const positive = comparisons.filter((c) => c.deviationType === 'positive');
  if (positive.length > 0) {
    advantages.push(`共${positive.length}项技术参数正偏离，具有技术优势`);
    const topDeviations = positive.slice(0, 3);
    for (const comp of topDeviations) {
      advantages.push(`${comp.tenderParam.name}: ${comp.deviationExplanation}`);
    }
  }
  const matched = comparisons.filter((c) => c.deviationType === 'none');
  if (matched.length > 0) {
    advantages.push(`${matched.length}项参数完全满足招标要求`);
  }
  return advantages;
}

function generateOptimizations(input: GenerateInput): OptimizationSuggestion[] {
  const suggestions: OptimizationSuggestion[] = [];
  const comparisons = input.comparisonResults || [];

  const negativeParams = comparisons.filter((c) => c.deviationType === 'negative');
  if (negativeParams.length > 0) {
    suggestions.push({
      category: 'param',
      priority: 'high',
      content: `针对${negativeParams.length}项负偏离参数调整产品选型或优化技术方案`,
      expectedScoreGain: negativeParams.length * 2,
      relatedParams: negativeParams.map((c) => c.paramId),
    });
  }

  const unconfirmed = comparisons.filter((c) => c.deviationType === 'unconfirmed');
  if (unconfirmed.length > 0) {
    suggestions.push({
      category: 'material',
      priority: 'medium',
      content: `补充${unconfirmed.length}条待确认参数的产品证明材料`,
      expectedScoreGain: Math.min(unconfirmed.length, 5),
      relatedParams: unconfirmed.map((c) => c.paramId),
    });
  }

  const kbRefs = input.knowledgeBaseRefs || [];
  if (kbRefs.length > 0) {
    suggestions.push({
      category: 'material',
      priority: 'medium',
      content: `引用${kbRefs.length}条知识库合规词条作为投标响应佐证`,
      expectedScoreGain: 3,
      relatedParams: [],
    });
  }

  const scoreRate = input.scoreRate || 0;
  if (scoreRate < 70) {
    suggestions.push({
      category: 'clarification',
      priority: 'high',
      content: `整体得分率(${scoreRate.toFixed(1)}%)偏低，建议在招标答疑环节争取有利澄清`,
      expectedScoreGain: 5,
      relatedParams: [],
    });
  }

  suggestions.push({
    category: 'risk_mitigation',
    priority: 'high',
    content: '逐条确认资格门槛要求的企业满足情况，准备全套资质证明材料',
    expectedScoreGain: 0,
    relatedParams: [],
  });

  return suggestions;
}

function buildMarkdownReport(report: AnalysisReport): string {
  const decisionMap: Record<DecisionLevel, string> = {
    recommend: '建议投标',
    cautious: '谨慎投标',
    not_recommend: '不建议投标',
  };

  const lines: string[] = [
    `# 投标参数智能分析报告`,
    ``,
    `## 项目信息`,
    `- **项目名称**: ${report.projectName}`,
    `- **分析时间**: ${report.generateTime}`,
    `- **投标决策**: **${decisionMap[report.decisionLevel]}**`,
    `- **技术得分**: ${report.totalScore}/${report.maxPossibleScore} (${report.scoreRate.toFixed(1)}%)`,
    ``,
    `## 一、投标决策建议`,
    ``,
    `综合分析结论: ${decisionMap[report.decisionLevel]}`,
  ];

  if (report.decisionLevel === 'recommend') {
    lines.push(``, `项目技术匹配度高，建议积极投标。重点关注得分优化项，进一步提升竞争力。`);
  } else if (report.decisionLevel === 'cautious') {
    lines.push(``, `存在部分风险点，建议在投标前完成风险项整改后参与投标。`);
  } else {
    lines.push(``, `存在废标级风险或得分率显著偏低，建议评估风险后再决定是否投标。`);
  }

  lines.push(``, `## 二、技术得分明细`);
  lines.push(``, `| 评分项 | 满分 | 实际得分 | 扣分原因 | 可优化 |`);
  lines.push(`|--------|------|----------|----------|--------|`);
  for (const score of report.scoreResults) {
    lines.push(`| ${score.ruleName} | ${score.maxScore} | ${score.actualScore} | ${score.deductionReason} | ${score.optimizable ? '是' : '否'} |`);
  }

  lines.push(``, `## 三、参数偏离表`);
  lines.push(``, `| 参数名称 | 招标要求 | 投标响应 | 偏离类型 | 偏离说明 | 佐证材料 |`);
  lines.push(`|----------|----------|----------|----------|----------|----------|`);
  for (const entry of report.deviationTable) {
    const deviationMap: Record<string, string> = {
      positive: '正偏离',
      none: '无偏离',
      negative: '负偏离',
      unconfirmed: '待确认',
    };
    lines.push(`| ${entry.paramName} | ${entry.tenderRequirement} | ${entry.bidResponse} | ${deviationMap[entry.deviationType]} | ${entry.deviationExplanation} | ${entry.proofMaterialIndex} |`);
  }

  lines.push(``, `## 四、风险清单`);
  if (report.risks.length === 0) {
    lines.push(``, `未发现重大风险。`);
  } else {
    for (const risk of report.risks) {
      const levelMap = { critical: '废标级', high: '高危', medium: '中危', low: '低危' };
      lines.push(`- **[${levelMap[risk.level]}]** ${risk.description}`);
      lines.push(`  - 建议: ${risk.suggestion}`);
    }
  }

  lines.push(``, `## 五、项目优势`, ``);
  for (const adv of report.advantages) {
    lines.push(`- ${adv}`);
  }

  lines.push(``, `## 六、优化建议`, ``);
  for (const sug of report.optimizationSuggestions) {
    const catMap: Record<string, string> = {
      param: '参数优化',
      material: '材料补充',
      clarification: '答疑澄清',
      pricing: '报价策略',
      risk_mitigation: '风险规避',
    };
    const priorityMap = { high: '高优先', medium: '中优先', low: '低优先' };
    lines.push(`- **[${catMap[sug.category]}] [${priorityMap[sug.priority]}]** ${sug.content}`);
    if (sug.expectedScoreGain > 0) {
      lines.push(`  - 预计可提升 ${sug.expectedScoreGain} 分`);
    }
  }

  if (report.knowledgeBaseRefs.length > 0) {
    lines.push(``, `## 七、知识库合规佐证`, ``);
    for (const ref of report.knowledgeBaseRefs) {
      lines.push(`- [${ref.source}] ${ref.entryTitle} (匹配度: ${(ref.matchScore * 100).toFixed(1)}%)`);
    }
  }

  lines.push(``, `---`, `*本报告由投标参数智能分析智能体自动生成，仅供参考*`);

  return lines.join('\n');
}

export default { generate };
