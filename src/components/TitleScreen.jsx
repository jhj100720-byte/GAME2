import React from 'react';

/**
 * The title artwork already contains the logo and menu lettering.
 * Transparent hit areas are placed over the lettering so the artwork itself
 * becomes the menu surface instead of drawing a second menu beside it.
 */
export default function TitleScreen({ onStart, onNotify, toast }) {
  return (
    <main className="titleScreen" aria-label="TARTAROS 메인 메뉴">
      <div className="titleHotspots" aria-label="메인 메뉴">
        <button className="titleHotspot titleHotspotStart" onClick={onStart} aria-label="게임 시작" title="게임 시작" />
        <button className="titleHotspot titleHotspotSettings" onClick={() => onNotify('설정 메뉴는 다음 업데이트에서 추가됩니다.')} aria-label="설정" title="설정" />
        <button className="titleHotspot titleHotspotAchievements" onClick={() => onNotify('아직 기록된 업적이 없습니다.')} aria-label="업적" title="업적" />
        <button className="titleHotspot titleHotspotCollection" onClick={() => onNotify('컬렉션은 탐험을 통해 해금됩니다.')} aria-label="컬렉션" title="컬렉션" />
        <button className="titleHotspot titleHotspotExit" onClick={() => onNotify('브라우저 탭을 닫으면 게임을 종료할 수 있습니다.')} aria-label="게임 종료" title="게임 종료" />
      </div>
      {toast && <div className="toast titleToast" role="status">{toast}</div>}
    </main>
  );
}
