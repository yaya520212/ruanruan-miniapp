import React, { useState } from 'react';
import { X, Sparkles, Share2, Download, Check, Heart, Sun, Moon } from 'lucide-react';
import confetti from 'canvas-confetti';
import { playEveningChime, playPopSound } from '../utils/soundEffects';

export default function EveningModal({ isOpen = false, report = null, onClose = () => {} }) {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !report) return null;

  const triggerConfetti = () => {
    playEveningChime();
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#FFAAA6', '#FF8E72', '#A2D2FF', '#FFEAA7', '#D6A2E8']
    });
  };

  const handleCopyText = () => {
    playPopSound();
    const shareText = `☁️ 软软 · 今日份生长痕迹 (${report.dateStr})\n\n` +
      `✨ 沉浸时光: ${report.immerseHours} 小时\n` +
      `🌸 漂流小憩: ${report.totalDriftMin} 分钟\n` +
      `⏳ 拯救内耗: ${report.savedHours} 小时\n` +
      `🌟 今天我体验了 ${report.extraHours} 个小时的人生！\n\n` +
      `${report.poem}\n\n` +
      `${report.closingQuote}`;

    navigator.clipboard.writeText(shareText).then(() => {
      setCopied(true);
      triggerConfetti();
      setTimeout(() => setCopied(false), 2500);
    });
  };

  return (
    <div className="ruanruan-modal-backdrop animate-fade-in">
      <div className="evening-report-card animate-scale-up">
        {/* 关闭按钮 */}
        <button className="modal-close-btn" onClick={onClose}>
          <X size={20} />
        </button>

        {/* 晚霞头部 */}
        <div className="sunset-header">
          <div className="sunset-halo-art">
            <span className="sunset-sun">🌇</span>
            <div className="twinkling-stars">
              <span className="star star-1">✨</span>
              <span className="star star-2">⭐</span>
              <span className="star star-3">✨</span>
            </div>
          </div>
          <h2 className="sunset-title">今日份生长痕迹</h2>
          <div className="sunset-date">{report.dateStr} · 披上晚霞</div>
        </div>

        {/* 核心亮点：第 25 个小时 */}
        <div className="extra-hour-hero-card">
          <div className="hero-badge">
            <Sparkles size={14} /> 时间魔法生效
          </div>
          <div className="hero-number-row">
            <span className="hero-text-prefix">今天成功体验了</span>
            <span className="hero-large-number">{report.extraHours}</span>
            <span className="hero-text-suffix">小时的人生</span>
          </div>
          <div className="hero-subtext">
            从自我内耗中夺回 <strong>+{report.savedHours}h</strong>，每一分钟都被温柔接住
          </div>
        </div>

        {/* 数据三联卡 */}
        <div className="sunset-stats-grid">
          <div className="stat-card blue">
            <div className="stat-icon">🌊</div>
            <div className="stat-value">{report.immerseHours} <span className="unit">h</span></div>
            <div className="stat-label">深度沉浸</div>
          </div>
          <div className="stat-card pink">
            <div className="stat-icon">🌸</div>
            <div className="stat-value">{report.totalDriftMin} <span className="unit">m</span></div>
            <div className="stat-label">战术回血</div>
          </div>
          <div className="stat-card gold">
            <div className="stat-icon">💬</div>
            <div className="stat-value">{report.interactionsCount} <span className="unit">次</span></div>
            <div className="stat-label">思绪梳理</div>
          </div>
        </div>

        {/* 软软散文诗复盘 */}
        <div className="sunset-poem-box">
          <div className="poem-badge">☁️ 软软的晚间来信</div>
          <div className="poem-text">
            {report.poem.split('\n\n').map((para, i) => (
              <p key={i} className="poem-p">{para}</p>
            ))}
          </div>
          <div className="closing-blessing">
            {report.closingQuote}
          </div>
        </div>

        {/* 底部操作按钮 */}
        <div className="sunset-footer-actions">
          <button className="sunset-action-btn primary" onClick={handleCopyText}>
            {copied ? <Check size={18} /> : <Share2 size={18} />}
            <span>{copied ? '已复制手账文案到剪贴板！' : '复制打卡文案 / 分享'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
