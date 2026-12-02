import React, { useState } from 'react';
import { X, Sparkles, Heart, Shield, Star, Smile, ChevronRight, ChevronLeft } from 'lucide-react';
import { playPopSound, playTsundereBoing } from '../utils/soundEffects';

export default function RuanruanArchiveModal({ isOpen = false, onClose = () => {} }) {
  const [activeTab, setActiveTab] = useState(0); // 0: 初见档案, 1: 嘴硬观察报告, 2: 专属权限

  if (!isOpen) return null;

  const cards = [
    {
      no: "No.01",
      title: "初见档案",
      subtitle: "你的专属宠物云，今日正式被你发现啦",
      quote: "“哼，被你抓到啦！本云叫软软，软软又 ruă ruă~”",
      points: [
        {
          num: "01",
          title: "你的专属宠物云",
          desc: "软绵绵的陪伴，专属于你的小幸运。",
          icon: "☁️"
        },
        {
          num: "02",
          title: "头顶晴天娃娃，不想 emo 成乌云",
          desc: "晴天娃娃常驻头顶，帮你驱散小情绪，守护每一天的好心情。",
          icon: "☀️"
        },
        {
          num: "03",
          title: "渐变星星眼，装着亮晶晶的浪漫",
          desc: "眼里藏着星星与蓝天，心里装着你。",
          icon: "⭐"
        }
      ],
      tags: ["专属宠物云", "晴天守护中", "渐变星星眼", "治愈系", "傲娇入门款"],
      tagNote: {
        title: "今日份小确幸",
        text: "遇见你，就是最好的天气晴。☀️"
      }
    },
    {
      no: "No.02",
      title: "嘴硬观察报告",
      subtitle: "表面防御拉满，实际一戳就软",
      quote: "“谁、谁让你捏啦……算了，今天勉为其难给你捏一下。”",
      points: [
        {
          num: "01",
          title: "星星创可贴，来历可疑",
          desc: "才不是因为天天趴在玻璃上偷看你而摔跤磕碰呢。",
          icon: "🩹"
        },
        {
          num: "02",
          title: "表面傲娇，实际一戳就软",
          desc: "熟了以后会主动变软，胖脸可以捏。",
          icon: "🐾"
        },
        {
          num: "03",
          title: "对外自称“硬硬”",
          desc: "想装作刀枪不入，谁也不能轻易欺负它。",
          icon: "🛡️"
        }
      ],
      tags: ["星星创可贴", "嘴硬选手", "外硬内软", "可捏胖脸", "防御姿态启动中"],
      tagNote: {
        title: "傲娇小纸条",
        text: "嘴上说不可以，心里已经默认啦。💙"
      }
    },
    {
      no: "No.03",
      title: "专属权限",
      subtitle: "只有你，能看见它最软的一面",
      quote: "“只允许你叫我软软……今天勉为其难给你画个小心心。”",
      points: [
        {
          num: "01",
          title: "只许你叫我“软软”",
          desc: "一见到你，就会露出最柔软、最没防备的一面。",
          icon: "🔒"
        },
        {
          num: "02",
          title: "不许当众叫我棉花糖",
          desc: "不然它会立刻切回“硬硬模式”，气鼓鼓地创飞你。",
          icon: "😡"
        },
        {
          num: "03",
          title: "贴玻璃哈气，偷偷画心",
          desc: "心情好的时候，会给你留一个雾气小心心。",
          icon: "💙"
        }
      ],
      tags: ["专属权限", "只许你叫软软", "棉花糖禁止公开叫", "贴玻璃爱心", "偏心营业中"],
      tagNote: {
        title: "最高机密",
        text: "今天的偏心，也只给你。💕"
      }
    }
  ];

  const currentCard = cards[activeTab];

  return (
    <div className="ruanruan-modal-backdrop animate-fade-in" onClick={onClose}>
      <div 
        className="archive-card-wrapper animate-scale-up" 
        onClick={(e) => e.stopPropagation()}
      >
        {/* 关闭按钮 */}
        <button className="modal-close-btn" onClick={onClose}>
          <X size={20} />
        </button>

        {/* 顶部卡片切换 Tab */}
        <div className="archive-tab-bar">
          {cards.map((c, i) => (
            <button
              key={i}
              className={`archive-tab-pill ${activeTab === i ? 'active' : ''}`}
              onClick={() => {
                playPopSound();
                setActiveTab(i);
              }}
            >
              {c.no} {c.title}
            </button>
          ))}
        </div>

        {/* 档案卡主体（完美复刻插画手绘纸感） */}
        <div className="archive-sheet-content">
          {/* 卡片右上角挂牌 */}
          <div className="sheet-no-badge">
            <span className="no-text">{currentCard.no}</span>
            <span className="type-text">{currentCard.title}</span>
          </div>

          {/* 大标题 */}
          <div className="sheet-hero-title-wrap">
            <h2 className="sheet-main-title">
              软软<span className="dot">。</span>{currentCard.title}
            </h2>
            <div className="sheet-subtitle-ribbon">
              {currentCard.subtitle}
            </div>
          </div>

          {/* 软软金句气泡 */}
          <div className="sheet-quote-bubble">
            <span className="quote-icon-top">“</span>
            <p className="quote-text">{currentCard.quote}</p>
          </div>

          {/* 核心设定列表 */}
          <div className="sheet-points-list">
            {currentCard.points.map((p, idx) => (
              <div key={idx} className="sheet-point-item">
                <div className="point-badge-bubble">
                  {p.num}
                </div>
                <div className="point-content">
                  <div className="point-title">{p.title}</div>
                  <div className="point-desc">{p.desc}</div>
                </div>
              </div>
            ))}
          </div>

          {/* 挂绳便签便条 */}
          <div className="sheet-hanging-note">
            <div className="note-pin">🎀</div>
            <div className="note-title">{currentCard.tagNote.title}</div>
            <div className="note-body">{currentCard.tagNote.text}</div>
          </div>

          {/* 底部萌点标签胶囊 */}
          <div className="sheet-footer-tags">
            {currentCard.tags.map((t, tIdx) => (
              <span key={tIdx} className="footer-tag-chip">
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* 翻页切换脚部 */}
        <div className="archive-pager-actions">
          <button 
            className="pager-btn" 
            disabled={activeTab === 0}
            onClick={() => {
              playPopSound();
              setActiveTab((prev) => Math.max(0, prev - 1));
            }}
          >
            <ChevronLeft size={16} /> 上一页
          </button>

          <span className="pager-dots">
            {cards.map((_, i) => (
              <span key={i} className={`p-dot ${activeTab === i ? 'active' : ''}`} />
            ))}
          </span>

          <button 
            className="pager-btn" 
            disabled={activeTab === cards.length - 1}
            onClick={() => {
              playPopSound();
              setActiveTab((prev) => Math.min(cards.length - 1, prev + 1));
            }}
          >
            下一页 <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
