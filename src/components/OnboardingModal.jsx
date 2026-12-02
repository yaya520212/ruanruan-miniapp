import React from 'react';
import ruanruanImg from '../assets/ruanruan_official.png';
import { Sparkles, BookOpen } from 'lucide-react';

export default function OnboardingModal({ isOpen, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay">
      <div className="onboarding-modal-card journal-page-bg">
        <div className="washi-tape tape-center"></div>

        <div className="onboard-hero">
          <img src={ruanruanImg} alt="软软" className="onboard-ruanruan-img" />
          <h2 className="onboard-title">你好呀，我是软软 ☁️</h2>
          <p className="onboard-sub">（对外人请叫我硬硬，本硬硬很高贵的！）</p>
        </div>

        <div className="onboard-steps">
          <div className="onboard-step-item">
            <span className="step-badge">1</span>
            <div className="step-info">
              <div className="step-h">关于「水争气」</div>
              <div className="step-p">
                谐音是「水蒸气」，也可以解读为「谁争气」——当然是你争气！每一次你专注做完一件事，你的努力就会化作水争气升腾起来。
              </div>
            </div>
          </div>

          <div className="onboard-step-item">
            <span className="step-badge">2</span>
            <div className="step-info">
              <div className="step-h">关于「天空凝结」</div>
              <div className="step-p">
                每累计满 60 分钟水争气，就会为天空留白并凝结一朵发光云朵。不设上限，每一朵云都是你认真活过的证据。
              </div>
            </div>
          </div>

          <div className="onboard-step-item">
            <span className="step-badge">3</span>
            <div className="step-info">
              <div className="step-h">朝霞破晓 ↔ 晚霞落款</div>
              <div className="step-p">
                早上点击破晓出发，晚上点击落款生成手账卡片。走神摸鱼了别害怕，有本云在，永远偏心护短罩着你！
              </div>
            </div>
          </div>
        </div>

        <div className="onboard-poem">
          “岁岁年年，碎碎念念，云卷云舒，幸而有你。”
        </div>

        <button className="btn-start-journal" onClick={onClose}>
          <BookOpen size={18} />
          翻开我的手账本 (开启旅程)
        </button>
      </div>
    </div>
  );
}
