import React, { useState } from 'react';

const menuItems = [
  { key: 'start', label: '게임 시작', top: 50.7, left: 39.0, width: 22.0, height: 6.0 },
  { key: 'settings', label: '설정', top: 57.5, left: 43.0, width: 14.0, height: 5.2 },
  { key: 'achievements', label: '업적', top: 62.8, left: 43.0, width: 14.0, height: 5.2 },
  { key: 'collection', label: '컬렉션', top: 68.1, left: 42.0, width: 16.0, height: 5.2 },
  { key: 'exit', label: '게임 종료', top: 73.5, left: 40.5, width: 19.0, height: 5.2 },
];

export default function TitleScreen({ onStart, onNotify, toast }) {
  const [panel, setPanel] = useState('');
  const [brightness, setBrightness] = useState(100);
  const [motion, setMotion] = useState(true);

  const activate = (key) => {
    if (key === 'start') return onStart();
    if (key === 'settings' || key === 'achievements' || key === 'collection') return setPanel(key);
    if (key === 'exit') return setPanel('exit');
  };

  return (
    <main className={`titleScreen ${motion ? '' : 'titleReducedMotion'}`} aria-label="TARTAROS 메인 메뉴" style={{ filter: `brightness(${brightness}%)` }}>
      <div className="titleMenuArtwork" aria-label="메인 메뉴">
        {menuItems.map((item) => (
          <button
            key={item.key}
            className={`titleArtworkButton titleArtworkButton-${item.key}`}
            style={{
              top: `${item.top}%`, left: `${item.left}%`, width: `${item.width}%`, height: `${item.height}%`,
              '--crop-x': `${item.left / (1 - item.width / 100) * 100}%`,
              '--crop-y': `${item.top / (1 - item.height / 100) * 100}%`,
              '--crop-w': `${10000 / item.width}%`, '--crop-h': `${10000 / item.height}%`,
            }}
            onClick={() => activate(item.key)}
            aria-label={item.label}
            title={item.label}
          />
        ))}
      </div>
      {panel && (
        <div className="titlePanelBackdrop" role="presentation" onClick={() => setPanel('')}>
          <section className="titlePanel" role="dialog" aria-modal="true" aria-labelledby="titlePanelHeading" onClick={(event) => event.stopPropagation()}>
            <button className="titlePanelClose" onClick={() => setPanel('')} aria-label="닫기">×</button>
            <h2 id="titlePanelHeading">{panel === 'settings' ? '설정' : panel === 'achievements' ? '업적 기록' : panel === 'collection' ? '컬렉션' : '게임 종료'}</h2>
            {panel === 'settings' && <>
              <label className="settingRow">화면 밝기 <input type="range" min="65" max="120" value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} /></label>
              <label className="settingRow">화면 움직임 <select value={motion ? 'on' : 'off'} onChange={(e) => setMotion(e.target.value === 'on')}><option value="on">켜기</option><option value="off">줄이기</option></select></label>
              <p>조작: A / D 이동 · Space 점프 · J 공격 · Q 무기 변형 · E 상호작용</p>
            </>}
            {panel === 'achievements' && <p>아직 달성한 업적이 없습니다. 연구소를 탐험하고 기록을 남겨 보세요.</p>}
            {panel === 'collection' && <p>컬렉션 데이터가 비어 있습니다. 게임을 진행하면 수집 기록이 여기에 표시됩니다.</p>}
            {panel === 'exit' && <p>브라우저 환경에서는 게임 창을 자동으로 닫을 수 없습니다. 이 화면을 닫고 싶다면 브라우저 탭을 종료해 주세요.</p>}
            <button className="titlePanelConfirm" onClick={() => setPanel('')}>확인</button>
          </section>
        </div>
      )}
      {toast && <div className="toast titleToast" role="status">{toast}</div>}
    </main>
  );
}
