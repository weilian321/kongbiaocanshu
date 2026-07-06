import express from 'express';
import multer from 'multer';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { v4 as uuidv4 } from 'uuid';
import mammoth from 'mammoth';
import pdfParse from 'pdf-parse';

const CHAITIN_PRODUCTS = [
  {
    productLine: "雷池 SafeLine", category: "Web应用防火墙(WAF)", model: "SafeLine-SG-8000",
    description: "新一代AI语义分析Web应用防火墙硬件一体机",
    params: {
      网络吞吐量: { value: "10Gbps", numeric: 10000 },
      并发连接数: { value: "2000万", numeric: 20000000 },
      新建连接数: { value: "50万/秒", numeric: 500000 },
      HTTP吞吐量: { value: "8Gbps", numeric: 8000 },
      HTTPS吞吐量: { value: "4Gbps", numeric: 4000 },
      攻击检测率: { value: "≥99.99%", numeric: 99.99 },
      误报率: { value: "≤0.01%", numeric: 0.01 },
      检测引擎: { value: "AI语义分析引擎+规则引擎", numeric: null },
      部署模式: { value: "反向代理/透明桥接/旁路镜像/TAP", numeric: null },
      高可用: { value: "支持主备/集群/双活", numeric: null },
      IPv6支持: { value: "支持IPv4/IPv6双栈", numeric: null },
      电源: { value: "1+1冗余电源", numeric: null },
      网络接口: { value: "万兆光口*4,千兆电口*8", numeric: null },
      合规认证: { value: "CCRC认证、等保三级", numeric: null },
      API安全: { value: "支持RESTful/GraphQL API防护", numeric: null },
      漏洞虚拟修补: { value: "支持0day漏洞虚拟补丁", numeric: null },
      威胁情报: { value: "集成长亭威胁情报中心", numeric: null },
      硬件尺寸: { value: "2U机架式", numeric: null },
      设备高度: { value: "2U", numeric: 2 },
      千兆电口: { value: "≥8个", numeric: 8 },
      万兆光口: { value: "≥4个", numeric: 4 },
      系统内存: { value: "32GB", numeric: 32 },
      硬盘: { value: "SSD 480GB", numeric: 480 },
      路由协议: { value: "静态路由/策略路由/RIP/OSPF/BGP", numeric: null },
      NAT支持: { value: "NAT44/NAT46/NAT64/NAT66,ALG穿透", numeric: null },
      应用识别: { value: "≥9000种应用识别", numeric: 9000 },
      流量控制: { value: "基于IP/用户/应用/时间的流量控制", numeric: null },
      访问控制: { value: "五元组+应用+域名+时间维度", numeric: null },
      病毒防御: { value: "支持HTTP/FTP/SMTP/POP3/IMAP/SMB等协议病毒防御", numeric: null },
      杀毒白名单: { value: "支持MD5和URL白名单排除", numeric: null },
      云威胁情报: { value: "全球30+pop节点实时检测拦截", numeric: 30 },
      未知威胁探测: { value: "5min内全网设备下发", numeric: 5 },
      管理方式: { value: "Web/串口/SSH管理", numeric: null },
      入侵防御: { value: "≥15000种漏洞规则", numeric: 15000 },
      DDoS防护: { value: "支持SYN Flood/HTTP Flood等", numeric: null },
      VPN支持: { value: "IPsec VPN/SSL VPN", numeric: null },
      负载均衡: { value: "支持多专线负载均衡", numeric: null },
    },
    certifications: ["CCRC", "等保三级", "ISO27001"],
    documentation: { index: "产品规格书P1-P8", url: "" },
  },
  {
    productLine: "雷池 SafeLine", category: "Web应用防火墙(WAF)", model: "SafeLine-vWAF",
    description: "虚拟化/云原生Web应用防火墙软件",
    params: {
      网络吞吐量: { value: "最高5Gbps(按需扩展)", numeric: 5000 },
      并发连接数: { value: "1000万", numeric: 10000000 },
      HTTP吞吐量: { value: "4Gbps", numeric: 4000 },
      HTTPS吞吐量: { value: "2Gbps", numeric: 2000 },
      攻击检测率: { value: "≥99.99%", numeric: 99.99 },
      误报率: { value: "≤0.01%", numeric: 0.01 },
      检测引擎: { value: "AI语义分析引擎", numeric: null },
      部署模式: { value: "VMware/Hyper-V/KVM/云平台", numeric: null },
      高可用: { value: "支持主备/集群", numeric: null },
      合规认证: { value: "CCRC认证、等保三级", numeric: null },
      API安全: { value: "支持API自动发现与防护", numeric: null },
      漏洞虚拟修补: { value: "支持0day虚拟补丁", numeric: null },
      部署灵活性: { value: "公有云/私有云/混合云", numeric: null },
      弹性扩展: { value: "支持水平扩展", numeric: null },
    },
    certifications: ["CCRC", "等保三级"],
    documentation: { index: "产品规格书vWAF", url: "" },
  },
  {
    productLine: "雷池 SafeLine", category: "Web应用防火墙(WAF)", model: "SafeLine-SaaS",
    description: "云原生SaaS化WAF即开即用",
    params: {
      防护带宽: { value: "最高100Gbps(按需)", numeric: 100000 },
      QPS: { value: "100万+", numeric: 1000000 },
      攻击检测率: { value: "≥99.99%", numeric: 99.99 },
      误报率: { value: "≤0.01%", numeric: 0.01 },
      检测引擎: { value: "AI语义分析+云端威胁情报", numeric: null },
      部署模式: { value: "DNS牵引/SDK接入/API代理", numeric: null },
      DDoS防护: { value: "集成L3/L4/L7清洗", numeric: null },
      Bot管理: { value: "智能Bot识别与管理", numeric: null },
      API安全: { value: "API资产发现+行为分析", numeric: null },
      SLA: { value: "99.9%可用性", numeric: 99.9 },
      SSL管理: { value: "自动证书管理与更新", numeric: null },
    },
    certifications: ["等保三级", "ISO27001"],
    documentation: { index: "SaaS服务SLA", url: "" },
  },
  {
    productLine: "谛听 D-Sensor", category: "欺骗防御/内网感知", model: "D-Sensor-5000",
    description: "欺骗防御与内网威胁感知系统",
    params: {
      蜜罐节点数: { value: "500+蜜罐节点", numeric: 500 },
      蜜罐类型: { value: "Web/数据库/工控/IoT等30+种", numeric: 30 },
      攻击检测率: { value: "≥99.5%", numeric: 99.5 },
      误报率: { value: "≤0.1%", numeric: 0.1 },
      部署模式: { value: "旁路部署无需改动网络", numeric: null },
      威胁感知: { value: "实时内网横向移动检测", numeric: null },
      攻击溯源: { value: "全攻击链溯源与可视化", numeric: null },
      集成能力: { value: "SOC/SIEM/态势感知联动", numeric: null },
      高可用: { value: "支持管理节点主备", numeric: null },
      攻击欺骗: { value: "定制化蜜罐场景模板", numeric: null },
      应急响应: { value: "自动隔离受感染主机", numeric: null },
    },
    certifications: ["CCRC认证"],
    documentation: { index: "产品规格书D1-D5", url: "" },
  },
  {
    productLine: "洞鉴 XRay", category: "漏洞扫描器", model: "XRay-Enterprise",
    description: "企业级自动化漏洞扫描与管理平台",
    params: {
      扫描目标数: { value: "10000+目标并行", numeric: 10000 },
      漏洞库数量: { value: "20000+漏洞规则", numeric: 20000 },
      检测准确率: { value: "≥99.5%", numeric: 99.5 },
      误报率: { value: "≤1%", numeric: 1 },
      扫描速度: { value: "最快5分钟/目标", numeric: 5 },
      漏洞类型: { value: "Web/主机/容器/API/组件漏洞", numeric: null },
      集成方式: { value: "Jenkins/GitLab CI/GitHub Actions", numeric: null },
      合规检测: { value: "等保/GDPR/PCI-DSS", numeric: null },
      漏洞优先级: { value: "CVSS+业务影响评级", numeric: null },
      报告格式: { value: "PDF/Word/HTML/JSON/XML", numeric: null },
      插件扩展: { value: "支持自定义PoC插件", numeric: null },
    },
    certifications: [],
    documentation: { index: "产品规格书X1-X4", url: "" },
  },
  {
    productLine: "牧云 CloudWalker", category: "主机安全/云安全", model: "CloudWalker-Pro",
    description: "云原生主机安全与容器安全平台",
    params: {
      管理节点数: { value: "10000+Agent接入", numeric: 10000 },
      入侵检测率: { value: "≥99.9%", numeric: 99.9 },
      资源占用CPU: { value: "≤3%", numeric: 3 },
      资源占用内存: { value: "≤256MB", numeric: 256 },
      容器支持: { value: "Docker/K8s/Containerd", numeric: null },
      系统支持: { value: "Linux/Windows/麒麟/统信", numeric: null },
      检测引擎: { value: "行为分析+规则检测+威胁情报", numeric: null },
      响应方式: { value: "自动隔离/进程阻断/文件隔离", numeric: null },
      合规检查: { value: "等保/CIS/自定义基线", numeric: null },
      漏洞扫描: { value: "系统+应用+Web漏洞", numeric: null },
    },
    certifications: [],
    documentation: { index: "产品规格书C1-C6", url: "" },
  },
  {
    productLine: "万象 LogAxis", category: "日志分析/安全运营", model: "LogAxis-Enterprise",
    description: "智能日志分析与安全运营中心平台",
    params: {
      日志处理能力: { value: "10万EPS", numeric: 100000 },
      日志存储: { value: "PB级存储", numeric: null },
      数据源: { value: "300+预置解析器", numeric: 300 },
      检索速度: { value: "秒级全文检索(百亿级)", numeric: null },
      关联分析: { value: "500+安全分析场景", numeric: 500 },
      可视化: { value: "100+预置仪表盘", numeric: 100 },
      SOAR联动: { value: "自动化剧本编排与响应", numeric: null },
      AI能力: { value: "UEBA异常行为分析引擎", numeric: null },
      合规报表: { value: "等保/GDPR/ISO27001模板", numeric: null },
      权限管理: { value: "RBAC多租户模型", numeric: null },
    },
    certifications: [],
    documentation: { index: "产品规格书L1-L5", url: "" },
  },
  {
    productLine: "云图 CloudMap", category: "攻击面管理(ASM)", model: "CloudMap-ASM",
    description: "外部攻击面管理与暴露面测绘平台",
    params: {
      资产发现: { value: "自动化互联网资产测绘", numeric: null },
      监控范围: { value: "IP段/域名/云资产/供应链", numeric: null },
      检测引擎: { value: "主动扫描+被动流量+威胁情报", numeric: null },
      漏洞发现: { value: "Web/主机/云服务/API漏洞", numeric: null },
      风险评估: { value: "CVSS+业务价值综合评分", numeric: null },
      更新频率: { value: "资产指纹库每日更新", numeric: null },
    },
    certifications: [],
    documentation: { index: "产品规格书A1-A3", url: "" },
  },
  {
    productLine: "御衡 YuHeng", category: "入侵与攻击模拟(BAS)", model: "YuHeng-BAS",
    description: "自动化入侵与攻击模拟平台",
    params: {
      攻击场景: { value: "1000+预置攻击剧本", numeric: 1000 },
      覆盖向量: { value: "网络/端点/邮件/云/Web", numeric: null },
      覆盖ATTACK: { value: "200+MITRE ATT&CK技术点", numeric: 200 },
      评估范围: { value: "WAF/EDR/NDR/邮件网关/DLP", numeric: null },
      部署模式: { value: "私有化虚拟化/容器部署", numeric: null },
      更新频率: { value: "剧本库每月更新", numeric: null },
    },
    certifications: [],
    documentation: { index: "产品规格书B1-B4", url: "" },
  },
];

const CHAITIN_CERTS = [
  { name: "国家信息安全产品认证(CCRC)", holder: "长亭科技", products: ["雷池WAF", "谛听"], validUntil: "2027-12" },
  { name: "等保三级", holder: "长亭科技", products: ["雷池WAF全系列"], validUntil: "2027-06" },
  { name: "ISO27001", holder: "长亭科技", products: ["全产品线"], validUntil: "2027-03" },
  { name: "ISO9001", holder: "长亭科技", products: ["全产品线"], validUntil: "2026-12" },
  { name: "CNNVD核心级技术支撑", holder: "长亭科技", products: ["全产品线"], validUntil: "2027-05" },
  { name: "Gartner ASM/CWPP/BAS推荐厂商", holder: "长亭科技", products: ["云图/牧云/御衡"], validUntil: "-" },
  { name: "IDC WAF硬件市场份额第一(14.4%)", holder: "长亭科技", products: ["雷池WAF硬件"], validUntil: "-" },
];

const COMPANY_PROFILE = {
  name: "北京长亭科技有限公司",
  slogan: "知攻善防 · 智能安全",
  founded: 2014,
  highlights: [
    "IDC AI-WAF硬件市场份额第一(14.4%, 41.6%年增长)",
    "国内大型攻防演练前三成绩保持者",
    "入侵攻击检出率99.9956%",
    "Gartner ASM/CWPP/BAS三项推荐厂商",
    "CNNVD核心级技术支撑单位(全国仅11家)",
    "服务5000+企业客户",
  ],
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/msword', 'text/plain', 'image/png', 'image/jpeg'];
    if (allowed.includes(file.mimetype) || file.originalname.match(/\.(pdf|docx?|txt|png|jpe?g)$/i)) {
      cb(null, true);
    } else {
      cb(new Error('不支持的文件格式'));
    }
  },
});

app.use(express.static(join(__dirname, 'showcase')));

// ─── 文档解析 ───
async function extractRawText(buffer, mimetype, filename) {
  try {
    if (mimetype === 'text/plain' || filename.endsWith('.txt')) {
      const text = buffer.toString('utf-8');
      if (isValidChineseDocument(text)) return text;
      return null;
    }

    if (mimetype.includes('word') || filename.match(/\.docx?$/i)) {
      if (filename.endsWith('.docx') || mimetype.includes('officedocument')) {
        try {
          const result = await mammoth.extractRawText({ buffer });
          const text = result.value;
          if (text && text.length > 50) return text;
        } catch (_) { /* mammoth failed, fall through */ }
      }
      const raw = buffer.toString('utf-8');
      const cleaned = raw.replace(/[^\x20-\x7e\u4e00-\u9fff\u3000-\u303f\uff00-\uffef\n\r。，、；：！？（）《》""'']/g, '');
      if (cleaned.length > 100 && isValidChineseDocument(cleaned)) return cleaned;
      return null;
    }

    if (mimetype === 'application/pdf' || filename.endsWith('.pdf')) {
      try {
        const result = await pdfParse(buffer);
        const text = result.text;
        if (text && text.length > 50 && isValidChineseDocument(text)) return text;
      } catch (_) { /* pdf-parse failed, fall through */ }
      const raw = buffer.toString('utf-8');
      const cleaned = raw.replace(/[^\x20-\x7e\u4e00-\u9fff\u3000-\u303f\uff00-\uffef\n\r。，、；：！？（）《》""'']/g, '');
      if (cleaned.length > 100 && isValidChineseDocument(cleaned)) return cleaned;
      return null;
    }
  } catch (e) { /* fall through */ }
  return null;
}

function isValidChineseDocument(text) {
  if (!text || text.length < 50) return false;
  const cjkCount = (text.match(/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/g) || []).length;
  const totalLen = text.replace(/\s/g, '').length;
  if (totalLen === 0) return false;
  const cjkRatio = cjkCount / totalLen;
  if (cjkRatio < 0.05) return false;
  const garbagePatterns = [
    /[<>{}[\]\\~`|]{5,}/,
    /[\x00-\x08\x0b\x0c\x0e-\x1f]/,
    /(?:[a-zA-Z0-9+/=]{40,})/,
  ];
  for (const p of garbagePatterns) {
    if (p.test(text)) return false;
  }
  return true;
}

function isValidParamText(text) {
  if (!text || text.length < 1 || text.length > 200) return false;
  const garbageIndicators = [
    /[\x00-\x08\x0b\x0c\x0e-\x1f]/,
    /[<>{}[\]\\`]{3,}/,
    /^[a-zA-Z0-9_\-+=/]{20,}$/,
    /(?:[A-Za-z0-9+/=]{30,})/,
    /(?:\\x[0-9a-fA-F]{2}){3,}/,
    /docProps|word\/|Content_Types|\.xml|\.rels/,
  ];
  for (const p of garbageIndicators) {
    if (p.test(text)) return false;
  }
  const printableCount = (text.match(/[\u4e00-\u9fff\w\s\d\.\,\;\:\!\?\-\+\(\)\[\]\/\#\@\&\*\%\~\|\^\<\>\=]/g) || []).length;
  if (printableCount < text.replace(/\s/g, '').length * 0.6) return false;
  return true;
}

// ─── 参数提取（安全产品专用·章节感知版） ───
// ── 表格格式预处理：将序号/指标项/技术参数分行格式转为key:value行 ──
function preprocessBidTable(text) {
  // 检测是否含序号+指标项+技术参数的表格格式
  if (!/序号/.test(text.substring(0, 200)) || !/指标项/.test(text) || !/技术参数/.test(text)) return text;

  const lines = text.split('\n');
  const out = [];
  let curName = '', curVals = [], inBody = false;

  for (const raw of lines) {
    const t = raw.trim();
    if (!t) continue;

    // 跳过标题行和表头
    if (/^(防火墙|网关|交换机|路由器|服务器|序号|指标项|技术参数|是否需)/.test(t)) continue;

    // 行号开始新条目
    if (/^\d{1,2}$/.test(t)) {
      if (curName && curVals.length) emitTableRow(out, curName, curVals);
      curName = ''; curVals = []; inBody = true;
      continue;
    }
    if (!inBody) continue;

    // 首个非数字行 = 指标项名称，后续 = 技术参数值
    if (!curName) {
      curName = t;
    } else {
      curVals.push(t);
    }
  }
  if (curName && curVals.length) emitTableRow(out, curName, curVals);

  return out.join('\n');
}

function emitTableRow(out, name, vals) {
  const marker = name.match(/[★▲△]/)?.[0] || '';
  const cleanName = name.replace(/[★▲△]/g, '').trim();
  if (!cleanName) return;

  const isCategoryRow = !marker && vals.some(v => /[★▲△]/.test(v));

  if (isCategoryRow) {
    // 分类行（如"基础功能"）内含多个★子项，用冒号分隔以便后续策略1匹配
    for (const v of vals) {
      const subMarker = v.match(/[★▲△]/)?.[0] || '';
      const cleanV = v.replace(/[★▲△]/g, '').trim();
      if (cleanV.length < 3) continue;
      out.push(`${subMarker}${cleanName}: ${cleanV}`);
    }
    return;
  }

  // 合并所有值行
  const merged = vals.join('；');

  // 按分号拆分子参数（如"千兆电口≥6；万兆光口≥2"）
  const semicolonParts = merged.split(/[；;]/).filter(p => p.trim().length > 2);
  if (semicolonParts.length >= 2) {
    for (const p of semicolonParts) {
      const clean = p.trim().replace(/[。.。]$/, '');
      if (clean.length < 3) continue;
      out.push(`${marker}${cleanName}: ${clean}`);
    }
  } else {
    out.push(`${marker}${cleanName}: ${merged.replace(/[。.]$/,'')}`);
  }
}

function parseSecurityTender(rawText) {
  const params = [];
  const scoringRules = [];
  const qualifications = [];
  const substantialClauses = [];

  // ── 第一步：定位技术需求章节 ──
  const techText = extractTechnicalSection(rawText);

  // ── 第一步B：表格格式预处理（序号+指标项+技术参数分行排列） ──
  const preprocessed = preprocessBidTable(techText);

  // ── 第二步：从技术章节提取参数 ──
  extractParamsFromSection(preprocessed, params, substantialClauses);

  // ── 全局仍可提取资质和评分规则（不限于技术章节） ──
  const allLines = rawText.split(/\n/).filter(l => l.trim().length > 2);
  extractQualifications(allLines, qualifications);
  extractScoringRules(allLines, scoringRules);

  // ── 填补默认评分项 ──
  if (scoringRules.length === 0) {
    scoringRules.push(
      { id: uuidv4(), name: '技术参数响应度', maxScore: 30, scoringType: 'quantitative', ruleParams: { perDeviation: 3 }, relatedParams: [], description: '完全响应得满分，每项负偏离扣3分' },
      { id: uuidv4(), name: '产品功能完备性', maxScore: 20, scoringType: 'qualitative', ruleParams: { levels: { '优': 20, '良': 14, '中': 8, '差': 3 } }, relatedParams: [], description: '根据功能覆盖度评分' },
      { id: uuidv4(), name: '企业资质与业绩', maxScore: 15, scoringType: 'quantitative', ruleParams: { base: 8, perCert: 2, perCase: 1 }, relatedParams: [], description: '资质和案例综合评分' },
      { id: uuidv4(), name: '实施方案', maxScore: 15, scoringType: 'qualitative', ruleParams: { levels: { '优': 15, '良': 10, '中': 6, '差': 2 } }, relatedParams: [], description: '综合评估方案合理性' },
      { id: uuidv4(), name: '售后服务与培训', maxScore: 10, scoringType: 'quantitative', ruleParams: { base: 10, perDeviation: -2 }, relatedParams: [], description: '服务满足要求得满分' },
      { id: uuidv4(), name: '价格分', maxScore: 10, scoringType: 'quantitative', ruleParams: { formula: 'price_ratio' }, relatedParams: [], description: '按报价计算' },
    );
  }

  const detectedProductTypes = detectSecurityProductTypes(rawText);
  return { params, scoringRules, qualifications, substantialClauses, detectedProductTypes };
}

// ── 定位技术需求章节 ──
function extractTechnicalSection(rawText) {
  // 技术章节起始标记
  const techStartMarkers = [
    /采购需求及技术要求/,
    /攻击感知设备功能需求/,
    /设备功能需求/,
    /技术参数\s*要求/,
    /技术规格\s*要求/,
    /产品功能\s*需求/,
    /功能需求\s*[表清单]/,
    /技术指标\s*[表清单]/,
  ];

  // 技术章节终止标记（只匹配新章开始，不拦服务水平需求等子节）
  const techEndMarkers = [
    /^第\s*\d+\s*[章节]/m,
    /^第\s*[一二三四五六七]\s*[章节]/m,
    /^第\s*[一二三四五六七]\s*部分/m,
  ];

  // 尝试找到技术章节
  let sections = [];

  for (const startMarker of techStartMarkers) {
    const startMatch = rawText.match(startMarker);
    if (startMatch) {
      const startIdx = startMatch.index;
      let endIdx = rawText.length;

      for (const endMarker of techEndMarkers) {
        const m = rawText.substring(startIdx + 10).match(endMarker);
        if (m && startIdx + 10 + m.index < endIdx) {
          endIdx = startIdx + 10 + m.index;
        }
      }

      const section = rawText.substring(startIdx, endIdx);
      if (section.length > 100) {
        sections.push(section);
      }
    }
  }

  // 如果通过标记找不到技术章节，回退：找第五章服务需求到文件末尾
  if (sections.length === 0) {
    const ch5Markers = [...rawText.matchAll(/第五章\s*服务需求/g)];
    if (ch5Markers.length >= 2) {
      const startIdx = ch5Markers[ch5Markers.length - 1].index;
      const section = rawText.substring(startIdx);
      if (section.length > 100) sections.push(section);
    }
  }

  // 如果还是找不到，回退到全文（带更强的过滤）
  if (sections.length === 0) {
    sections.push(rawText);
  }

  // 取最长的技术章节（通常内容最多）
  sections.sort((a, b) => b.length - a.length);
  return sections[0];
}

// ── 从章节内容提取参数 ──
function extractParamsFromSection(sectionText, params, substantialClauses) {
  // 过滤纯表头行和模板说明行
  let lines = sectionText.split(/\n/).filter(l => {
    const t = l.trim();
    if (t.length <= 2) return false;
    if (/^(技术指标|详细描述|关键指标|服务项目|服务细项|基本内容|投标承诺)\s*$/.test(t)) return false;
    // 过滤▲模板说明句（"单独对▲项进行详细说明和承诺"这类模板提示语）
    if (/需单独对.{0,10}项进行详细说明/.test(t)) return false;
    return true;
  });

  // 预处理：拆分含多个技术指标的单行（逗号分隔的多参数行）
  lines = splitMultiParamLines(lines);

  const paramMap = buildParamNameMap();
  // ▲行去重（表格扁平化导致同一需求在多列重复）
  const seenAsteriskValues = new Set();

  for (let i = 0; i < lines.length; i++) {
    let trimmed = lines[i].trim();

    // ── 实质性条款标记 ──
    const hasAsterisk = /[★▲]/.test(trimmed);
    const hasSubstantial = /实质性|废标|否决|投标无效|不予受理/.test(trimmed);

    // ── 策略1：冒号分隔的键值对参数 ──
    const colonMatch = trimmed.match(/^(?<name>[^：:\n]{1,50})[：:]\s*(?<value>[^\n]{1,120})/);
    if (colonMatch && colonMatch.groups) {
      let name = colonMatch.groups.name.trim().replace(/^[\d\.\、\)）*★▲\s]+/, '');
      let value = colonMatch.groups.value.trim();

      if (isValidParamPair(name, value)) {
        const mappedName = remapParamName(name, paramMap);
        params.push(makeParam(mappedName, value, hasAsterisk || hasSubstantial));
        continue;
      }
    }

    // ── 策略2：表格扁平化行（含数值/单位的技术指标） ──
    const techMatch = extractTableParam(trimmed);
    if (techMatch) {
      // ▲行去重
      if (hasAsterisk && techMatch.value) {
        const vKey = techMatch.value.substring(0, 60);
        if (seenAsteriskValues.has(vKey)) continue;
        seenAsteriskValues.add(vKey);
      }
      params.push(makeParam(techMatch.name, techMatch.value, hasAsterisk || hasSubstantial));
      continue;
    }

    // ── 策略3：多行合并（仅当后续行是前一行参数的延续）
    if (i > 0 && trimmed.length > 5 && looksLikeParamContinuation(trimmed)) {
      const prev = params[params.length - 1];
      if (prev && !prev.isSubstantial && prev.requirement.length < 120 && !/[★▲]/.test(trimmed)) {
        prev.requirement += '；' + trimmed;
        continue;
      }
    }
  }
}

// ── 拆分逗号/分号分隔的多参数行 ──
function splitMultiParamLines(lines) {
  const result = [];
  for (const line of lines) {
    const t = line.trim();
    // 检测是否包含多个技术指标（用逗号分隔，且含数值和单位）
    const hasMultiValue = /[，,]\s*(.{1,20}?(?:[≥≤]|[不少于不大小]+)\s*\d+)/.test(t) || 
      /[，,]\s*(.{1,20}?(?:[≥≤]|[不少于不大小]+)\s*\d+)/.test(t);
    if (hasMultiValue && t.length > 20 && t.indexOf('，') > 5) {
      // 按全角逗号拆分，但保留括号内的内容不拆
      const parts = splitByTopLevelComma(t);
      if (parts.length >= 2) {
        result.push(...parts);
        continue;
      }
    }
    result.push(line);
  }
  return result;
}

function splitByTopLevelComma(text) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(' || text[i] === '（') depth++;
    else if (text[i] === ')' || text[i] === '）') depth--;
    else if ((text[i] === '，' || text[i] === ',') && depth === 0) {
      const part = text.substring(start, i).trim();
      if (part.length >= 3) parts.push(part);
      start = i + 1;
    }
  }
  const last = text.substring(start).trim();
  if (last.length >= 3) parts.push(last);
  return parts.length >= 2 ? parts : [];
}

// ── 判断是否为有效的参数键值对 ──
function isValidParamPair(name, value) {
  if (!name || !value || name.length < 1 || value.length < 1) return false;
  if (name.length > 60 || value.length > 200) return false;

  const nameExcludeWords = [
    // 文档结构
    '投标人', '投标方', '招标人', '招标方', '项目名称', '采购人', '招标代理',
    // 地点/地址
    '地点', '地址', '位置', '递交方式', '递交截止', '开标地点', '开标时间',
    '送达地点', '现场', '会议室', '评标室',
    // 联系方式
    '电话', '联系', '联系人', '邮编', '邮箱', '电子邮件', '传真',
    '手机', '联系方式',
    // 时间/日期
    '获取时间', '获取方式', '截止时间', '递交截止', '日期', '期限',
    '开标时间', '投标截止', '投标有效期', '发售日期', '工作日', '节假日',
    // 金额/财务
    '保证金', '投标报价', '报价', '总价', '最高限价', '付款', '开户',
    '账户', '汇款', '售价', '发票', '费用', '标书款',
    // 流程/行政
    '招标文件的获取', '招标文件的澄清', '招标文件的修改',
    '投标文件的编制', '投标文件的递交', '投标文件的密封',
    '投标文件的修改', '撤回', '密封', '标记', '正本', '副本',
    '盖章', '签字', '签署', '包装',
    '开标', '评标', '中标', '授予', '踏勘', '答疑', '澄清',
    '投标人代表', '授权', '委托', '说明', '确认', '递交', '提交', '购买',
    // 评分/办法
    '评分标准', '评分办法', '评审办法', '评标办法', '综合评分',
    '分值', '权重', '合格', '资格审查', '评分因素',
    // 合同/法律
    '合同', '签约', '签订', '违约', '仲裁', '诉讼', '管辖', '法院',
    // 项目概况
    '项目编号', '招标编号', '标段', '分包', '资金来源', '概况',
    '规模', '范围', '数量', '数量要求', '交货期', '工期', '履约',
    '售后', '售后服务', '保修期', '维保',
    // 格式/文档
    '目录', '附件', '格式', '表格', '标题', '页码', '页眉', '页脚',
    '招标文件', '投标文件', '合同文件', '响应文件',
    // 其他非参数
    '是否接受', '是否允许', '要求', '规定', '条款', '内容', '说明',
    '详见', '参与', '参加', '供应商', '联合体', '资格', '条件',
    '印刷', '胶装', '装订', '页数', '字数', '字体', '样式',
  ];

  if (nameExcludeWords.some(w => name.includes(w))) return false;
  if (!isValidParamText(name) || !isValidParamText(value)) return false;

  return true;
}

// ── 从表格扁平化行提取技术参数 ──
function extractTableParam(line) {
  const t = line.trim();
  const hasAsterisk = /[★▲]/.test(t);

  // ▲ 行绕过通用过滤（▲ 标记的均为关键指标/实质性要求）
  if (!hasAsterisk) {
    const skipPatterns = [
      /^(第[一二三四五六七八九十\d]+[章节]|投标|合同|招标|目录|附件|标段|分包|中标|评分|资[格格质]|交付|服务|培训|实施|验收|付款|售后|价格|报价|费用|保证金|提交|递交|密封|盖章|签字|正本|副本)/,
      /^(提供|出具|提交|准备|递交|缴纳|支付|前往|联系|拨打|登录|注册|购买|下载)/,
      /(地址|地点|会议室|评标室|开标室|通用时代中心|首科大厦|金融大街|西三环|西营街)/,
      /(招标代理|招标人|采购人|投标人|联系人|项目经理|授权代表|法定代表人)/,
      /(电话|传真|邮箱|手机|邮政编码|邮编|电子邮箱)/,
      /(上午|下午|工作日|节假日|年\s*\d+|月\s*\d+|日\s*\d+)/,
      /^\d{4}[-年]/,
      /(人民币|万元|元|标书款|服务费|代理费)/,
      /需单独对[▲★"“]项进行详细说明和承诺/,
      /在技术要求偏离表响应的同时/,
      /加盖原厂公章及投标人公章\s*$/,
      /^提供有效的证书复印件/,
      /^提供设备功能截图证明复印件/,
      /^提供全国分支机构的租赁合同/,
    ];
    if (skipPatterns.some(p => p.test(t))) return null;
  }
  if (t.length < 5 || t.length > 300) return null;

  // ── 分类A：数值型技术指标 ──
  const numericPatterns = [
    // 吞吐量：≥2Gbps, 10Gbps（捕获关键词+后续参数名部分）
    { re: /(吞吐[^\s≥≤]{0,10})\s*[：:≥≤大小不低于至为]*\s*(\d+\.?\d*\s*[GMk]?bps|Gbps|Mbps|kbps|bps)/i, nameIdx: 1, valIdx: 2 },
    // 并发/会话：≥500万
    { re: /((?:并发|会话|连接)[^\s≥≤]{0,10})\s*[：:≥≤大小不低于至为]*\s*(\d+\.?\d*\s*[万亿元千百])/, nameIdx: 1, valIdx: 2 },
    // 新建连接数/CPS：≥2万
    { re: /((?:新建|CPS|QPS|EPS)[^\s≥≤]{0,10})\s*[：:≥≤大小不低于至为]*\s*(\d+\.?\d*\s*[万亿元])/, nameIdx: 1, valIdx: 2 },
    // 百分比：≥99.5%
    { re: /((?:检测率|误报率|识别率|准确率|检出率|防护率|拦截率)\S{0,5})\s*[：:≥≤大小不低于至为]*\s*(\d+\.?\d*\s*%)/, nameIdx: 1, valIdx: 2 },
    // 数量：特征库≥10000种, 爬虫100种以上
    { re: /((?:数量|特征库|规则数|节点数|探针数|策略数|并发用户)\S{0,5})\s*[：:≥≤大小不低于至为满达到之]*\s*(\d+\.?\d*\s*[种个台套项万]+)/, nameIdx: 1, valIdx: 2 },
  ];
  
  for (const np of numericPatterns) {
    const m = t.match(np.re);
    if (m) {
      let name = m[np.nameIdx].replace(/[（(][^)）]*[)）]/g, '').replace(/^[,，、\s]+/, '').trim();
      let value = m[np.valIdx];
      const noiseWords = /(地址|地点|会议室|评标室|楼层|大厦|房间|邮编|电话|银行|账号|付款|发票)/;
      if (name.length >= 2 && name.length <= 50 && !noiseWords.test(name)) {
        return { name: remapParamName(name, buildParamNameMap()), value };
      }
    }
  }

  // ── 兜底：通用 ≥/≤ 模式（仅当前面都未匹配时） ──
  const genericNumeric = [
    { re: /\s*(.{2,40}?)\s*[≥≤]\s*(\d+\.?\d*\s*[GMk]?bps|Gbps|Mbps|%|[万亿千百种个台套项万P]+)/, nameIdx: 1, valIdx: 2 },
    { re: /(.{1,40}?)\s*(?:不少于|不低于|不小于|不超过|不大于|大于|小于|等于|至少|最多)\s*(\d+\.?\d*\s*[GMk]?bps|Gbps|Mbps|%|[万亿千百种个台套项])/, nameIdx: 1, valIdx: 2 },
  ];
  for (const np of genericNumeric) {
    const m = t.match(np.re);
    if (m) {
      let name = m[np.nameIdx].replace(/[（(][^)）]*[)）]/g, '').replace(/^[,，、\s]+/, '').trim();
      let value = m[np.valIdx];
      const noiseWords = /(地址|地点|会议室|评标室|楼层|大厦|房间|邮编|电话|银行|账号|付款|发票)/;
      if (name.length >= 2 && name.length <= 50 && !noiseWords.test(name)) {
        return { name: remapParamName(name, buildParamNameMap()), value };
      }
    }
  }

  // ── 分类B：支持/具备/满足型功能参数 ──
  const functionalPatterns = [
    { re: /^(支持|具备|具有|内置|集成)\s*(.{1,80}?)(?:[，,。\.]|$)/, nameIdx: 0, valIdx: 0 },
    // 信创适配、国产化相关
    { re: /信创适配|信创环境|国产化|国密|自主可控/, nameIdx: 0, valIdx: 0 },
  ];

  for (const fp of functionalPatterns) {
    const m = t.match(fp.re);
    if (m && t.length >= 8 && t.length <= 150) {
      const isTechnical = /检测|防护|攻击|威胁|漏洞|扫描|识别|分析|溯源|告警|日志|流量|协议|端口|引擎|特征|规则|策略|隧道|爆破|爬虫|Web|DNS|HTTP|FTP|SSH|SMTP|恶意|木马|病毒|蠕虫|后门|钓鱼|加密|解密|编码|解码|注入|XSS|SQL|CSRF|API|容器|Kubernetes|虚拟机|VMware|Hyper|云平台|公有云|私有云|混合云|旁路|透明|反向代理|镜像|TAP|集群|主备|冗余|信创|海光|兆芯|鲲鹏|飞腾|麒麟|统信|达梦|人大金仓|GaussDB|东方通|宝兰德|证书|认证|资质|EAL|CNNVD|CNCERT/i;
      if (isTechnical.test(t)) {
        // 对于功能型参数，用全文或前15字作为name
        const shortName = t.replace(/^▲\s*/, '').replace(/[，,].*$/, '').replace(/^[\d\.\、\)）\s]+/, '').substring(0, 30);
        return { name: shortName, value: t.replace(/^▲\s*/, '') };
      }
    }
  }

  // ── 分类C：含 ▲ 标记的关键指标 ──
  if (t.includes('▲')) {
    const clean = t.replace(/^▲\s*/, '').replace(/^[\d\.\、\)）\s]+/, '');
    if (clean.length >= 5 && clean.length <= 150) {
      const isTechnical = /证书|认证|资质|检测|识别|防护|攻击|威胁|漏洞|扫描|引擎|特征|规则|策略|吞吐|并发|会话|部署|适配|信创|EAL|CNNVD|CNCERT|安全工程|信息安全|兼容性|功能截图|证明材料|分支机构|服务站|租赁合同|营业执照|免费|维保|换货|送货|安装|环境检查|现场服务|响应|策略优化|免费提供|单独/i;
      if (isTechnical.test(clean)) {
        return { name: clean.replace(/[，,。\.;；].*$/, '').substring(0, 30), value: clean };
      }
    }
  }

  return null;
}

// ── 检测行是否看起来像前一行参数的延续内容 ──
function looksLikeParamContinuation(line) {
  const t = line.trim();
  if (t.length < 4 || t.length > 200) return false;
  if (/[：:=▲★]/.test(t)) return false; // 有标记来头的不应该是延续
  if (/^(提供|出具|提交|准备|递交|缴纳|支付|前往|联系|拨打|登录|注册|购买|下载|承诺|保证|本项|该项|以上)/.test(t)) return false;
  // 只延续技术内容
  return /(检测|攻击|威胁|漏洞|扫描|防护|识别|分析|告警|日志|流量|协议|引擎|支持|具备|内置|集成|证书|认证|资质|信创|适配|国产|部署|旁路|透明|反向|镜像|集群|主备|冗余)/.test(t)
    || /[≥≤≥]|[0-9]+[GMk]?bps|[0-9]+%|[0-9]+[万亿千百种个台套项]/.test(t);
}

// ── 提取资质 ──
function extractQualifications(allLines, qualifications) {
  for (const trimmed of allLines) {
    const t = trimmed.trim();
    if (t.length < 5) continue;
    if (/(认证|资质|证书|许可|等保|CCRC|ISO|信息安全|安全工程|CNNVD|CNCERT|EAL)/.test(t) && !/招标代理|招标人|投标人资格|投标人不得|投标人应|投标人须|投标人必须|投标人需/.test(t)) {
      const hasAsterisk = /[★▲]/.test(t);
      qualifications.push({
        id: uuidv4(),
        name: t.replace(/^[\d\.\、\)）*★▲\s]+/, '').substring(0, 80),
        requirement: t,
        threshold: t,
        isMandatory: hasAsterisk || /实质性|必须|废标|否决/.test(t),
        paramLinks: [],
      });
    }
  }
}

// ── 提取评分规则 ──
function extractScoringRules(allLines, scoringRules) {
  for (const trimmed of allLines) {
    const t = trimmed.trim();
    if (t.includes('分') && (t.includes('评分') || t.includes('得分') || t.includes('满分') || t.includes('分值')) && !t.includes('废标') && !t.includes('否决')) {
      const scoreMatch = t.match(/(\d+)\s*分/);
      if (scoreMatch) {
        scoringRules.push({
          id: uuidv4(),
          name: t.replace(/[（(]\d+分[)）]/, '').substring(0, 40),
          maxScore: parseInt(scoreMatch[1]),
          scoringType: 'quantitative',
          ruleParams: { base: parseInt(scoreMatch[1]), perDeviation: Math.max(1, Math.round(parseInt(scoreMatch[1]) / 10)) },
          relatedParams: [],
          description: t,
        });
      }
    }
  }
}

// ── 构建参数名映射表 ──
function buildParamNameMap() {
  return {
    '吞吐': '网络吞吐量', '吞吐量': '网络吞吐量', '带宽': '网络吞吐量',
    '并发': '并发连接数', '会话': '并发连接数',
    '新建': '新建连接数', 'CPS': '新建连接数',
    '检测率': '攻击检测率', '检出率': '攻击检测率', '识别率': '攻击检测率',
    '误报': '误报率', '漏报': '攻击检测率',
    'QPS': 'QPS',
    '高可用': '高可用', '冗余': '高可用', 'HA': '高可用',
    '部署': '部署模式', '方式': '部署模式', '旁路部署': '部署模式',
    '信创': '系统支持', '适配': '系统支持', '国产化': '系统支持',
    'API': 'API安全', '接口': 'API安全',
    '日志': '日志处理能力', '存储': '日志存储',
    '容器': '容器支持', 'K8': '容器支持', 'Kubernetes': '容器支持',
    'DDoS': 'DDoS防护', '清洗': 'DDoS防护',
    '扫描': '扫描速度', '漏洞库': '漏洞库数量',
    '特征库': '攻击特征库数量', '规则库': '攻击特征库数量',
    '爆破': '暴力破解检测',
    '爬虫': '爬虫检测能力',
    '隧道': '隐蔽隧道检测',
    '恶意文件': '恶意文件检测',
    'Webshell': 'Webshell检测',
    '证书': '合规认证', '资质': '合规认证', '认证': '合规认证', '等保': '合规认证',
    '漏洞攻击': '漏洞攻击检测',
    '威胁情报': '威胁情报能力',
    '联动': '第三方联动能力',
    '白名单': '告警白名单',
    '告警': '威胁展示',
    '保修': '保修服务', '维保': '保修服务',
    '培训': '培训服务',
    '送货': '运输服务',
    '安装': '安装实施服务',
    '换货': '换货服务',
    '巡检': '定期巡检服务',
    '项目经理': '项目管理',
    '文档': '文档管理服务',
    '试运行': '试运行服务',
    '响应': '服务响应能力',
    '服务期限': '保修服务期限',
    '使用许可': '使用许可期限',
    'CPU': 'CPU信创要求',
    '操作系统': '操作系统信创要求',
    '数据库': '数据库信创要求',
    '中间件': '中间件信创要求',
  };
}

// ── 探测文档涉及的安全产品类型 ──
function detectSecurityProductTypes(rawText) {
  const securityKeywords = [
    'WAF', 'Web应用防火墙', '防火墙', '漏洞扫描', '主机安全', 'HIDS', 'EDR',
    '日志审计', 'SIEM', '态势感知', '蜜罐', '欺骗防御', '攻击面管理', 'BAS',
    '入侵模拟', '云安全', '容器安全', 'API安全', '堡垒机', '数据库审计', 'DLP',
    '数据安全', '威胁情报', '攻击感知', '安全探针', '入侵检测', 'IDS', 'IPS',
    'NTA', 'NDR', '流量检测', '威胁检测', '安全监控', '网络安全基础监控',
  ];
  const detected = new Set();
  const lower = rawText.toLowerCase();
  for (const kw of securityKeywords) {
    if (lower.includes(kw.toLowerCase())) detected.add(kw);
  }
  return [...detected];
}

// ── 创建参数对象 ──
function makeParam(name, value, isSubstantial) {
  return {
    id: uuidv4(),
    name,
    requirement: value,
    unit: detectSecurityUnit(value),
    paramType: detectSecurityParamType(value),
    isSubstantial,
    clauseLocation: '技术参数章节',
    scoringRelation: isSubstantial ? null : '技术参数评分',
    parentId: null,
    children: [],
  };
}

function remapParamName(name, paramMap) {
  for (const [key, mapped] of Object.entries(paramMap)) {
    if (name.includes(key)) return mapped;
  }
  return name;
}

function detectSecurityUnit(value) {
  if (/Gbps|Mbps|bps/i.test(value)) return 'bps';
  if (/万\/秒|次\/秒|EPS/i.test(value)) return '次/秒';
  if (/万|亿/.test(value)) return '数量';
  if (/%/.test(value)) return '%';
  if (/MB|GB|TB|PB/i.test(value)) return '存储';
  if (/核|U/.test(value)) return '规格';
  return '';
}

function detectSecurityParamType(value) {
  if (/[≥≤><]|[\d]+[-~][\d]+|[\d.]+[GMk]?bps/i.test(value)) return 'numeric_range';
  if (/支持|具备|满足|是/.test(value)) return 'boolean';
  if (/认证|资质|证书|许可|等保|CCRC|ISO/i.test(value)) return 'qualification';
  if (/、|，|,/.test(value) && value.length < 80) return 'enum';
  return 'functional';
}

// ─── 产品匹配（长亭产品库） ───

// 关键词映射：招标文本中出现的关键词 → 可能对应的产品参数名
const KW_TO_PARAM = {
  '设备高度': ['设备高度','硬件尺寸'], '硬件参数': ['千兆电口','万兆光口','系统内存','硬盘','网络接口'],
  '千兆电口': ['千兆电口','网络接口'], '万兆光口': ['万兆光口','网络接口'],
  '系统内存': ['系统内存'], 'SSD': ['硬盘'], '硬盘': ['硬盘'],
  '吞吐量': ['网络吞吐量','HTTP吞吐量','HTTPS吞吐量'], '网络层': ['网络吞吐量'], '应用层': ['HTTP吞吐量'],
  '并发': ['并发连接数'], '并发连接': ['并发连接数'],
  '新建': ['新建连接数'], '新建连接': ['新建连接数'],
  '性能指标': ['网络吞吐量','并发连接数','新建连接数'],
  '部署': ['部署模式'], '路由模式': ['部署模式'], '透明模式': ['部署模式'], '旁路': ['部署模式'],
  '路由协议': ['路由协议'], '静态路由': ['路由协议'], '策略路由': ['路由协议'],
  'RIP': ['路由协议'], 'OSPF': ['路由协议'], 'BGP': ['路由协议'],
  'NAT': ['NAT支持'], '地址转换': ['NAT支持'], 'ALG': ['NAT支持'],
  'IPv6': ['IPv6支持'], 'IPv4': ['IPv6支持'], '双栈': ['IPv6支持'],
  '应用识别': ['应用识别'], '应用控制': ['应用识别'], '9000': ['应用识别'],
  '流量控制': ['流量控制'], '带宽': ['流量控制','网络吞吐量'],
  '访问控制': ['访问控制'], '五元组': ['访问控制'], '安全策略': ['访问控制'],
  '双机': ['高可用'], '主备': ['高可用'], '集群': ['高可用'], '双活': ['高可用'], '高可用': ['高可用'], '冗余': ['高可用','电源'],
  '病毒防御': ['病毒防御'], '防病毒': ['病毒防御'], '杀毒': ['杀毒白名单','病毒防御'], '白名单': ['杀毒白名单'],
  '威胁情报': ['威胁情报','云威胁情报'], '云威胁情报': ['云威胁情报'],
  '未知威胁': ['未知威胁探测'], '5min': ['未知威胁探测'],
  '入侵防御': ['入侵防御','攻击检测率'], '漏洞规则': ['入侵防御'], '攻击检测': ['攻击检测率'], '攻击行为': ['入侵防御'],
  'DDoS': ['DDoS防护'], 'IPsec': ['VPN支持'], 'VPN': ['VPN支持'],
  '负载均衡': ['负载均衡'], '均衡': ['负载均衡'],
  '管理': ['管理方式'], '串口': ['管理方式'], 'SSH': ['管理方式'], 'SNMP': ['管理方式'],
  '电源': ['电源'], '热插拔': ['电源'], '冗余电源': ['电源'],
  'CPU': ['CPU信创要求'], '芯片': ['CPU信创要求'],
  '保修': ['保修服务'], '维保': ['保修服务'], '质保': ['保修服务'],
  '授权': ['合规认证'], '证书': ['合规认证'], '型号核准': ['合规认证'],
  '服务': ['保修服务','服务响应能力'],
};

function tokenizeChinese(text) {
  const cleaned = text.replace(/[（）()「」【】《》""''\s\-_\/\.\,，、：:；;。！？\?\!]/g, ' ');
  // 提取2-6字的连续中文片段和英文/数字词
  const tokens = [];
  const cnChunks = cleaned.match(/[\u4e00-\u9fff]{2,6}/g) || [];
  const enChunks = cleaned.match(/[a-zA-Z0-9]{2,}/g) || [];
  tokens.push(...cnChunks, ...enChunks.map(t => t.toUpperCase()));
  return tokens;
}

function enhancedSimilarity(tenderParam, productParamKey, tenderReq) {
  const tenderText = tenderParam.name + ' ' + tenderReq;

  // 1) 关键词映射匹配（越长的关键词越精确，优先级越高）
  let bestKwScore = 0;
  for (const [kw, targets] of Object.entries(KW_TO_PARAM)) {
    if (tenderText.includes(kw) && targets.includes(productParamKey)) {
      const kwScore = 0.85 + (kw.length * kw.length) / 200;
      if (kwScore > bestKwScore) bestKwScore = kwScore;
    }
  }
  if (bestKwScore > 0) return bestKwScore;

  // 2) 相互包含匹配
  const np = productParamKey.replace(/[★▲△\s]/g, '');
  const nn = tenderParam.name.replace(/[★▲△\s]/g, '');
  if (np === nn) return 0.95;
  if (np.includes(nn) || nn.includes(np)) return 0.85;

  // 3) Token级Jaccard（中文2-6字分词 vs 英文数字分词）
  const tA = tokenizeChinese(tenderParam.name + ' ' + tenderReq);
  const tB = tokenizeChinese(productParamKey);
  if (tA.length === 0 || tB.length === 0) return 0;
  const setA = new Set(tA), setB = new Set(tB);
  const inter = new Set([...setA].filter(x => setB.has(x)));
  const union = new Set([...setA, ...setB]);
  const tokenSim = union.size > 0 ? inter.size / union.size : 0;
  if (tokenSim > 0) return tokenSim;

  // 4) 字符级Jaccard兜底
  const ca = nn.replace(/[^a-zA-Z0-9\u4e00-\u9fff]/g, '');
  const cb = np.replace(/[^a-zA-Z0-9\u4e00-\u9fff]/g, '');
  if (ca.length < 2 || cb.length < 2) return 0;
  const csA = new Set(ca.split('')), csB = new Set(cb.split(''));
  const cInter = new Set([...csA].filter(x => csB.has(x)));
  const cUnion = new Set([...csA, ...csB]);
  return cUnion.size > 0 ? cInter.size / cUnion.size : 0;
}

function matchChaitinProducts(tenderParams, detectedTypes) {
  const isSecurityBid = detectedTypes.length > 0 ||
    tenderParams.some(p => /WAF|防火墙|漏洞|安全|检测|防护|蜜罐|日志|态势/i.test(p.name + p.requirement));

  const results = tenderParams.map(tender => {
    let bestMatch = null;
    let bestScore = 0;

    for (const product of CHAITIN_PRODUCTS) {
      const paramKeys = Object.keys(product.params);
      for (const key of paramKeys) {
        // 同时匹配参数名和参数值
        const score = enhancedSimilarity(tender, key, tender.requirement);
        if (score > bestScore) {
          bestScore = score;
          bestMatch = { product, paramKey: key, paramValue: product.params[key] };
        }
      }
    }

    const matchedProducts = new Set();
    for (const product of CHAITIN_PRODUCTS) {
      for (const key of Object.keys(product.params)) {
        if (enhancedSimilarity(tender, key, tender.requirement) > 0.15) {
          matchedProducts.add(product.productLine + ' ' + product.model);
          break;
        }
      }
    }

    if (bestMatch && bestScore > 0.15) {
      const product = bestMatch.product;
      const deviation = determineSecurityDeviation(tender, bestMatch.paramValue);
      return {
        paramId: tender.id,
        paramName: tender.name,
        tenderRequirement: tender.requirement,
        productLine: product.productLine,
        productModel: product.model,
        matchedParam: bestMatch.paramKey,
        productValue: bestMatch.paramValue.value,
        deviationType: deviation,
        matchScore: Math.round(bestScore * 100),
        isSubstantial: tender.isSubstantial,
        explanation: generateSecurityExplanation(tender, bestMatch.paramValue, deviation, product),
        recommendedProducts: [...matchedProducts].slice(0, 3),
        documentation: product.documentation.index,
      };
    }

    const recommendedForCategory = isSecurityBid ? findProductsByCategory(tender) : [];
    return {
      paramId: tender.id,
      paramName: tender.name,
      tenderRequirement: tender.requirement,
      productLine: recommendedForCategory.length > 0 ? recommendedForCategory[0].productLine : '待匹配',
      productModel: recommendedForCategory.length > 0 ? recommendedForCategory[0].model : '待匹配',
      matchedParam: '-',
      productValue: '待确认',
      deviationType: 'unconfirmed',
      matchScore: Math.round(bestScore * 100),
      isSubstantial: tender.isSubstantial,
      explanation: recommendedForCategory.length > 0
        ? `建议使用${recommendedForCategory[0].productLine}(${recommendedForCategory[0].model})，需人工确认具体参数`
        : '未找到匹配的长亭产品，需人工确认',
      recommendedProducts: recommendedForCategory.map(p => p.productLine + ' ' + p.model).slice(0, 3),
      documentation: '',
    };
  });

  return { comparisons: results, isSecurityBid };
}

function findProductsByCategory(tender) {
  const keywordMap = {
    'WAF': ['雷池 SafeLine'], '防火墙': ['雷池 SafeLine'], 'Web应用': ['雷池 SafeLine'],
    '漏洞扫描': ['洞鉴 XRay'], '漏洞': ['洞鉴 XRay'], '扫描器': ['洞鉴 XRay'],
    '主机安全': ['牧云 CloudWalker'], 'HIDS': ['牧云 CloudWalker'], 'EDR': ['牧云 CloudWalker'], '云安全': ['牧云 CloudWalker'], '容器': ['牧云 CloudWalker'],
    '蜜罐': ['谛听 D-Sensor'], '欺骗防御': ['谛听 D-Sensor'], '内网': ['谛听 D-Sensor'],
    '日志': ['万象 LogAxis'], 'SIEM': ['万象 LogAxis'], '审计': ['万象 LogAxis'], '态势': ['万象 LogAxis'],
    '攻击面': ['云图 CloudMap'], '暴露面': ['云图 CloudMap'],
    'BAS': ['御衡 YuHeng'], '入侵模拟': ['御衡 YuHeng'], '攻击模拟': ['御衡 YuHeng'],
  };
  const lines = [];
  for (const [kw, pl] of Object.entries(keywordMap)) {
    if (tender.name.includes(kw) || tender.requirement.includes(kw)) {
      lines.push(...pl);
    }
  }
  const unique = [...new Set(lines)];
  return CHAITIN_PRODUCTS.filter(p => unique.includes(p.productLine));
}

function determineSecurityDeviation(tender, productParam) {
  if (productParam.numeric === null) return 'none';
  const tenderNum = extractNumber(tender.requirement);
  if (tenderNum === null) return 'none';

  const req = tender.requirement;
  const isGreaterRequired = req.includes('≥') || req.includes('>') || req.includes('不低于') || req.includes('大于');
  const isLessRequired = req.includes('≤') || req.includes('<') || req.includes('不超过') || req.includes('小于');

  // 检测率和吞吐量等性能参数：越大越好
  const biggerBetter = ['检测率', '吞吐量', '并发', '速度', 'QPS', '带宽', '处理能力', '节点', '数量'];
  const smallerBetter = ['误报', '延迟', '资源占用', '功耗'];

  const isBB = biggerBetter.some(w => tender.name.includes(w) || tender.paramType === 'numeric_range');
  const isSB = smallerBetter.some(w => tender.name.includes(w));

  if (isSB) {
    // Smaller is better (误报率, 延迟等)
    return productParam.numeric <= tenderNum ? (productParam.numeric < tenderNum * 0.8 ? 'positive' : 'none') : 'negative';
  }

  // Bigger is better (检测率, 吞吐量等)
  if (isGreaterRequired || isBB) {
    return productParam.numeric >= tenderNum ? (productParam.numeric >= tenderNum * 1.2 ? 'positive' : 'none') : 'negative';
  }
  if (isLessRequired) {
    return productParam.numeric <= tenderNum ? 'none' : 'negative';
  }
  return productParam.numeric >= tenderNum ? 'none' : 'negative';
}

function generateSecurityExplanation(tender, productParam, deviation, product) {
  const d = deviation;
  if (d === 'positive') return `${product.productLine}(${productParam.value})优于招标要求(${tender.requirement})，正偏离，具有技术优势`;
  if (d === 'none') return `${product.productLine}(${productParam.value})满足招标要求(${tender.requirement})`;
  if (d === 'negative') return `${product.productLine}(${productParam.value})不满足招标要求(${tender.requirement})，负偏离，需关注`;
  return '需人工确认';
}

function extractNumber(s) {
  const match = s.match(/(\d+\.?\d*)/);
  return match ? parseFloat(match[1]) : null;
}

// ─── 评分与风险 ───
function calculateScores(comparisons, scoringRules, isSecurityBid) {
  if (scoringRules.length === 0) {
    scoringRules = [
      { id: uuidv4(), name: '技术参数响应度', maxScore: 30, ruleParams: { perDeviation: 3 } },
      { id: uuidv4(), name: '产品功能完备性', maxScore: 20, ruleParams: { levels: { '优': 20, '良': 14, '中': 8, '差': 3 } } },
      { id: uuidv4(), name: '企业资质与业绩', maxScore: 15, ruleParams: { base: 10 } },
      { id: uuidv4(), name: '实施方案', maxScore: 15, ruleParams: { levels: { '优': 15, '良': 10, '中': 6, '差': 2 } } },
      { id: uuidv4(), name: '售后服务', maxScore: 10, ruleParams: { perDeviation: -2 } },
      { id: uuidv4(), name: '价格分', maxScore: 10, ruleParams: { formula: 'price_ratio' } },
    ];
  }

  return scoringRules.map(rule => {
    const relatedComparisons = comparisons.filter(c =>
      !c.productLine || c.productLine !== '待匹配'
    );
    const negativeCount = relatedComparisons.filter(c => c.deviationType === 'negative').length;
    const positiveCount = relatedComparisons.filter(c => c.deviationType === 'positive').length;
    const unconfirmedCount = relatedComparisons.filter(c => c.deviationType === 'unconfirmed').length;

    if (rule.scoringType === 'qualitative') {
      const levels = rule.ruleParams?.levels || { '优': rule.maxScore, '良': Math.round(rule.maxScore * 0.7), '中': Math.round(rule.maxScore * 0.5) };
      const level = negativeCount === 0 && positiveCount > 3 ? '优' : negativeCount <= 2 ? '良' : '中';
      return {
        ruleId: rule.id, ruleName: rule.name, maxScore: rule.maxScore,
        actualScore: levels[level] || Math.round(rule.maxScore * 0.5),
        deductionReason: `${level}等(综合评估)`, optimizable: level !== '优',
      };
    }

    const perDeviation = (rule.ruleParams?.perDeviation) || 2;
    const deduction = negativeCount * perDeviation + unconfirmedCount * perDeviation * 0.5;
    const actualScore = Math.max(0, rule.maxScore - deduction);

    return {
      ruleId: rule.id, ruleName: rule.name, maxScore: rule.maxScore,
      actualScore: Math.round(actualScore),
      deductionReason: negativeCount > 0 ? `${negativeCount}项负偏离扣分` : unconfirmedCount > 0 ? `${unconfirmedCount}项待确认` : '全部参数满足要求',
      optimizable: actualScore < rule.maxScore,
    };
  });
}

function analyzeRisks(comparisons, qualifications) {
  const risks = [];

  for (const c of comparisons) {
    if (c.isSubstantial && c.deviationType === 'negative') {
      risks.push({ level: 'critical', type: '废标风险', description: `实质性条款"${c.paramName}"负偏离，可能导致废标`, isFatal: true, suggestion: '必须满足该条款或提供澄清说明' });
    }
    if (c.isSubstantial && c.deviationType === 'unconfirmed') {
      risks.push({ level: 'high', type: '实质性未确认', description: `实质性条款"${c.paramName}"符合性无法确认`, isFatal: false, suggestion: '尽快确认产品参数' });
    }
  }

  const negativeNonSubstantial = comparisons.filter(c => !c.isSubstantial && c.deviationType === 'negative');
  if (negativeNonSubstantial.length > 0) {
    risks.push({ level: 'medium', type: '得分风险', description: `${negativeNonSubstantial.length}项普通参数负偏离，可能导致${negativeNonSubstantial.length * 3}分以上扣分`, isFatal: false, suggestion: '评估产品选型或准备替代方案说明' });
  }

  const unconfirmed = comparisons.filter(c => c.deviationType === 'unconfirmed').length;
  if (unconfirmed > 3) {
    risks.push({ level: 'medium', type: '信息缺失', description: `${unconfirmed}条参数待确认，影响分析准确性`, isFatal: false, suggestion: '逐条确认参数匹配关系' });
  }

  const matched = comparisons.filter(c => c.deviationType !== 'unconfirmed').length;
  if (matched === 0) {
    risks.push({ level: 'high', type: '产品匹配失败', description: '所有参数均未能匹配到长亭产品，建议人工确认产品选型', isFatal: false, suggestion: '检查招标文件产品类型是否在长亭产品覆盖范围内' });
  }

  for (const q of qualifications) {
    if (q.isMandatory) {
      const certsCovered = CHAITIN_CERTS.filter(c => q.requirement.includes('CCRC') || q.requirement.includes('等保') || q.requirement.includes('ISO'));
      const covered = certsCovered.length > 0;
      risks.push({
        level: covered ? 'low' : 'critical',
        type: '资质门槛',
        description: `${q.name}${covered ? ' — 长亭已具备相关认证(' + certsCovered.map(c => c.name).join('、') + ')' : ' — 需确认是否满足'}`,
        isFatal: !covered,
        suggestion: covered ? '已具备相关资质' : '准备相关证明材料',
      });
    }
  }

  return risks;
}

function generateDecision(comparisons, scores, risks) {
  const fatalRisks = risks.filter(r => r.isFatal);
  if (fatalRisks.length > 0) return { level: 'not_recommend', label: '不建议投标', reason: `存在${fatalRisks.length}项废标风险` };

  const totalScore = scores.reduce((s, r) => s + r.actualScore, 0);
  const maxScore = scores.reduce((s, r) => s + r.maxScore, 0);
  const rate = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;

  if (rate >= 85) return { level: 'recommend', label: '强烈建议投标', reason: '产品匹配度高，技术优势明显' };
  if (rate >= 70) return { level: 'recommend', label: '建议投标', reason: '产品基本满足，建议重点准备' };
  if (rate >= 60) return { level: 'cautious', label: '谨慎投标', reason: '存在部分不满足项，建议整改后投标' };
  return { level: 'not_recommend', label: '不建议投标', reason: '得分率偏低或关键参数不满足' };
}

function getRecommendedProducts(comparisons) {
  const counts = {};
  for (const c of comparisons) {
    if (c.recommendedProducts) {
      for (const p of c.recommendedProducts) {
        counts[p] = (counts[p] || 0) + 1;
      }
    }
  }
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (sorted.length === 0) {
    const productCounts = {};
    for (const c of comparisons) {
      if (c.productLine && c.productLine !== '待匹配') {
        const key = `${c.productLine} ${c.productModel}`;
        productCounts[key] = (productCounts[key] || 0) + 1;
      }
    }
    return Object.entries(productCounts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => ({ name: k, count: v }));
  }
  return sorted.map(([name, count]) => ({ name, count }));
}

// ─── API ───
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: '请上传招标文件' });
    const file = req.file;
    const rawText = await extractRawText(file.buffer, file.mimetype, file.originalname);

    if (!rawText) {
      return res.json({ success: false, error: '文档内容无法解析，请确认文件格式。', fileName: file.originalname });
    }

    const parsed = parseSecurityTender(rawText);
    if (parsed.params.length === 0) {
      return res.json({
        success: false, error: '未能提取到技术参数。请确认招标文件包含技术参数/技术要求章节。',
        fileName: file.originalname, rawTextPreview: rawText.substring(0, 300),
      });
    }

    const { comparisons, isSecurityBid } = matchChaitinProducts(parsed.params, parsed.detectedProductTypes);
    const scores = calculateScores(comparisons, parsed.scoringRules, isSecurityBid);
    const risks = analyzeRisks(comparisons, parsed.qualifications);
    const decision = generateDecision(comparisons, scores, risks);
    const recommendedProducts = getRecommendedProducts(comparisons);

    const totalScore = scores.reduce((s, r) => s + r.actualScore, 0);
    const maxScore = scores.reduce((s, r) => s + r.maxScore, 0);
    const scoreRate = maxScore > 0 ? parseFloat(((totalScore / maxScore) * 100).toFixed(1)) : 0;

    return res.json({
      success: true,
      fileName: file.originalname,
      fileSize: file.size,
      parseTime: new Date().toISOString(),
      isSecurityBid,
      companyProfile: COMPANY_PROFILE,
      summary: {
        totalParams: parsed.params.length,
        matchedParams: comparisons.filter(c => c.deviationType !== 'unconfirmed').length,
        positiveDeviations: comparisons.filter(c => c.deviationType === 'positive').length,
        negativeDeviations: comparisons.filter(c => c.deviationType === 'negative').length,
        unconfirmedParams: comparisons.filter(c => c.deviationType === 'unconfirmed').length,
        substantialClauses: parsed.substantialClauses.length,
        qualificationItems: parsed.qualifications.length,
        detectedProductTypes: parsed.detectedProductTypes,
      },
      comparisons,
      recommendedProducts,
      scores,
      risks,
      decision: { ...decision, totalScore, maxScore, scoreRate },
      substantialClauses: parsed.substantialClauses,
      qualifications: parsed.qualifications,
      certifications: CHAITIN_CERTS,
    });
  } catch (err) {
    console.error('Analysis error:', err);
    return res.status(500).json({ success: false, error: `分析出错: ${err.message}` });
  }
});

app.get('/api/products', (_req, res) => {
  res.json({ products: CHAITIN_PRODUCTS, certifications: CHAITIN_CERTS, company: COMPANY_PROFILE });
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', version: '2.0.0', timestamp: new Date().toISOString() });
});

app.get('*', (_req, res) => {
  res.sendFile(join(__dirname, 'showcase', 'index.html'));
});

// ─── 全局错误处理（返回JSON，避免HTML错误页面） ───
app.use((err, _req, res, _next) => {
  console.error('Unhandled server error:', err);
  res.status(err.status || 500).json({
    success: false,
    error: err.message || '服务器内部错误，请重试',
  });
});

app.listen(PORT, () => {
  console.log(`长亭投标分析智能体 API running on http://localhost:${PORT}`);
});
