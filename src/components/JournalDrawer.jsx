import React, { useState } from 'react';
import { ChevronUp, ChevronDown, Sparkles, BookOpen, Clock, Heart, Coffee } from 'lucide-react';
import { playPopSound } from '../utils/soundEffects';

export default function JournalDrawer({ cloudList = [], isOpen = false, onToggle = () => {} }) {
  const [activeTab, setActiveTab] = useState('timeline'); // 'timeline' or 'stats'

  // 计算总时间统计
  let totalImmerseMin = 0;
  let totalDriftMin = 0;
  let totalSavedMin = 0;

  cloudList.forEach((c) => {
    if (c.cloudType === 'immerse') {
      totalImmerseMin += c.durationMin;
      totalSavedMin += (c.savedMin || 10);
    } else {
      totalDriftMin += c.durationMin;
    }
  });

  const immerseHours = (totalImmerseMin / 60).toFixed(1);
  const savedHours = (totalSavedMin / 60).toFixed(1);

  return (
    <div className={`ruanruan-journal-drawer ${isOpen ? 'is-open' : 'is-closed'}`}>
      {/* 顶部抽屉把手栏 */}
      <div 
        className="drawer-handle-bar"
        onClick={() => {
          playPopSound();
          onToggle(!isOpen);
        }}
      >
        <div className="handle-grip-pill"></div>
        <div className="handle-content">
          <div className="handle-left">
            <BookOpen size={18} className="journal-icon" />
            <span className="handle-title">云朵手账本</span>
            <span className="handle-badge">{cloudList.length} 朵云已珍藏</span>
          </div>
          <div className="handle-right">
            <span className="handle-hint">{isOpen ? '轻触收起' : '上滑展开'}</span>
            {isOpen ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
          </div>
        </div>
      </div>

      {/* 手账纸质内容区 */}
      <div className="drawer-paper-container">
        {/* 顶部胶带装饰 */}
        <div className="washi-tape tape-top-left"></div>
        <div className="washi-tape tape-top-right"></div>

        {/* 手账 Header */}
        <div className="journal-header-area">
          <div className="journal-date-tag">
            📅 {new Date().toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric', weekday: 'short' })} 的天空记录
          </div>
          <div className="journal-stats-summary-pill">
            <span className="stat-pill-item blue">
              <Sparkles size={13} /> 沉浸 {immerseHours}h
            </span>
            <span className="stat-pill-item pink">
              <Coffee size={13} /> 漂流 {totalDriftMin}m
            </span>
            <span className="stat-pill-item green">
              <Heart size={13} /> 多赚 {savedHours}h
            </span>
          </div>
        </div>

        {/* 云朵时间轴手账内容 */}
        <div className="journal-timeline-scroll">
          {cloudList.length === 0 ? (
            <div className="empty-journal-state">
              <div className="empty-cloud-sketch">☁️✨</div>
              <p className="empty-title">手账本还是空白的呢</p>
              <p className="empty-sub">长按下方麦克风呼唤软软，随时为你贴上第一朵发光云朵！</p>
            </div>
          ) : (
            <div className="journal-stickers-grid">
              {cloudList.map((item, index) => {
                const isImmerse = item.cloudType === 'immerse';

                return (
                  <div 
                    key={item.id || index} 
                    className={`journal-cloud-card ${isImmerse ? 'immerse-card' : 'drift-card'} animate-pop-in`}
                    style={{ animationDelay: `${index * 0.05}s` }}
                  >
                    {/* 左侧时间与云朵徽章 */}
                    <div className="card-header-row">
                      <div className="cloud-type-tag">
                        {isImmerse ? (
                          <span className="type-badge blue">☁️ 沉浸云 +{item.durationMin}min</span>
                        ) : (
                          <span className="type-badge pink">🌸 漂流云 +{item.durationMin}min</span>
                        )}
                      </div>
                      <div className="cloud-time-stamp">
                        <Clock size={12} /> {item.timeStr}
                      </div>
                    </div>

                    {/* 事件主题 */}
                    <div className="cloud-card-title">
                      {item.title}
                    </div>

                    {/* 用户原声碎片 */}
                    {item.rawVoice && (
                      <div className="cloud-raw-voice-snippet">
                        <span className="quote-mark">“</span>
                        {item.rawVoice}
                        <span className="quote-mark">”</span>
                      </div>
                    )}

                    {/* 软软傲娇手写印章批注 */}
                    {item.stampQuote && (
                      <div className="ruanruan-handwritten-stamp">
                        <div className="stamp-icon">🐾</div>
                        <div className="stamp-text">{item.stampQuote}</div>
                      </div>
                    )}

                    {/* 时间滤镜说明 */}
                    {item.distractionNote && (
                      <div className="time-filter-mini-note">
                        ✨ {item.distractionNote}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
