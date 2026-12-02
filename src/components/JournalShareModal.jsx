import React, { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { X, Download, Copy, Check, Sparkles } from 'lucide-react';

export default function JournalShareModal({ isOpen, onClose, journalData }) {
  const posterRef = useRef(null);
  const [isExporting, setIsExporting] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!isOpen || !journalData) return null;

  const totalMin = journalData.totalSteamMinutes || 0;
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  const timeStr = hours > 0 ? `${hours}小时 ${mins}分钟` : `${mins}分钟`;
  const cloudsCount = journalData.totalCloudsCount || Math.floor(totalMin / 60);
  const entries = journalData.entries || [];

  const handleDownloadImage = async () => {
    if (!posterRef.current) return;
    setIsExporting(true);
    try {
      const canvas = await html2canvas(posterRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#FBF8F1',
      });
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `软软天空手账-${journalData.dateKey || 'today'}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to export poster:', err);
      alert('生成图片失败，请重试');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyPoem = () => {
    const text = journalData.eveningReport?.poem
      ? `${journalData.eveningReport.poem}\n\n${journalData.eveningReport.closingQuote || ''}`
      : `岁岁年年，碎碎念念，云卷云舒，幸而有你。\n今日专注：${timeStr}，凝结 ${cloudsCount} 朵云。`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="share-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header-actions">
          <span className="modal-tag">✨ 朋友圈手账长卡片</span>
          <button className="icon-close-btn" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* 可下载的海报本体 */}
        <div className="poster-preview-wrapper">
          <div className="journal-poster-card" ref={posterRef}>
            {/* 顶部彩色和纸胶带 */}
            <div className="washi-tape tape-left"></div>
            <div className="washi-tape tape-right"></div>

            {/* 头部日期 */}
            <div className="poster-header">
              <div className="poster-date">📅 {journalData.dateDisplay}</div>
              {journalData.dawnTime && (
                <div className="poster-dawn">🌅 朝霞破晓 {journalData.dawnTime}</div>
              )}
            </div>

            {/* 核心大字：今日累计沉浸专注 */}
            <div className="poster-hero-stat">
              <div className="stat-sub">🌟 今日累计沉浸专注</div>
              <div className="stat-main-time">【 {timeStr} 】</div>
              <div className="stat-cloud-count">☁️ 为天空播撒了 {cloudsCount} 朵云</div>
            </div>

            {/* 今日做成的小事列表 */}
            <div className="poster-section-title">⛅ 今日做成的小事 (Footprints)</div>
            <div className="poster-entries-list">
              {entries.length === 0 ? (
                <div className="empty-poster-entry">今天度过了安适的一天，软软在云端一直陪着你。</div>
              ) : (
                entries.slice(0, 5).map((entry, idx) => (
                  <div key={entry.id || idx} className="poster-entry-item">
                    <div className="entry-row">
                      <span className="entry-num">{idx + 1}.</span>
                      <span className="entry-title">[{entry.title || '专注'}]</span>
                      <span className="entry-dur">+{entry.immerseMin || 25}m</span>
                    </div>
                    {entry.stampQuote && (
                      <div className="entry-quote">🐾 {entry.stampQuote}</div>
                    )}
                  </div>
                ))
              )}
            </div>

            {/* 软软晚霞落款信 */}
            <div className="poster-sunset-letter">
              <div className="letter-title">🐾 软软的晚霞落款</div>
              <div className="letter-body">
                “夕阳西下，天边的晚霞正是为你披上的斗篷。
                今天你一共呼唤了本云 {entries.length} 次，播撒了 {timeStr} 水争气。
                那些走神和犹豫都被我接住了，每一分钟你都在用力发光。”
              </div>
            </div>

            {/* 底部金句 */}
            <div className="poster-footer">
              <div>岁岁年年，碎碎念念，云卷云舒，幸而有你。</div>
              <div className="footer-brand">☁️ 软软 · 你的专属手账云</div>
            </div>
          </div>
        </div>

        {/* 底部操作按钮 */}
        <div className="poster-actions-bar">
          <button
            className="btn-download-poster"
            onClick={handleDownloadImage}
            disabled={isExporting}
          >
            <Download size={18} />
            {isExporting ? '正在生成手账图片...' : '保存手账长卡片 (发朋友圈)'}
          </button>
          <button className="btn-copy-poem" onClick={handleCopyPoem}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? '已复制文案' : '复制晚霞文案'}
          </button>
        </div>
      </div>
    </div>
  );
}
