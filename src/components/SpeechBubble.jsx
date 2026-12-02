import React from 'react';

export default function SpeechBubble({ text, isThinking = false }) {
  if (!text && !isThinking) return null;

  // 格式化文本中的括号内容（软软的内心独白）和加粗强调
  const renderFormattedText = (rawText) => {
    if (!rawText) return null;

    const paragraphs = rawText.split('\n\n');
    return paragraphs.map((p, idx) => {
      // 替换 （...）或者 (...) 为专门的内心独白样式
      const parts = p.split(/(\（[^）]+\）|\([^)]+\))/g);

      return (
        <p key={idx} className="bubble-paragraph">
          {parts.map((part, pIdx) => {
            if (part.startsWith('（') || part.startsWith('(')) {
              return (
                <span key={pIdx} className="tsundere-inner-thought">
                  {part}
                </span>
              );
            }

            // 处理 **加粗**
            const boldParts = part.split(/(\*\*[^*]+\*\*)/g);
            return boldParts.map((bPart, bIdx) => {
              if (bPart.startsWith('**') && bPart.endsWith('**')) {
                return (
                  <strong key={bIdx} className="highlight-tag">
                    {bPart.slice(2, -2)}
                  </strong>
                );
              }
              return bPart;
            });
          })}
        </p>
      );
    });
  };

  return (
    <div className="ruanruan-speech-bubble-wrapper">
      <div className="speech-bubble-tail"></div>
      <div className="speech-bubble-card">
        {isThinking ? (
          <div className="bubble-thinking-dots">
            <span className="thinking-dot dot-1"></span>
            <span className="thinking-dot dot-2"></span>
            <span className="thinking-dot dot-3"></span>
            <span className="thinking-text">软软正在为你运行时间滤镜魔法...</span>
          </div>
        ) : (
          <div className="bubble-content">
            {renderFormattedText(text)}
          </div>
        )}
      </div>
    </div>
  );
}
