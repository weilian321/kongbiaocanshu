import { TaskStep } from '../types/index.js';

interface ToolDefinition {
  name: string;
  module: string;
  description: string;
}

interface ToolResult {
  success: boolean;
  data: unknown;
  error?: string;
  retryCount: number;
}

export class ToolScheduler {
  private maxRetries: number = 3;
  private retryDelay: number = 1000;
  private maxConcurrent: number = 3;
  private tools: Map<string, ToolDefinition> = new Map();
  private runningTasks: Map<string, Promise<ToolResult>> = new Map();

  constructor() {
    this.registerDefaultTools();
  }

  private registerDefaultTools(): void {
    const defaultTools: ToolDefinition[] = [
      { name: 'document_parser', module: '../tools/document-parser', description: '文档解析工具' },
      { name: 'param_comparator', module: '../tools/param-comparator', description: '参数比对工具' },
      { name: 'score_estimator', module: '../tools/score-estimator', description: '得分估算工具' },
      { name: 'risk_analyzer', module: '../tools/risk-analyzer', description: '风险分析工具' },
      { name: 'report_generator', module: '../tools/report-generator', description: '报告生成工具' },
      { name: 'knowledge_base', module: '../integrations/knowledge-base', description: '知识库接口' },
    ];
    for (const tool of defaultTools) {
      this.tools.set(tool.name, tool);
    }
  }

  async executeStep(step: TaskStep): Promise<TaskStep> {
    step.status = 'running';
    step.startTime = new Date().toISOString();

    const toolDef = this.tools.get(step.tool);
    if (!toolDef) {
      step.status = 'failed';
      step.error = `未找到工具: ${step.tool}`;
      step.endTime = new Date().toISOString();
      return step;
    }

    try {
      const executor = await this.getToolExecutor(toolDef);
      const result = await this.executeWithRetry(executor, step.inputs);
      step.status = 'completed';
      step.outputs = result.data as Record<string, unknown>;
      step.retryCount = result.retryCount;
    } catch (err) {
      step.status = 'failed';
      step.error = err instanceof Error ? err.message : String(err);
      step.retryCount = this.maxRetries;
    }
    step.endTime = new Date().toISOString();
    return step;
  }

  private async executeWithRetry(
    executor: (inputs: Record<string, unknown>) => Promise<unknown>,
    inputs: Record<string, unknown>,
    retryCount: number = 0
  ): Promise<ToolResult> {
    try {
      const data = await executor(inputs);
      return { success: true, data, retryCount };
    } catch (err) {
      if (retryCount < this.maxRetries) {
        await this.delay(this.retryDelay * Math.pow(2, retryCount));
        return this.executeWithRetry(executor, inputs, retryCount + 1);
      }
      throw new Error(`工具执行失败(重试${this.maxRetries}次): ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  private async getToolExecutor(toolDef: ToolDefinition): Promise<(inputs: Record<string, unknown>) => Promise<unknown>> {
    switch (toolDef.name) {
      case 'document_parser':
        return async (inputs) => {
          const { default: parser } = await import('../tools/document-parser.js');
          return parser.parse(inputs);
        };
      case 'param_comparator':
        return async (inputs) => {
          const { default: comparator } = await import('../tools/param-comparator.js');
          return comparator.compare(inputs);
        };
      case 'score_estimator':
        return async (inputs) => {
          const { default: estimator } = await import('../tools/score-estimator.js');
          return estimator.estimate(inputs);
        };
      case 'risk_analyzer':
        return async (inputs) => {
          const { default: analyzer } = await import('../tools/risk-analyzer.js');
          return analyzer.analyze(inputs);
        };
      case 'report_generator':
        return async (inputs) => {
          const { default: generator } = await import('../tools/report-generator.js');
          return generator.generate(inputs);
        };
      case 'knowledge_base':
        return async (inputs) => {
          const { default: kb } = await import('../integrations/knowledge-base.js');
          return kb.query(inputs);
        };
      default:
        throw new Error(`未知工具: ${toolDef.name}`);
    }
  }

  async executePipeline(steps: TaskStep[]): Promise<TaskStep[]> {
    const executed = new Map<string, TaskStep>();
    const pending = [...steps];

    while (pending.length > 0) {
      const readySteps = pending.filter((s) =>
        s.dependencies.every((d) => {
          const dep = executed.get(d);
          return dep && dep.status === 'completed';
        })
      );

      if (readySteps.length === 0) {
        const failedDeps = pending.filter((s) =>
          s.dependencies.some((d) => {
            const dep = executed.get(d);
            return dep && dep.status === 'failed';
          })
        );
        for (const step of failedDeps) {
          step.status = 'skipped';
          step.error = '依赖步骤执行失败，跳过';
        }
        break;
      }

      const batch = readySteps.slice(0, this.maxConcurrent);
      const results = await Promise.all(batch.map((s) => this.executeStep(s)));
      for (const result of results) {
        executed.set(result.name, result);
      }
      for (const step of batch) {
        const idx = pending.findIndex((s) => s.id === step.id);
        if (idx !== -1) pending.splice(idx, 1);
      }
    }

    return steps;
  }

  getRunningTasks(): string[] {
    return Array.from(this.runningTasks.keys());
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
