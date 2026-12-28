import React, { useEffect, useRef, useState } from 'react';
import { dialogues } from './data/dialogues.js';
import TitleScreen from './components/TitleScreen.jsx';
import DialogueOverlay from './components/DialogueOverlay.jsx';

const ROOM_WIDTH = 1800;
const INITIAL_WORLD = () => ({
  x: 210, y: 0, vx: 0, vy: 0, ground: true, face: 1,
  hp: 100, attack: 0, dash: 0, hit: 0, hitCooldown: 0
});
const INITIAL_BOSS = () => ({ x: 1130, hp: 100, active: false, hitFlash: 0 });

export default function App() {
  const [screen, setScreen] = useState('title');
  const [dialogue, setDialogue] = useState(-1);
  const [player, setPlayer] = useState(INITIAL_WORLD);
  const [weapon, setWeapon] = useState(false);
  const [weaponMode, setWeaponMode] = useState(false);
  const [healUsed, setHealUsed] = useState(false);
  const [boss, setBoss] = useState(INITIAL_BOSS);
  const [toast, setToast] = useState('');
  const [chapter, setChapter] = useState('기동 연구소');
  const [showMap, setShowMap] = useState(false);

  // Mutable simulation data stays in refs; React only receives throttled UI snapshots.
  const worldRef = useRef(INITIAL_WORLD());
  const bossRef = useRef(INITIAL_BOSS());
  const weaponRef = useRef(false);
  const weaponModeRef = useRef(false);
  const healUsedRef = useRef(false);
  const keysRef = useRef({});
  const rafRef = useRef(0);
  const lastFrameRef = useRef(0);
  const uiAccumulatorRef = useRef(0);
  const bossDamageAccumulatorRef = useRef(0);
  const toastTimerRef = useRef(null);
  const nextDialogueRef = useRef(() => {});
  const playerSpriteRef = useRef(null);
  const roomContentRef = useRef(null);

  // Keep refs synchronized with UI state without restarting the game loop.
  weaponRef.current = weapon;
  weaponModeRef.current = weaponMode;
  healUsedRef.current = healUsed;
  bossRef.current = boss;

  const notify = (message) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(''), 2300);
  };

  const start = () => {
    const freshWorld = INITIAL_WORLD();
    const freshBoss = INITIAL_BOSS();
    worldRef.current = freshWorld;
    bossRef.current = freshBoss;
    keysRef.current = {};
    setPlayer(freshWorld);
    setBoss(freshBoss);
    setWeapon(false);
    setWeaponMode(false);
    setHealUsed(false);
    setShowMap(false);
    setChapter('기동 연구소');
    setDialogue(0);
    setScreen('dialogue');
  };

  const nextDialogue = () => {
    if (dialogue < dialogues.length - 1) {
      setDialogue(dialogue + 1);
      return;
    }
    setDialogue(-1);
    setScreen('game');
    notify('A / D 이동 · Space 점프 · J 공격 · Q 무기 변형 · E 상호작용');
  };
  nextDialogueRef.current = nextDialogue;

  const restart = () => {
    worldRef.current = INITIAL_WORLD();
    bossRef.current = INITIAL_BOSS();
    keysRef.current = {};
    setPlayer(INITIAL_WORLD());
    setBoss(INITIAL_BOSS());
    setWeapon(false);
    setWeaponMode(false);
    setHealUsed(false);
    setShowMap(false);
    setDialogue(-1);
    setToast('');
    setScreen('title');
  };

  // Dialogue keyboard input is isolated from gameplay input.
  useEffect(() => {
    if (screen !== 'dialogue') return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        nextDialogueRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen]);

  // One stable gameplay loop per game session. State changes do not recreate listeners or RAF.
  useEffect(() => {
    if (screen !== 'game') return undefined;

    const onKeyDown = (event) => {
      const key = event.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
      if (keysRef.current[key]) return;
      keysRef.current[key] = true;
      const world = worldRef.current;

      if (key === 'j' && weaponRef.current) world.attack = 0.22;
      if (key === 'q' && weaponRef.current) {
        const nextMode = !weaponModeRef.current;
        weaponModeRef.current = nextMode;
        setWeaponMode(nextMode);
        notify(nextMode ? 'VP-2258 · 검 형태' : 'VP-2258 · 지팡이 형태');
      }
      if ((key === ' ' || key === 'w' || key === 'arrowup') && world.ground) {
        world.vy = -620;
        world.ground = false;
      }
      if (key === 'shift') {
        world.dash = 0.18;
        world.vx = world.face * 850;
      }
      if (key === 'e') {
        if (world.x > 130 && world.x < 420 && !weaponRef.current) {
          weaponRef.current = true;
          setWeapon(true);
          notify('VP-2258 획득 · J 공격 / Q 형태 변환');
        } else if (world.x > 760 && weaponRef.current && !bossRef.current.active) {
          const nextBoss = { x: world.x + 280, hp: 100, active: true, hitFlash: 0 };
          bossRef.current = nextBoss;
          setBoss(nextBoss);
          notify('베타-391 · 전투 테스트 시작');
        } else if (world.x > ROOM_WIDTH - 230) {
          setChapter('연구소 외곽 통로');
          notify('구역 이동은 다음 개발 단계에서 확장됩니다.');
        } else if (world.hp < 100 && !healUsedRef.current) {
          world.hp = Math.min(100, world.hp + 40);
          healUsedRef.current = true;
          setHealUsed(true);
          notify('회복 혈청 사용 · 체력 회복');
        }
      }
      if (key === 'm') setShowMap((visible) => !visible);
      if (key === 'escape') setShowMap(false);
    };

    const onKeyUp = (event) => {
      keysRef.current[event.key.toLowerCase()] = false;
    };

    const loop = (timestamp) => {
      const delta = Math.min((timestamp - (lastFrameRef.current || timestamp)) / 1000, 0.032);
      lastFrameRef.current = timestamp;
      const world = worldRef.current;
      const keys = keysRef.current;
      const movingLeft = keys.a || keys.arrowleft;
      const movingRight = keys.d || keys.arrowright;

      if (movingLeft) { world.vx = -300; world.face = -1; }
      else if (movingRight) { world.vx = 300; world.face = 1; }
      else if (world.dash <= 0) world.vx *= Math.pow(0.0008, delta);

      if (world.dash > 0) world.dash = Math.max(0, world.dash - delta);
      else if (Math.abs(world.vx) > 350) world.vx = world.face * 850;

      world.x = Math.max(45, Math.min(ROOM_WIDTH - 70, world.x + world.vx * delta));
      world.vy += 1550 * delta;
      world.y += world.vy * delta;
      if (world.y >= 0) {
        world.y = 0;
        world.vy = 0;
        world.ground = true;
      }
      world.attack = Math.max(0, world.attack - delta);
      world.hit = Math.max(0, world.hit - delta);
      world.hitCooldown = Math.max(0, world.hitCooldown - delta);

      const activeBoss = bossRef.current;
      if (activeBoss.active && activeBoss.hp > 0 && world.attack > 0 && Math.abs(world.x - activeBoss.x) < 155) {
        bossDamageAccumulatorRef.current += delta;
        if (bossDamageAccumulatorRef.current >= 0.1) {
          bossDamageAccumulatorRef.current = 0;
          const updatedBoss = { ...activeBoss, hp: Math.max(0, activeBoss.hp - 8), hitFlash: 0.08 };
          bossRef.current = updatedBoss;
          setBoss(updatedBoss);
        }
      } else {
        bossDamageAccumulatorRef.current = 0;
      }

      // The active test boss can now register contact hits; a short cooldown
      // prevents repeated damage every animation frame.
      if (activeBoss.active && activeBoss.hp > 0 &&
          Math.abs(world.x - activeBoss.x) < 92 && world.hitCooldown <= 0) {
        world.hp = Math.max(0, world.hp - 8);
        world.hit = 0.28;
        world.hitCooldown = 0.9;
      }

      // Drive the illustrated character's motion states without replacing
      // the supplied transparent Type-A7 artwork with generated artwork.
      if (playerSpriteRef.current) {
        const sprite = playerSpriteRef.current;
        sprite.style.left = `${world.x}px`;
        sprite.style.transform = `translateY(${world.y}px) scaleX(${world.face})`;
        const action = world.hit > 0 ? 'hit'
          : world.attack > 0 ? 'attack'
          : !world.ground ? (world.vy < 0 ? 'jump' : 'fall')
          : (movingLeft || movingRight) ? 'walk' : 'idle';
        sprite.dataset.action = action;
      }
      if (roomContentRef.current) {
        roomContentRef.current.style.transform = `translateX(${Math.max(-520, Math.min(0, 520 - world.x * 0.28))}px)`;
      }

      // Refresh React UI snapshots at 10 Hz, not on every animation frame.
      uiAccumulatorRef.current += delta;
      if (uiAccumulatorRef.current >= 0.1) {
        uiAccumulatorRef.current = 0;
        setPlayer({ ...world });
      }
      rafRef.current = window.requestAnimationFrame(loop);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    rafRef.current = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafRef.current);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      keysRef.current = {};
      lastFrameRef.current = 0;
      uiAccumulatorRef.current = 0;
    };
  }, [screen]);

  useEffect(() => () => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
  }, []);

  if (screen === 'title') return <TitleScreen onStart={start} onNotify={notify} toast={toast} />;

  return (
    <main className="gameShell">
      <div className="gameViewport">
        <div className="roomBg" style={{ backgroundImage: "url('/assets/lab-room.png')" }} />
        <div className="roomVignette" />
        <div className="roomContent" ref={roomContentRef} style={{ transform: `translateX(${Math.max(-520, Math.min(0, 520 - player.x * 0.28))}px)` }}>
          <div className="worldLabel"><span>TARTAROS</span><b>{chapter}</b></div>
          <div className="weaponPickup" style={{ opacity: weapon ? 0 : 1 }}><div className="pickupStaff">⌁</div><span>VP-2258</span><small>E : 획득</small></div>
          <div className="playerSprite" ref={playerSpriteRef} style={{ left: player.x, transform: `translateY(${player.y}px) scaleX(${player.face})` }}>
            <img src="/assets/type-a7.png" alt="Type-A7 플레이어 캐릭터" />
            {player.attack > 0 && <div className="slash" />}
            {weapon && (
              <div className={`weaponRig ${weaponMode ? 'weaponRig--split' : 'weaponRig--staff'}`} aria-label="VP-2258">
                <span className="weaponGrip" />
                <span className="weaponCore" />
                <span className="weaponSide weaponSide--top" />
                <span className="weaponSide weaponSide--bottom" />
              </div>
            )}
          </div>
          <div className="trainingDummy" style={{ display: weapon ? 'block' : 'none' }}><div className="dummyHead" /><div className="dummyBody" /><div className="dummyLabel">TRAINING UNIT</div></div>
          {boss.active && boss.hp > 0 && <div className="bossUnit" style={{ left: boss.x }}><div className="bossCore">β</div><div className="bossName">BETA-391</div></div>}
          <div className="groundLine" />
        </div>
        <div className="hud">
          <div className="health"><span>SYNC</span><div className="healthBar"><i style={{ width: `${player.hp}%` }} /></div><b>{Math.ceil(player.hp)}%</b></div>
          <div className="hudRight"><span>ETA-1225</span><span>SECTOR 01</span></div>
        </div>
        {boss.active && boss.hp > 0 && <div className="bossHud"><span>BETA-391</span><div><i style={{ width: `${boss.hp}%` }} /></div></div>}
        <div className="controlsHint">A / D 이동　SPACE 점프　J 공격　Q 무기 변형　E 상호작용　M 지도</div>
        {toast && <div className="toast">{toast}</div>}
        {showMap && <div className="mapPanel"><button onClick={() => setShowMap(false)}>닫기 ×</button><h3>구역 지도</h3><div className="mapLine"><span>기동 연구소</span><i /><span className="locked">외곽 통로 ▣</span></div><p>아직 탐색하지 않은 구역은 기록되지 않습니다.</p></div>}
        {screen === 'dialogue' && <DialogueOverlay dialogue={dialogues[dialogue]} onContinue={nextDialogue} />}
        {boss.active && boss.hp <= 0 && <div className="dialogueOverlay"><div className="dialogueBox"><span>SYSTEM</span><p>통합 점검 완료. 베타-391의 작동이 정지되었습니다.</p><button onClick={() => { const stopped = { ...bossRef.current, active: false }; bossRef.current = stopped; setBoss(stopped); setChapter('연구소 붕괴'); notify('연구소가 붕괴하고 있습니다. 출구를 향해 이동하십시오.'); }}>계속</button></div></div>}
      </div>
      <div className="belowBar"><span>CHAPTER 01 — AWAKENING</span><button onClick={restart}>타이틀로</button><button onClick={() => setShowMap((visible) => !visible)}>지도 M</button></div>
      <div className="mobileControls">
        <button onTouchStart={() => { keysRef.current.a = true; }} onTouchEnd={() => { keysRef.current.a = false; }}>◀</button>
        <button onTouchStart={() => { keysRef.current.d = true; }} onTouchEnd={() => { keysRef.current.d = false; }}>▶</button>
        <button onClick={() => { if (worldRef.current.ground) { worldRef.current.vy = -620; worldRef.current.ground = false; } }}>점프</button>
        <button onClick={() => { if (weaponRef.current) worldRef.current.attack = 0.22; }}>공격</button>
      </div>
    </main>
  );
}
