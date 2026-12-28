import React, { useEffect, useRef, useState } from 'react';
import { dialogues } from './data/dialogues.js';
import TitleScreen from './components/TitleScreen.jsx';
import DialogueOverlay from './components/DialogueOverlay.jsx';

const ROOM_WIDTH = 1800;
const INITIAL_WORLD = () => ({
  x: 210, y: 0, vx: 0, vy: 0, ground: true, face: 1,
  hp: 100, attack: 0, attackHit: false, dash: 0, invulnerable: 0, bossAttackCooldown: 0
});
const INITIAL_BOSS = () => ({ x: 1130, hp: 100, active: false, hitFlash: 0 });

export default function App() {
  const [screen, setScreen] = useState('title');
  const [dialogue, setDialogue] = useState(-1);
  const [player, setPlayer] = useState(INITIAL_WORLD);
  const [weapon, setWeapon] = useState(false);
  const [weaponMode, setWeaponMode] = useState(false);
  const [weaponTransforming, setWeaponTransforming] = useState(false);
  const [weaponTransformTarget, setWeaponTransformTarget] = useState('');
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
  const weaponTransformingRef = useRef(false);
  const weaponTransformTimerRef = useRef([]);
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
    setWeaponTransforming(false);
    setWeaponTransformTarget('');
    weaponTransformingRef.current = false;
    weaponTransformTimerRef.current.forEach(window.clearTimeout);
    weaponTransformTimerRef.current = [];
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
    setWeaponTransforming(false);
    setWeaponTransformTarget('');
    weaponTransformingRef.current = false;
    weaponTransformTimerRef.current.forEach(window.clearTimeout);
    weaponTransformTimerRef.current = [];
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

      if (key === 'j' && weaponRef.current && world.attack <= 0) { world.attack = 0.48; world.attackHit = false; }
      if (key === 'q' && weaponRef.current && !weaponTransformingRef.current) {
        // VP-2258 keeps its long metal shaft intact. Only the upper ornament rotates;
        // the core lights and the holographic blade deploys/retracts from that point.
        weaponTransformingRef.current = true;
        setWeaponTransforming(true);
        const nextMode = !weaponModeRef.current;
        setWeaponTransformTarget(nextMode ? 'sword' : 'staff');
        const swapTimer = window.setTimeout(() => {
          weaponModeRef.current = nextMode;
          setWeaponMode(nextMode);
          notify(nextMode ? 'VP-2258 · 홀로그램 검날 전개' : 'VP-2258 · 검날 수납');
        }, 390);
        const finishTimer = window.setTimeout(() => {
          weaponTransformingRef.current = false;
          setWeaponTransforming(false);
          setWeaponTransformTarget('');
        }, 850);
        weaponTransformTimerRef.current.push(swapTimer, finishTimer);
      }
      if ((key === ' ' || key === 'w' || key === 'arrowup') && world.ground) {
        world.vy = -620;
        world.ground = false;
      }
      if (key === 'shift' && world.dash <= 0) {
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
      world.invulnerable = Math.max(0, world.invulnerable - delta);
      world.bossAttackCooldown = Math.max(0, world.bossAttackCooldown - delta);

      // One successful hit per swing; holding the attack key cannot drain the boss instantly.
      const activeBoss = bossRef.current;
      const bossDistance = activeBoss.x - world.x;
      const facingBoss = Math.sign(bossDistance) === world.face;
      if (activeBoss.active && activeBoss.hp > 0 && world.attack > 0 && !world.attackHit &&
          Math.abs(bossDistance) < 165 && facingBoss) {
        world.attackHit = true;
        const updatedBoss = { ...activeBoss, hp: Math.max(0, activeBoss.hp - 12), hitFlash: 0.12 };
        bossRef.current = updatedBoss;
        setBoss(updatedBoss);
      }

      // The test unit now presents a readable contact threat during the boss check.
      if (activeBoss.active && activeBoss.hp > 0 && Math.abs(bossDistance) < 115 &&
          world.bossAttackCooldown <= 0 && world.invulnerable <= 0) {
        world.hp = Math.max(0, world.hp - 8);
        world.invulnerable = 0.65;
        world.bossAttackCooldown = 1.0;
        notify('베타-391의 공격을 받았습니다.');
      }

      // Move the character and camera directly each frame for smooth motion.
      if (playerSpriteRef.current) {
        playerSpriteRef.current.style.left = `${world.x - 120}px`;
        playerSpriteRef.current.style.transform = `translateY(${world.y}px) scaleX(${world.face})`;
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
    weaponTransformTimerRef.current.forEach(window.clearTimeout);
  }, []);

  const animationMode = player.attack > 0
    ? (weaponMode ? 'sprite-sword-attack' : 'sprite-staff-attack')
    : !player.ground
      ? 'sprite-jump'
      : Math.abs(player.vx) > 350
        ? 'sprite-run'
        : Math.abs(player.vx) > 20
          ? 'sprite-walk'
          : 'sprite-idle';

  if (screen === 'title') return <TitleScreen onStart={start} onNotify={notify} toast={toast} />;

  return (
    <main className="gameShell">
      <div className="gameViewport">
        <div className="roomBg" style={{ backgroundImage: "url('/assets/lab-room.png')" }} />
        <div className="roomVignette" />
        <div className="roomContent" ref={roomContentRef} style={{ transform: `translateX(${Math.max(-520, Math.min(0, 520 - player.x * 0.28))}px)` }}>
          <div className="worldLabel"><span>TARTAROS</span><b>{chapter}</b></div>
          <div className="weaponPickup" style={{ opacity: weapon ? 0 : 1 }}><div className="pickupStaff">⌁</div><span>VP-2258</span><small>E : 획득</small></div>
          <div
            className={`playerSprite ${animationMode}`}
            ref={playerSpriteRef}
            role="img"
            aria-label="Type-A7 플레이어 캐릭터"
            style={{ left: player.x - 120, transform: `translateY(${player.y}px) scaleX(${player.face})`, opacity: player.invulnerable > 0 && Math.floor(player.invulnerable * 12) % 2 === 0 ? 0.45 : 1 }}
          >
            {weapon && (
              <div className={`weaponRig ${weaponMode ? 'weaponRigSword' : ''} ${weaponTransforming ? 'weaponRigTransforming' : ''} ${weaponTransformTarget ? `weaponRigTransformingTo${weaponTransformTarget === 'sword' ? 'Sword' : 'Staff'}` : ''}`} aria-hidden="true">
                <span className="weaponShaft" />
                <span className="weaponCore" />
                <span className="weaponHead" />
                <span className="weaponBlade" />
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
        {player.hp <= 0 && <div className="dialogueOverlay"><div className="dialogueBox"><span>SYSTEM</span><p>동기화가 중단되었습니다. 다시 시작하십시오.</p><button onClick={start}>재시작</button></div></div>}
        {boss.active && boss.hp <= 0 && <div className="dialogueOverlay"><div className="dialogueBox"><span>SYSTEM</span><p>통합 점검 완료. 베타-391의 작동이 정지되었습니다.</p><button onClick={() => { const stopped = { ...bossRef.current, active: false }; bossRef.current = stopped; setBoss(stopped); setChapter('연구소 붕괴'); notify('연구소가 붕괴하고 있습니다. 출구를 향해 이동하십시오.'); }}>계속</button></div></div>}
      </div>
      <div className="belowBar"><span>CHAPTER 01 — AWAKENING</span><button onClick={restart}>타이틀로</button><button onClick={() => setShowMap((visible) => !visible)}>지도 M</button></div>
      <div className="mobileControls">
        <button onTouchStart={() => { keysRef.current.a = true; }} onTouchEnd={() => { keysRef.current.a = false; }}>◀</button>
        <button onTouchStart={() => { keysRef.current.d = true; }} onTouchEnd={() => { keysRef.current.d = false; }}>▶</button>
        <button onClick={() => { if (worldRef.current.ground) { worldRef.current.vy = -620; worldRef.current.ground = false; } }}>점프</button>
        <button onClick={() => { if (weaponRef.current && worldRef.current.attack <= 0) { worldRef.current.attack = 0.48; worldRef.current.attackHit = false; } }}>공격</button>
      </div>
    </main>
  );
}
