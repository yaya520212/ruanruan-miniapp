import React, { useState } from 'react';
import { Sparkles, CheckCircle2, Clock, Plus, Flame, Star, ChevronRight } from 'lucide-react';
import { playPopSound, playTsundereBoing } from '../utils/soundEffects';

export default function TodayActivityTracker({ 
  cloudList = [], 
  onQuickAction = () => {},
  onOpenJournal = () => {} 
}) {
  const [quickWishText, setQuickWishText] = useState('');
  const [isAddingWish, setIsAddingWish] = useState(false);

  // 提取沉浸事件
  const immerseEvents = cloudList.filter(c => c.cloudType === 'immerse');
  const count = immerseEvents.length;

  const handleAddWish = (e) => {
    e.preventDefault();
    if (!quickWishText.trim()) return;
    playTsundereBoing();
    onQuickAction(`我今天打算做这件事：${quickWishText.trim()}`);
    setQuickWishText('');
    setIsAddingWish(false);
  };

  return (
    <div className="today-activity-tracker-card animate-fade-in">
      {/* 顶部指示条 */}
      <div className="tracker-top-row">
        <div className="tracker-left-stat">
          <div className="stat-flame-icon">
            <Flame size={16} className={count > 0 ? "text-warm animate-bounce-subtle" : "text-muted"} />
          </div>
          <div className="stat-text-wrap">
            <span className="stat-label">今日微光足迹</span>
            <span className="stat-count-badge">
              {count > 0 ? `已做成 ${count} 件小事` : '等待点亮第一朵云'}
            </span>
          </div>
        </div>

        <button 
          type="button" 
          className="view-journal-quick-btn"
          onClick={() => {
            playPopSound();
            onOpenJournal();
          }}
          title="查看完整云朵手账"
        >
          <span>手账本 ({cloudList.length})</span>
          <ChevronRight size={14} />
        </button>
      </div>

      {/* 中部：今天做了什么事的水平星轨卡片 */}
      <div className="footprints-scroll-lane">
        {immerseEvents.length === 0 ? (
          <div className="empty-footprints-banner">
            <span className="banner-cloud">☁️</span>
            <span className="banner-text">今天还没有记录小事？无论写了1行代码还是背了3个单词，快告诉软软吧！</span>
          </div>
        ) : (
          <div className="footprints-pill-list">
            {immerseEvents.map((item, idx) => (
              <div 
                key={item.id || idx} 
                className="footprint-event-pill animate-pop-in"
                onClick={() => {
                  playPopSound();
                  onOpenJournal();
                }}
                title={item.stampQuote || item.title}
              >
                <span className="pill-dot">✨</span>
                <span className="pill-title">{item.title}</span>
                <span className="pill-duration">{item.durationMin}m</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 底部：随手记一个小目标 / 随手打卡微开关 */}
      <div className="tracker-quick-wish-bar">
        {isAddingWish ? (
          <form className="quick-wish-form animate-fade-in" onSubmit={handleAddWish}>
            <input
              type="text"
              className="quick-wish-input"
              placeholder="今天打算顺手搞定什么？(例如: 写2段引言)..."
              value={quickWishText}
              onChange={(e) => setQuickWishText(e.target.value)}
              autoFocus
            />
            <button type="submit" className="quick-wish-submit" disabled={!quickWishText.trim()}>
              挂上天空
            </button>
            <button 
              type="button" 
              className="quick-wish-cancel" 
              onClick={() => setIsAddingWish(false)}
            >
              取消
            </button>
          </form>
        ) : (
          <button 
            type="button" 
            className="add-wish-trigger-btn"
            onClick={() => {
              playPopSound();
              setIsAddingWish(true);
            }}
          >
            <Plus size={14} />
            <span>立个今日微小行动 · 挂上天空让软软盯你</span>
          </button>
        )}
      </div>
    </div>
  );
}
