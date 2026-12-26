import React from 'react';

export default function TitleScreen({ onStart, onNotify, toast }) {
  return (
    <main className="titleScreen">
      <div className="titleShade" />
      <div className="titleContent">
        <div className="sigil">✧</div>
        <div className="titleWord">TARTAROS</div>
        <div className="ornament">─────────────── ◇ ───────────────</div>
        <div className="titleMenu">
          <button className="selected" onClick={onStart}>게임 시작</button>
          <button onClick={() => onNotify('설정 메뉴는 다음 업데이트에서 추가됩니다.')}>설정</button>
          <button onClick={() => onNotify('아직 기록된 업적이 없습니다.')}>업적</button>
          <button onClick={() => onNotify('컬렉션은 탐험을 통해 해금됩니다.')}>컬렉션</button>
          <button onClick={() => onNotify('브라우저 탭을 닫으면 게임을 종료할 수 있습니다.')}>게임 종료</button>
        </div>
        <div className="titleFoot">A WORLD OF SHADOWS · AN AGE OF DISCOVERY</div>
      </div>
      {toast && <div className="toast titleToast">{toast}</div>}
    </main>
  );
}
