import { RiskLevel } from '../types/index.js';

export interface ErrorContext {
  step: string;
  tool: string;
  inputs: Record<string, unknown>;
  error: Error;
  timestamp: string;
}

export interface InteractionRequest {
  type: 'info_missing' | 'params_unclear' | 'match_low' | 'kb_missing' | 'confirmation';
  title: string;
  message: string;
  options?: string[];
  defaultValue?: string;
  required: boolean;
  context: Record<string, unknown>;
}

export class ErrorHandler {
  private errorLog: ErrorContext[] = [];
  private pendingInteractions: InteractionRequest[] = [];

  handleError(context: ErrorContext): InteractionRequest | null {
    this.errorLog.push(context);

    const errorMsg = context.error.message.toLowerCase();
    if (errorMsg.includes('parse') || errorMsg.includes('document')) {
      return {
        type: 'info_missing',
        title: '文档解析异常',
        message: `招标文件解析失败: ${context.error.message}。请确认文件格式是否正确，支持PDF、Word、TXT格式。是否需要重新上传？`,
        options: ['重新上传文件', '手动输入参数', '跳过解析继续'],
        required: true,
        context: { step: context.step, error: context.error.message },
      };
    }

    if (errorMsg.includes('match') || errorMsg.includes('similarity')) {
      return {
        type: 'match_low',
        title: '参数匹配度偏低',
        message: '部分招标参数与产品库参数的匹配度低于阈值，可能导致分析不准确。是否手动指定产品型号？',
        options: ['手动选择产品', '继续当前匹配', '跳过对应参数'],
        required: true,
        context: { step: context.step, error: context.error.message },
      };
    }

    if (errorMsg.includes('knowledge') || errorMsg.includes('api')) {
      return {
        type: 'kb_missing',
        title: '知识库接口异常',
        message: `知识库接口调用异常: ${context.error.message}。知识库联动分析将跳过，其他分析不受影响。`,
        options: ['重试知识库查询', '跳过知识库校验'],
        required: false,
        context: { step: context.step, error: context.error.message },
      };
    }

    return {
      type: 'confirmation',
      title: '执行异常',
      message: `步骤 "${context.step}" 执行异常: ${context.error.message}。请选择处理方式。`,
      options: ['重试', '跳过', '终止分析'],
      required: true,
      context: { step: context.step, error: context.error.message },
    };
  }

  detectMissingInfo(
    parsedParams: { name: string; requirement: string }[],
    comparisonResults: { paramId: string; deviationType: string }[]
  ): InteractionRequest[] {
    const requests: InteractionRequest[] = [];

    const missingParams = parsedParams.filter((p) => !p.requirement || p.requirement.trim() === '');
    if (missingParams.length > 0) {
      requests.push({
        type: 'info_missing',
        title: '关键参数信息缺失',
        message: `以下${missingParams.length}条参数需求值为空，请补充：${missingParams.slice(0, 5).map((p) => p.name).join('、')}`,
        required: true,
        context: { missingParams: missingParams.map((p) => p.name) },
      });
    }

    const unconfirmed = comparisonResults.filter((r) => r.deviationType === 'unconfirmed');
    if (unconfirmed.length > 5) {
      requests.push({
        type: 'confirmation',
        title: '大量参数状态未确认',
        message: `共有${unconfirmed.length}条参数的符合性无法自动判定，建议逐条确认。`,
        required: true,
        context: { unconfirmedCount: unconfirmed.length },
      });
    }

    return requests;
  }

  flagCriticalRisk(description: string, relatedParams: string[]): InteractionRequest {
    return {
      type: 'confirmation',
      title: '废标级风险预警',
      message: description,
      required: true,
      context: { riskLevel: 'critical' as RiskLevel, relatedParams },
    };
  }

  addPendingInteraction(request: InteractionRequest): void {
    this.pendingInteractions.push(request);
  }

  resolveInteraction(index: number, response: string): void {
    if (index >= 0 && index < this.pendingInteractions.length) {
      this.pendingInteractions.splice(index, 1);
    }
  }

  getPendingInteractions(): InteractionRequest[] {
    return [...this.pendingInteractions];
  }

  getErrorLog(): ErrorContext[] {
    return [...this.errorLog];
  }

  clearErrorLog(): void {
    this.errorLog = [];
  }

  getErrorSummary(): string {
    if (this.errorLog.length === 0) return '无异常记录';
    const byStep = new Map<string, number>();
    for (const ctx of this.errorLog) {
      byStep.set(ctx.step, (byStep.get(ctx.step) ?? 0) + 1);
    }
    return Array.from(byStep.entries())
      .map(([step, count]) => `${step}: ${count}次错误`)
      .join('\n');
  }
}
