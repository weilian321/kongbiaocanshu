import { TechnicalParam, ProductParam, ComparisonResult, DeviationTableEntry, DeviationType } from '../types/index.js';
import { v4 as uuidv4 } from 'uuid';

interface CompareInput {
  technicalParams: TechnicalParam[];
  productParams?: ProductParam[];
  knowledgeBaseRefs?: { entryId: string; entryTitle: string }[];
  matchThreshold?: number;
}

export async function compare(inputs: Record<string, unknown>): Promise<{
  comparisons: ComparisonResult[];
  deviationTable: DeviationTableEntry[];
  matchRate: number;
}> {
  const input = inputs as unknown as CompareInput;
  const tenderParams = input.technicalParams || [];
  const productParams = input.productParams || generateMockProductParams();
  const threshold = input.matchThreshold || 0.6;

  const comparisons: ComparisonResult[] = [];
  const deviationTable: DeviationTableEntry[] = [];

  for (const tender of tenderParams) {
    const bestMatch = findBestMatch(tender, productParams, threshold);
    comparisons.push(bestMatch);
    deviationTable.push(buildDeviationEntry(tender, bestMatch));
  }

  const matched = comparisons.filter((c) => c.deviationType !== 'unconfirmed').length;
  const matchRate = tenderParams.length > 0 ? matched / tenderParams.length : 0;

  return { comparisons, deviationTable, matchRate };
}

function findBestMatch(
  tender: TechnicalParam,
  products: ProductParam[],
  threshold: number
): ComparisonResult {
  let bestScore = 0;
  let bestProduct: ProductParam | undefined;

  for (const product of products) {
    const score = calculateSimilarity(tender.name, product.paramName);
    if (score > bestScore) {
      bestScore = score;
      bestProduct = product;
    }
  }

  if (!bestProduct || bestScore < threshold) {
    return {
      paramId: tender.id,
      tenderParam: tender,
      productParams: [],
      matchScore: bestScore,
      deviationType: 'unconfirmed',
      deviationExplanation: bestScore < threshold ? `未找到匹配产品参数(相似度:${(bestScore * 100).toFixed(1)}%)` : '产品参数缺失',
      riskLevel: tender.isSubstantial ? 'critical' : 'medium',
      relatedScoringRules: tender.scoringRelation ? [tender.scoringRelation] : [],
      knowledgeBaseRefs: [],
    };
  }

  const deviationType = determineDeviation(tender, bestProduct);

  return {
    paramId: tender.id,
    tenderParam: tender,
    productParams: [bestProduct],
    matchScore: bestScore,
    deviationType,
    deviationExplanation: generateDeviationExplanation(tender, bestProduct, deviationType),
    riskLevel: getRiskLevel(tender, deviationType),
    relatedScoringRules: tender.scoringRelation ? [tender.scoringRelation] : [],
    knowledgeBaseRefs: [],
  };
}

function calculateSimilarity(a: string, b: string): number {
  const normalize = (s: string) => s.toLowerCase().replace(/[（）()\s\-_]/g, '');
  const na = normalize(a);
  const nb = normalize(b);

  if (na === nb) return 1.0;
  if (na.includes(nb) || nb.includes(na)) return 0.85;

  const setA = new Set(na.split(''));
  const setB = new Set(nb.split(''));
  const intersection = new Set([...setA].filter((x) => setB.has(x)));
  const union = new Set([...setA, ...setB]);
  return intersection.size / union.size;
}

function determineDeviation(tender: TechnicalParam, product: ProductParam): DeviationType {
  const tenderReq = tender.requirement;
  const prodValue = product.nominalValue;

  if (tender.paramType === 'numeric_range') {
    const tenderNum = extractNumber(tenderReq);
    const prodNum = extractNumber(prodValue);
    if (prodNum === null || tenderNum === null) return 'unconfirmed';
    if (tenderReq.includes('≥') || tenderReq.includes('>')) {
      return prodNum > tenderNum ? 'positive' : prodNum >= tenderNum ? 'none' : 'negative';
    }
    return prodNum >= tenderNum ? 'none' : 'negative';
  }

  if (tender.paramType === 'boolean') {
    const positiveWords = ['是', '支持', '具备', '满足'];
    const hasPositive = positiveWords.some((w) => prodValue.includes(w));
    return hasPositive ? 'none' : 'negative';
  }

  if (tender.paramType === 'qualification') {
    return prodValue.includes('具备') || prodValue.includes('认证') ? 'none' : 'unconfirmed';
  }

  return 'none';
}

function extractNumber(s: string): number | null {
  const match = s.match(/(\d+\.?\d*)/);
  return match ? parseFloat(match[1]) : null;
}

function generateDeviationExplanation(
  tender: TechnicalParam,
  product: ProductParam,
  deviation: DeviationType
): string {
  switch (deviation) {
    case 'positive':
      return `产品参数(${product.nominalValue})优于招标要求(${tender.requirement})，正偏离`;
    case 'none':
      return `产品参数(${product.nominalValue})满足招标要求(${tender.requirement})`;
    case 'negative':
      return `产品参数(${product.nominalValue})不满足招标要求(${tender.requirement})，负偏离`;
    default:
      return '无法自动判定符合性';
  }
}

function getRiskLevel(tender: TechnicalParam, deviation: DeviationType): ComparisonResult['riskLevel'] {
  if (tender.isSubstantial && deviation === 'negative') return 'critical';
  if (tender.isSubstantial && deviation === 'unconfirmed') return 'high';
  if (deviation === 'negative') return 'medium';
  return 'low';
}

function buildDeviationEntry(
  tender: TechnicalParam,
  comparison: ComparisonResult
): DeviationTableEntry {
  const product = comparison.productParams[0];
  return {
    paramName: tender.name,
    tenderRequirement: tender.requirement,
    bidResponse: product?.nominalValue ?? '待确认',
    deviationType: comparison.deviationType,
    deviationExplanation: comparison.deviationExplanation,
    proofMaterialIndex: product?.proofMaterialIndex ?? '待补充',
    knowledgeBaseRef: comparison.knowledgeBaseRefs.join('; ') || '无',
    notes: tender.isSubstantial ? '实质性条款' : '',
  };
}

function generateMockProductParams(): ProductParam[] {
  return [
    { id: uuidv4(), productLine: '服务器', productModel: 'SR-6680', paramName: 'CPU核心数', nominalValue: '32核', acceptableRange: '16-64核', complianceThreshold: '≥16核', proofMaterialIndex: '产品规格书P3', deviationType: 'positive', applicableScenarios: ['通用计算', '数据中心'], version: 'v2.1', effectiveDate: '2024-01-01', expireDate: null },
    { id: uuidv4(), productLine: '服务器', productModel: 'SR-6680', paramName: '内存容量', nominalValue: '128GB', acceptableRange: '64-512GB', complianceThreshold: '≥64GB', proofMaterialIndex: '产品规格书P4', deviationType: 'positive', applicableScenarios: ['通用计算'], version: 'v2.1', effectiveDate: '2024-01-01', expireDate: null },
    { id: uuidv4(), productLine: '服务器', productModel: 'SR-6680', paramName: '存储容量', nominalValue: '4TB SSD', acceptableRange: '2-16TB', complianceThreshold: '≥2TB', proofMaterialIndex: '产品规格书P5', deviationType: 'positive', applicableScenarios: ['数据中心'], version: 'v2.1', effectiveDate: '2024-01-01', expireDate: null },
    { id: uuidv4(), productLine: '服务器', productModel: 'SR-6680', paramName: '网络接口', nominalValue: '万兆光口*4', acceptableRange: '千兆/万兆', complianceThreshold: '万兆光口*2', proofMaterialIndex: '产品规格书P6', deviationType: 'none', applicableScenarios: ['通用计算'], version: 'v2.1', effectiveDate: '2024-01-01', expireDate: null },
    { id: uuidv4(), productLine: '服务器', productModel: 'SR-6680', paramName: '操作系统支持', nominalValue: '支持Linux、Windows Server、VMware', acceptableRange: 'Linux/Windows/VMware', complianceThreshold: 'Linux/Windows', proofMaterialIndex: '产品规格书P8', deviationType: 'positive', applicableScenarios: ['通用计算'], version: 'v2.1', effectiveDate: '2024-01-01', expireDate: null },
    { id: uuidv4(), productLine: '服务器', productModel: 'SR-6680', paramName: '电源冗余', nominalValue: '支持1+1冗余', acceptableRange: '1+1冗余', complianceThreshold: '1+1冗余', proofMaterialIndex: '产品规格书P10', deviationType: 'none', applicableScenarios: ['通用计算'], version: 'v2.1', effectiveDate: '2024-01-01', expireDate: null },
    { id: uuidv4(), productLine: '服务器', productModel: 'SR-6680', paramName: '工作温度', nominalValue: '0℃~50℃', acceptableRange: '0-50℃', complianceThreshold: '0~45℃', proofMaterialIndex: '产品规格书P12', deviationType: 'positive', applicableScenarios: ['通用计算', '边缘计算'], version: 'v2.1', effectiveDate: '2024-01-01', expireDate: null },
    { id: uuidv4(), productLine: '服务器', productModel: 'SR-6680', paramName: '安全认证', nominalValue: '具备国家信息安全产品认证', acceptableRange: 'CCC/等保/国密', complianceThreshold: '国家信息安全产品认证', proofMaterialIndex: '认证证书编号:CERT-2024-001', deviationType: 'none', applicableScenarios: ['政企采购'], version: 'v2.1', effectiveDate: '2024-01-01', expireDate: '2027-01-01' },
  ];
}

export default { compare };
