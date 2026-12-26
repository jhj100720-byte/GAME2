import React from 'react';

export default function DialogueOverlay({ dialogue, onContinue }) {
  if (!dialogue) return null;
  return (
    <div className="dialogueOverlay" onClick={onContinue}>
      <div className="dialogueBox">
        <span>{dialogue.speaker}</span>
        <p>{dialogue.text}</p>
        <small>클릭 또는 Enter로 계속</small>
      </div>
    </div>
  );
}
