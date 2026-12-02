import React, { useState } from 'react';
import { playPopSound, playTsundereBoing } from '../utils/soundEffects';
import { TSUNDERE_POKE_QUOTES } from '../utils/aiEngine';
import ruanruanImg from '../assets/ruanruan_official.png';

export default function CloudCharacter({ 
  mood = 'tsundere', 
  isRecording = false, 
  onPoke = null
}) {
  const [isSquishing, setIsSquishing] = useState(false);

  const handleClick = () => {
    setIsSquishing(true);
    playTsundereBoing();
    playPopSound();

    setTimeout(() => setIsSquishing(false), 350);

    if (onPoke) {
      const quote = TSUNDERE_POKE_QUOTES[Math.floor(Math.random() * TSUNDERE_POKE_QUOTES.length)];
      onPoke(quote);
    }
  };

  return (
    <div 
      className={`ruanruan-cloud-container ${mood} ${isRecording ? 'recording' : ''} ${isSquishing ? 'squish' : ''}`}
      onClick={handleClick}
      title="戳我一下捏捏脸~ ( ￣っ￣)"
    >
      {/* 官方高精漫画「软软」形象 */}
      <div className="official-avatar-wrap">
        <img 
          src={ruanruanImg} 
          alt="软软" 
          className="ruanruan-official-img" 
          draggable="false"
        />
      </div>
    </div>
  );
}
