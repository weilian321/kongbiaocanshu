document.addEventListener('DOMContentLoaded', function () {
  // ===== Original Showcase Effects =====
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      tabBtns.forEach((b) => b.classList.remove('active'));
      tabContents.forEach((c) => c.classList.remove('active'));
      btn.classList.add('active');
      const tabId = btn.getAttribute('data-tab');
      const tabContent = document.getElementById(tabId);
      if (tabContent) tabContent.classList.add('active');
    });
  });

  const navLinks = document.querySelectorAll('.nav a');
  navLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetId = link.getAttribute('href').substring(1);
      const target = document.getElementById(targetId);
      if (target) {
        const navHeight = document.querySelector('.nav').offsetHeight;
        const targetPosition = target.getBoundingClientRect().top + window.pageYOffset - navHeight - 20;
        window.scrollTo({ top: targetPosition, behavior: 'smooth' });
      }
    });
  });

  const sections = document.querySelectorAll('.section[id]');
  const navHeight = document.querySelector('.nav').offsetHeight;
  function onScroll() {
    let current = '';
    sections.forEach((section) => {
      const sectionTop = section.offsetTop - navHeight - 100;
      if (window.pageYOffset >= sectionTop) {
        current = section.getAttribute('id');
      }
    });
    navLinks.forEach((link) => {
      link.style.borderBottomColor = 'transparent';
      link.style.color = '';
      if (link.getAttribute('href') === '#' + current) {
        link.style.borderBottomColor = 'var(--primary)';
        link.style.color = 'var(--primary)';
      }
    });
  }
  window.addEventListener('scroll', onScroll);

  const metricValues = document.querySelectorAll('.metric-value');
  const metricObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
      }
    });
  }, { threshold: 0.5 });
  metricValues.forEach((el) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(20px)';
    el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
    metricObserver.observe(el);
  });

  const cards = document.querySelectorAll('.overview-card, .tool-card, .feature-item, .scenario-card, .metric-card');
  const cardObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.style.opacity = '1';
          entry.target.style.transform = 'translateY(0)';
        }
      });
    },
    { threshold: 0.1 }
  );
  cards.forEach((el, i) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    el.style.transition = `opacity 0.5s ease ${i * 0.05}s, transform 0.5s ease ${i * 0.05}s`;
    cardObserver.observe(el);
  });

  const wfSteps = document.querySelectorAll('.wf-step');
  wfSteps.forEach((step) => {
    step.addEventListener('mouseenter', () => {
      step.querySelector('.wf-step-num').style.transform = 'scale(1.15)';
      step.querySelector('.wf-step-num').style.boxShadow = '0 4px 12px rgba(26,115,232,0.4)';
    });
    step.addEventListener('mouseleave', () => {
      step.querySelector('.wf-step-num').style.transform = 'scale(1)';
      step.querySelector('.wf-step-num').style.boxShadow = 'none';
    });
  });

  const kbNodes = document.querySelectorAll('.kb-node');
  let pulseIndex = 0;
  setInterval(() => {
    kbNodes.forEach((n) => n.style.boxShadow = 'none');
    if (kbNodes[pulseIndex]) {
      kbNodes[pulseIndex].style.boxShadow = '0 0 20px rgba(26,115,232,0.3)';
      kbNodes[pulseIndex].style.transition = 'box-shadow 0.3s ease';
    }
    pulseIndex = (pulseIndex + 1) % kbNodes.length;
  }, 1500);

  // ===== Result Tabs Switching =====
  document.addEventListener('click', (e) => {
    if (e.target.classList.contains('rtab-btn')) {
      const rtabBtns = document.querySelectorAll('.rtab-btn');
      const rtabContents = document.querySelectorAll('.rtab-content');
      rtabBtns.forEach((b) => b.classList.remove('active'));
      rtabContents.forEach((c) => c.classList.remove('active'));
      e.target.classList.add('active');
      const tabId = e.target.getAttribute('data-rtab');
      const tabContent = document.getElementById('rtab-' + tabId);
      if (tabContent) tabContent.classList.add('active');
    }
  });

  // ===== File Upload Demo =====
  const uploadArea = document.getElementById('uploadArea');
  const fileInput = document.getElementById('fileInput');
  const uploadBtn = document.getElementById('uploadBtn');
  const demoStatus = document.getElementById('demoStatus');
  const statusText = document.getElementById('statusText');
  const progressFill = document.getElementById('progressFill');
  const demoError = document.getElementById('demoError');
  const demoResults = document.getElementById('demoResults');

  if (!uploadArea || !fileInput) return;

  uploadBtn.addEventListener('click', () => fileInput.click());
  uploadArea.addEventListener('click', (e) => {
    if (e.target !== uploadBtn) fileInput.click();
  });

  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
  });
  uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('drag-over');
  });
  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
    const files = e.dataTransfer.files;
    if (files.length > 0) uploadFile(files[0]);
  });

  fileInput.addEventListener('change', () => {
    if (fileInput.files.length > 0) uploadFile(fileInput.files[0]);
  });

  const resetBtn = document.getElementById('resetBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      demoResults.style.display = 'none';
      demoError.style.display = 'none';
      demoStatus.style.display = 'none';
      uploadArea.style.display = 'block';
      fileInput.value = '';
    });
  }

  async function uploadFile(file) {
    const validExts = /\.(pdf|docx?|txt)$/i;
    if (!validExts.test(file.name)) {
      showError('不支持的文件格式，请上传 PDF、Word 或 TXT 文件');
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      showError('文件大小超过 50MB 限制');
      return;
    }

    uploadArea.style.display = 'none';
    demoError.style.display = 'none';
    demoResults.style.display = 'none';
    demoStatus.style.display = 'block';
    statusText.textContent = '正在解析招标文件...';
    progressFill.style.width = '0';
    progressFill.style.animation = 'none';
    requestAnimationFrame(() => {
      progressFill.style.animation = 'progressAnim 2s ease-in-out forwards';
    });

    const statusMessages = [
      '正在解析招标文件...',
      '正在提取技术参数...',
      '正在匹配产品参数库...',
      '正在进行符合性比对...',
      '正在计算得分...',
      '正在分析风险...',
      '正在生成分析报告...',
    ];
    let msgIdx = 0;
    const msgInterval = setInterval(() => {
      msgIdx = Math.min(msgIdx + 1, statusMessages.length - 1);
      statusText.textContent = statusMessages[msgIdx];
    }, 800);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const resp = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await resp.json();

      clearInterval(msgInterval);

      if (!data.success) {
        showError(data.error || '分析失败，请重试');
        uploadArea.style.display = 'block';
        demoStatus.style.display = 'none';
        return;
      }

      statusText.textContent = '分析完成！';
      progressFill.style.width = '100%';
      progressFill.style.animation = 'none';

      setTimeout(() => {
        demoStatus.style.display = 'none';
        uploadArea.style.display = 'none';
        renderResults(data);
      }, 600);
    } catch (err) {
      clearInterval(msgInterval);
      showError('网络请求失败: ' + (err.message || '请检查服务器连接'));
      uploadArea.style.display = 'block';
      demoStatus.style.display = 'none';
    }
  }

  function showError(msg) {
    demoError.style.display = 'block';
    demoError.innerHTML = '<p>' + escapeHtml(msg) + '</p>';
  }

  function renderResults(data) {
    demoResults.style.display = 'block';
    demoResults.scrollIntoView({ behavior: 'smooth', block: 'start' });

    const d = data.decision;
    const decisionEl = document.getElementById('resultDecision');
    decisionEl.textContent = d.label + ' - ' + (d.reason || '');
    decisionEl.className = 'result-decision ' + d.level;
    document.getElementById('resultTitle').textContent = data.fileName + ' - 长亭投标分析结果';

    const summary = data.summary;
    const prodCount = data.recommendedProducts ? data.recommendedProducts.length : 0;

    let summaryHTML =
      '<div class="summary-item"><div class="s-val">' + summary.totalParams + '</div><div class="s-label">提取参数项</div></div>' +
      '<div class="summary-item"><div class="s-val success">' + summary.matchedParams + '</div><div class="s-label">已匹配</div></div>' +
      '<div class="summary-item"><div class="s-val success">' + summary.positiveDeviations + '</div><div class="s-label">正偏离</div></div>' +
      '<div class="summary-item"><div class="s-val danger">' + summary.negativeDeviations + '</div><div class="s-label">负偏离</div></div>' +
      '<div class="summary-item"><div class="s-val warning">' + summary.unconfirmedParams + '</div><div class="s-label">待确认</div></div>' +
      '<div class="summary-item"><div class="s-val">' + d.totalScore + '<span style="font-size:14px;font-weight:400">/' + d.maxScore + '</span></div><div class="s-label">预估得分 (' + d.scoreRate + '%)</div></div>';

    document.getElementById('resultSummary').innerHTML = summaryHTML;

    if (data.recommendedProducts && data.recommendedProducts.length > 0) {
      const prodHTML = data.recommendedProducts.map(p =>
        '<div class="summary-item" style="background:#eff6ff;border-color:#bfdbfe"><div class="s-val" style="font-size:15px">' + escapeHtml(p.name) + '</div><div class="s-label">推荐产品 (' + p.count + '项匹配)</div></div>'
      ).join('');
      document.getElementById('resultSummary').innerHTML += prodHTML;
    }

    renderComparisonTable(data.comparisons);
    renderScoresTable(data.scores);
    renderRisksTable(data.risks);
    renderClausesTable(data.substantialClauses, data.qualifications);
  }

  function renderComparisonTable(comparisons) {
    const deviationLabels = { positive: '正偏离', none: '无偏离', negative: '负偏离', unconfirmed: '待确认' };
    const deviationClasses = { positive: 'positive', none: 'none', negative: 'negative', unconfirmed: 'unconfirmed' };

    let html = '<table><thead><tr><th>#</th><th>招标参数</th><th>招标要求</th><th>长亭产品</th><th>产品型号</th><th>产品值</th><th>偏离</th><th>匹配度</th><th>说明</th></tr></thead><tbody>';
    comparisons.forEach((c, i) => {
      html += '<tr>' +
        '<td>' + (i + 1) + '</td>' +
        '<td><strong>' + escapeHtml(c.paramName) + '</strong>' + (c.isSubstantial ? ' <span class="fatal-tag">*实质性</span>' : '') + '</td>' +
        '<td>' + escapeHtml(c.tenderRequirement) + '</td>' +
        '<td><strong>' + escapeHtml(c.productLine || '-') + '</strong></td>' +
        '<td>' + escapeHtml(c.productModel || '-') + '</td>' +
        '<td>' + escapeHtml(c.productValue) + '</td>' +
        '<td><span class="badge ' + deviationClasses[c.deviationType] + '">' + deviationLabels[c.deviationType] + '</span></td>' +
        '<td>' + c.matchScore + '%</td>' +
        '<td style="max-width:200px">' + escapeHtml(c.explanation) + (c.documentation ? '<br><small style="color:#94a3b8">佐证: ' + escapeHtml(c.documentation) + '</small>' : '') + '</td>' +
        '</tr>';
    });
    html += '</tbody></table>';
    document.getElementById('comparisonTable').innerHTML = html;
  }

  function renderScoresTable(scores) {
    let html = '<table><thead><tr><th>评分项</th><th>满分</th><th>实际得分</th><th>扣分原因</th><th>可优化</th></tr></thead><tbody>';
    scores.forEach((s) => {
      html += '<tr>' +
        '<td><strong>' + escapeHtml(s.ruleName) + '</strong></td>' +
        '<td>' + s.maxScore + '</td>' +
        '<td><strong>' + s.actualScore + '</strong></td>' +
        '<td>' + escapeHtml(s.deductionReason) + '</td>' +
        '<td>' + (s.optimizable ? '是' : '否') + '</td>' +
        '</tr>';
    });
    html += '</tbody></table>';
    document.getElementById('scoresTable').innerHTML = html;
  }

  function renderRisksTable(risks) {
    if (risks.length === 0) {
      document.getElementById('risksTable').innerHTML = '<div style="padding:24px;text-align:center;color:var(--success)">未发现重大风险</div>';
      return;
    }
    const levelLabels = { critical: '废标级', high: '高危', medium: '中危', low: '低危' };
    let html = '<table><thead><tr><th>风险等级</th><th>类型</th><th>描述</th><th>是否废标</th><th>建议</th></tr></thead><tbody>';
    risks.forEach((r) => {
      html += '<tr>' +
        '<td><span class="risk-badge ' + r.level + '">' + (levelLabels[r.level] || r.level) + '</span></td>' +
        '<td>' + escapeHtml(r.type) + '</td>' +
        '<td>' + escapeHtml(r.description) + '</td>' +
        '<td>' + (r.isFatal ? '<span class="fatal-tag">是</span>' : '否') + '</td>' +
        '<td>' + escapeHtml(r.suggestion || '') + '</td>' +
        '</tr>';
    });
    html += '</tbody></table>';
    document.getElementById('risksTable').innerHTML = html;
  }

  function renderClausesTable(clauses, qualifications) {
    let html = '<h4 style="margin-bottom:12px">实质性条款</h4>';
    if (clauses && clauses.length > 0) {
      html += '<table><thead><tr><th>#</th><th>条款内容</th><th>风险等级</th></tr></thead><tbody>';
      clauses.forEach((c, i) => {
        html += '<tr><td>' + (i + 1) + '</td><td>' + escapeHtml(c.content) + '</td><td><span class="risk-badge ' + c.riskLevel + '">' + c.riskLevel + '</span></td></tr>';
      });
      html += '</tbody></table>';
    } else {
      html += '<div style="padding:16px;color:var(--text-secondary)">未提取到实质性条款</div>';
    }

    html += '<h4 style="margin:20px 0 12px">资质门槛</h4>';
    if (qualifications && qualifications.length > 0) {
      html += '<table><thead><tr><th>#</th><th>资质名称</th><th>要求</th><th>是否必须</th></tr></thead><tbody>';
      qualifications.forEach((q, i) => {
        html += '<tr><td>' + (i + 1) + '</td><td><strong>' + escapeHtml(q.name) + '</strong></td><td>' + escapeHtml(q.requirement) + '</td><td>' + (q.isMandatory ? '<span class="fatal-tag">必须</span>' : '建议') + '</td></tr>';
      });
      html += '</tbody></table>';
    } else {
      html += '<div style="padding:16px;color:var(--text-secondary)">未提取到资质门槛要求</div>';
    }

    document.getElementById('clausesTable').innerHTML = html;
  }

  function escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
});
