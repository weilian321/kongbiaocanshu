import { KnowledgeBaseConfig, KnowledgeBaseRef, KnowledgeBaseCallRecord } from '../types/index.js';
import { v4 as uuidv4 } from 'uuid';
import { readFileSync, existsSync, writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';

interface KBQueryInput {
  query: string;
  queryType: 'compliance' | 'case' | 'qualification' | 'technical' | 'general';
  params?: Record<string, string>;
  config?: Partial<KnowledgeBaseConfig>;
}

const DEFAULT_CONFIG: KnowledgeBaseConfig = {
  apiEndpoint: '',
  apiKey: '',
  timeout: 30000,
  retryCount: 3,
  retryDelay: 1000,
  maxRequestRate: 10,
};

export async function query(inputs: Record<string, unknown>): Promise<{
  results: KnowledgeBaseRef[];
  callRecords: KnowledgeBaseCallRecord[];
  success: boolean;
  error?: string;
}> {
  const input = inputs as unknown as KBQueryInput;
  const config = { ...DEFAULT_CONFIG, ...(input.config || {}) };

  const callRecords: KnowledgeBaseCallRecord[] = [];
  const results: KnowledgeBaseRef[] = [];

  try {
    if (config.apiEndpoint) {
      const result = await queryRemoteKB(input, config, callRecords);
      results.push(...result);
    } else {
      const result = queryLocalKB(input, callRecords);
      results.push(...result);
    }
    return { results, callRecords, success: true };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    callRecords.push({
      timestamp: new Date().toISOString(),
      endpoint: config.apiEndpoint || 'local',
      query: input.query,
      resultCount: 0,
      status: 'failed',
      error: errorMsg,
    });
    return { results, callRecords, success: false, error: errorMsg };
  }
}

async function queryRemoteKB(
  input: KBQueryInput,
  config: KnowledgeBaseConfig,
  records: KnowledgeBaseCallRecord[]
): Promise<KnowledgeBaseRef[]> {
  const results: KnowledgeBaseRef[] = [];

  for (let attempt = 0; attempt < config.retryCount; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), config.timeout);

      const response = await fetch(`${config.apiEndpoint}/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.apiKey}`,
        },
        body: JSON.stringify({
          query: input.query,
          type: input.queryType,
          params: input.params || {},
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json() as { entries?: Array<{ id: string; title: string; score: number; content: string; source: string }> };

      if (data.entries) {
        for (const entry of data.entries) {
          results.push({
            id: uuidv4(),
            entryId: entry.id,
            entryTitle: entry.title,
            matchScore: entry.score,
            relevance: input.queryType,
            content: entry.content,
            source: entry.source,
          });
        }
      }

      records.push({
        timestamp: new Date().toISOString(),
        endpoint: config.apiEndpoint,
        query: input.query,
        resultCount: results.length,
        status: 'success',
      });

      return results;
    } catch (err) {
      if (attempt < config.retryCount - 1) {
        await delay(config.retryDelay * Math.pow(2, attempt));
        continue;
      }
      throw err;
    }
  }

  return results;
}

function queryLocalKB(input: KBQueryInput, records: KnowledgeBaseCallRecord[]): KnowledgeBaseRef[] {
  const mockEntries = generateMockKBEntries(input);
  records.push({
    timestamp: new Date().toISOString(),
    endpoint: 'local',
    query: input.query,
    resultCount: mockEntries.length,
    status: 'success',
  });
  return mockEntries;
}

function generateMockKBEntries(input: KBQueryInput): KnowledgeBaseRef[] {
  const entries: Record<string, Array<{ title: string; content: string; source: string }>> = {
    compliance: [
      { title: '政企信息化采购合规要求', content: '投标产品须通过国家信息安全等级保护三级认证', source: '公司知识库-合规文档' },
      { title: '信息安全产品认证规范', content: '所有安全类产品须具备CCRC颁发的信息安全产品认证证书', source: '公司知识库-合规文档' },
    ],
    case: [
      { title: '某省级政务云项目投标案例', content: '同类项目技术方案模板及关键参数配置参考', source: '公司知识库-投标案例库' },
      { title: '大型企业数据中心建设方案', content: '技术架构设计及参数选型最佳实践', source: '公司知识库-投标案例库' },
    ],
    qualification: [
      { title: 'ISO9001质量管理体系认证模板', content: '公司ISO9001证书有效期至2026年12月', source: '公司知识库-资质文件' },
      { title: '国家信息安全认证证书', content: '证书编号XXX，有效期至2027年', source: '公司知识库-资质文件' },
    ],
    technical: [
      { title: '服务器产品技术白皮书', content: 'SR系列服务器全参数规格及性能测试数据', source: '公司知识库-技术文档' },
      { title: '国产化替代方案技术说明', content: '信创环境下服务器选型建议与适配方案', source: '公司知识库-技术文档' },
    ],
    general: [
      { title: '招投标法实施条例要点', content: '招标投标相关法规要求及响应注意事项', source: '公司知识库-法规库' },
    ],
  };

  const matched = entries[input.queryType] || entries.general;
  return matched.map((e) => ({
    id: uuidv4(),
    entryId: uuidv4(),
    entryTitle: e.title,
    matchScore: 0.75 + Math.random() * 0.2,
    relevance: input.queryType,
    content: e.content,
    source: e.source,
  }));
}

export async function batchQuery(
  queries: KBQueryInput[],
  config?: Partial<KnowledgeBaseConfig>
): Promise<{
  allResults: KnowledgeBaseRef[];
  callRecords: KnowledgeBaseCallRecord[];
  successRate: number;
}> {
  const allResults: KnowledgeBaseRef[] = [];
  const callRecords: KnowledgeBaseCallRecord[] = [];
  let successCount = 0;

  const batchSize = config?.maxRequestRate ?? 10;
  for (let i = 0; i < queries.length; i += batchSize) {
    const batch = queries.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map((q) => query({ ...q, config } as unknown as Record<string, unknown>))
    );
    for (const result of batchResults) {
      allResults.push(...(result.results as KnowledgeBaseRef[]));
      callRecords.push(...(result.callRecords as KnowledgeBaseCallRecord[]));
      if ((result as { success: boolean }).success) successCount++;
    }
  }

  return {
    allResults,
    callRecords,
    successRate: queries.length > 0 ? successCount / queries.length : 0,
  };
}

export function validateConfig(config: KnowledgeBaseConfig): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!config.apiEndpoint) errors.push('知识库API地址未配置');
  if (!config.apiKey) errors.push('知识库API密钥未配置');
  if (config.timeout < 1000) errors.push('超时时间至少1000ms');
  if (config.retryCount < 0) errors.push('重试次数不能为负数');
  return { valid: errors.length === 0, errors };
}

export async function saveKBData(dataPath: string, data: Record<string, unknown>): Promise<void> {
  const dir = dataPath.replace(/\/[^/]+$/, '');
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(dataPath, JSON.stringify(data, null, 2), 'utf-8');
}

export async function loadKBData(dataPath: string): Promise<Record<string, unknown> | null> {
  try {
    if (existsSync(dataPath)) {
      return JSON.parse(readFileSync(dataPath, 'utf-8'));
    }
  } catch {
    // ignore
  }
  return null;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default { query, batchQuery, validateConfig, saveKBData, loadKBData };
