import React, { useCallback, useEffect, useRef, useState } from 'react';

const dialogues = [
  { speaker:'SYSTEM', text:'…코드 시그마, 대상이 깨어났다.' },
  { speaker:'UNKNOWN', text:'큼… 아아, 에타-1225. 들립니까?' },
  { speaker:'SYSTEM', text:'…청각 센서는 정상인 것 같군. 움직여 보시겠습니까.' },
  { speaker:'SYSTEM', text:'움직임도 정상 작동… 좋습니다. 문 밖으로 이동하십시오.' },
  { speaker:'UNKNOWN', text:'앞에 지팡이가 보이십니까. 잡아, 병기면.' },
  { speaker:'SYSTEM', text:'해당 장비의 이름은 VP-2258. 지팡이로 보이나, 우측 버튼을 누르면 검 형태로…' },
  { speaker:'UNKNOWN', text:'설명은 그만두고 빨리 진행이나 해! 홀로그램으로 교본이나 띄우라고!' },
  { speaker:'SYSTEM', text:'…하, 앞에 있는 저 훈련용 더미에 휘두르십시오. 버튼 조작으로 변형이 가능합니다.' },
  { speaker:'UNKNOWN', text:'꽤나 정상적이잖아? 이번 기체는 나쁘지 않군.' },
  { speaker:'SYSTEM', text:'좋습니다. 그럼 다음 단계로 넘어갈까요. 회복 혈청 테스트입니다.' },
  { speaker:'SYSTEM', text:'…시스템 전체 정상 작동을 확인했습니다. 다음 방으로 넘어가십시오.' },
  { speaker:'UNKNOWN', text:'자, 좋다, 에타-1225! 통합 점검이다. 저 앞에 있는 기체를 상대해 봐라!' },
  { speaker:'UNKNOWN', text:'야, 프세! 베타-391 가동해!' },
  { speaker:'SYSTEM', text:'…좋네요. 이번 기체는 예상 산출 범위 이상입니다. 성공작이군요.' },
  { speaker:'UNKNOWN', text:'자, 이제 저놈은 다시 동결시키고 우린 퇴근하자ㄱ—' },
  { speaker:'SYSTEM', text:'경고. 시설 내부에서 비인가 에너지 반응 감지.' },
  { speaker:'UNKNOWN', text:'…뭐야? 방금 그 소리는.' },
  { speaker:'SYSTEM', text:'비상 상황입니다. 격리 장치가 손상되었습니다.' }
];

export default function App(){
  const [screen,setScreen]=useState('title');
  const [dialogue,setDialogue]=useState(-1);
  const [player,setPlayer]=useState({x:210,y:0,vx:0,vy:0,ground:true,face:1,hp:100,attack:0,dash:0});
  const [weapon,setWeapon]=useState(false);
  const [weaponMode,setWeaponMode]=useState(false);
  const [healUsed,setHealUsed]=useState(false);
  const [boss,setBoss]=useState({x:1130,hp:100,active:false,hitFlash:0});
  const [toast,setToast]=useState('A / D 또는 ← / → 이동');
  const [chapter,setChapter]=useState('기동 연구소');
  const [showMap,setShowMap]=useState(false);
  const keys=useRef({});
  const raf=useRef(0);
  const world=useRef({x:210,y:0,vy:0,ground:true,face:1,hp:100,attack:0,dash:0});
  const last=useRef(0);
  const roomWidth=1800;

  const say=(idx)=>{setDialogue(idx); if(idx>=0) setScreen('dialogue');};
  const nextDialogueRef=useRef(null);

  const start=()=>{setScreen('dialogue');setDialogue(0);setPlayer(p=>({...p,x:210,y:0,hp:100}));world.current={x:210,y:0,vy:0,ground:true,face:1,hp:100,attack:0,dash:0};};
  const nextDialogue=()=>{
    if(dialogue<dialogues.length-1){setDialogue(d=>d+1);}
    else {setDialogue(-1);setScreen('game');setToast('WASD / 방향키로 이동 · J 공격 · E 상호작용');}
  };
  nextDialogueRef.current=nextDialogue;\n  const notify=(s)=>{setToast(s);window.clearTimeout(notify.timer);notify.timer=window.setTimeout(()=>setToast(''),2300);};

  useEffect(()=>{
    if(screen!=='game') return;
    const onDown=e=>{
      const k=e.key.toLowerCase();
      if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault();
      keys.current[k]=true;
      if(k==='j' && weapon){world.current.attack=0.22;setPlayer(p=>({...p,attack:0.22}));}
      if(k==='q' && weapon){setWeaponMode(v=>!v);notify(weaponMode?'VP-2258 · 지팡이 형태':'VP-2258 · 검 형태');}
      if((k===' '||k==='w'||k==='arrowup') && world.current.ground){world.current.vy=-620;world.current.ground=false;}
      if(k==='shift'){world.current.dash=.18;world.current.vx=world.current.face*850;}
      if(k==='e'){
        if(world.current.x>130 && world.current.x<420 && !weapon){setWeapon(true);notify('VP-2258 획득 · J 공격 / Q 형태 변환');}
        else if(world.current.x>760 && weapon && !boss.active){setBoss({x:world.current.x+280,hp:100,active:true,hitFlash:0});notify('베타-391 · 전투 테스트 시작');}\n        else if(world.current.x>roomWidth-230){setChapter('연구소 외곽 통로');notify('구역 이동은 다음 개발 단계에서 확장됩니다.');}
        else if(world.current.hp<100&&!healUsed){world.current.hp=Math.min(100,world.current.hp+40);setHealUsed(true);notify('회복 혈청 사용 · 체력 회복');}
      }
      if(k==='m')setShowMap(v=>!v);
      if(k==='escape')setShowMap(false);
    };
    const onUp=e=>{keys.current[e.key.toLowerCase()]=false;};
    window.addEventListener('keydown',onDown);window.addEventListener('keyup',onUp);
    const loop=(t)=>{
      const dt=Math.min((t-(last.current||t))/1000,.032);last.current=t;
      const p=world.current, k=keys.current;
      const left=k.a||k.arrowleft, right=k.d||k.arrowright;
      if(left){p.vx=-300;p.face=-1;} else if(right){p.vx=300;p.face=1;} else if(p.dash<=0)p.vx*=Math.pow(.0008,dt);
      if(p.dash>0)p.dash-=dt; else if(Math.abs(p.vx)>350)p.vx=p.face*850;
      p.x=Math.max(45,Math.min(roomWidth-70,p.x+p.vx*dt));
      p.vy+=1550*dt;p.y+=p.vy*dt;
      if(p.y>=0){p.y=0;p.vy=0;p.ground=true;}
      p.attack=Math.max(0,p.attack-dt);
      setPlayer({...p});
      if(boss.active && p.attack>0 && Math.abs(p.x-boss.x)<155 && boss.hp>0){
        setBoss(b=>({...b,hp:Math.max(0,b.hp-1.5),hitFlash:.08}));
      }
      raf.current=requestAnimationFrame(loop);
    };
    raf.current=requestAnimationFrame(loop);
    return ()=>{cancelAnimationFrame(raf.current);window.removeEventListener('keydown',onDown);window.removeEventListener('keyup',onUp);last.current=0;};
  },[screen,weapon,weaponMode,boss.active,healUsed]);

  const launchBoss=()=>{setBoss({x:world.current.x+310,hp:100,active:true,hitFlash:0});notify('베타-391 · 전투 테스트 시작');};
  const beginEscape=()=>{setChapter('연구소 붕괴');notify('연구소가 붕괴하고 있습니다. 출구를 향해 이동하십시오.');};
  const restart=()=>{setScreen('title');setDialogue(-1);setWeapon(false);setWeaponMode(false);setHealUsed(false);setBoss({x:1130,hp:100,active:false});};

  if(screen==='title') return <main className="titleScreen">
    <div className="titleShade"/>
    <div className="titleContent">
      <div className="sigil">✧</div><div className="titleWord">TARTAROS</div>
      <div className="ornament">─────────────── ◇ ───────────────</div>
      <div className="titleMenu">
        <button className="selected" onClick={start}>게임 시작</button>
        <button onClick={()=>notify('설정 메뉴는 다음 업데이트에서 추가됩니다.')}>설정</button>
        <button onClick={()=>notify('아직 기록된 업적이 없습니다.')}>업적</button>
        <button onClick={()=>notify('컬렉션은 탐험을 통해 해금됩니다.')}>컬렉션</button>
        <button onClick={()=>notify('브라우저 탭을 닫으면 게임을 종료할 수 있습니다.')}>게임 종료</button>
      </div>
      <div className="titleFoot">A WORLD OF SHADOWS · AN AGE OF DISCOVERY</div>
    </div>
    {toast&&<div className="toast titleToast">{toast}</div>}
  </main>;

  return <main className="gameShell">
    <div className="gameViewport">
      <div className="roomBg" style={{backgroundImage:"url('/assets/lab-room.png')"}}/>
      <div className="roomVignette"/>
      <div className="roomContent" style={{transform:`translateX(${Math.max(-520,Math.min(0, 520-player.x*.28))}px)`}}>
        <div className="worldLabel"><span>TARTAROS</span><b>{chapter}</b></div>
        <div className="weaponPickup" style={{opacity:weapon?0:1}}><div className="pickupStaff">⌁</div><span>VP-2258</span><small> E : 획득</small></div>
        <div className="playerSprite" style={{left:player.x,transform:`translateY(${player.y}px) scaleX(${player.face})`}}>
          <img src="/assets/type-a7.png" alt="Type-A7 플레이어 캐릭터"/>
          {player.attack>0&&<div className="slash"/>}
          {weapon&&<div className={`weapon ${weaponMode?'sword':''}`}/>}
        </div>
        <div className="trainingDummy" style={{display:weapon?'block':'none'}}><div className="dummyHead"/><div className="dummyBody"/><div className="dummyLabel">TRAINING UNIT</div></div>
        {boss.active&&boss.hp>0&&<div className="bossUnit" style={{left:boss.x}}><div className="bossCore">β</div><div className="bossName">BETA-391</div></div>}
        <div className="groundLine"/>
      </div>
      <div className="hud">
        <div className="health"><span>SYNC</span><div className="healthBar"><i style={{width:player.hp+'%'}}/></div><b>{Math.ceil(player.hp)}%</b></div>
        <div className="hudRight"><span>ETA-1225</span><span>SECTOR 01</span></div>
      </div>
      {boss.active&&boss.hp>0&&<div className="bossHud"><span>BETA-391</span><div><i style={{width:boss.hp+'%'}}/></div></div>}
      <div className="controlsHint">A / D 이동　 SPACE 점프　 J 공격　 Q 무기 변형　 E 상호작용　 M 지도</div>
      {toast&&<div className="toast">{toast}</div>}
      {showMap&&<div className="mapPanel"><button onClick={()=>setShowMap(false)}>닫기 ×</button><h3>구역 지도</h3><div className="mapLine"><span>기동 연구소</span><i/><span className="locked">외곽 통로 ▣</span></div><p>아직 탐색하지 않은 구역은 기록되지 않습니다.</p></div>}
      {screen==='dialogue'&&<div className="dialogueOverlay" onClick={nextDialogue}><div className="dialogueBox"><span>{dialogues[dialogue]?.speaker}</span><p>{dialogues[dialogue]?.text}</p><small>클릭 또는 Enter로 계속</small></div></div>}
      {boss.active&&boss.hp<=0&&<div className="dialogueOverlay"><div className="dialogueBox"><span>SYSTEM</span><p>통합 점검 완료. 베타-391의 작동이 정지되었습니다.</p><button onClick={()=>{setBoss(b=>({...b,active:false}));beginEscape();}}>계속</button></div></div>}
    </div>
    <div className="belowBar"><span>CHAPTER 01 — AWAKENING</span><button onClick={restart}>타이틀로</button><button onClick={()=>setShowMap(v=>!v)}>지도 M</button></div>
    <div className="mobileControls"><button onTouchStart={()=>keys.current.a=true} onTouchEnd={()=>keys.current.a=false}>◀</button><button onTouchStart={()=>keys.current.d=true} onTouchEnd={()=>keys.current.d=false}>▶</button><button onClick={()=>{if(world.current.ground){world.current.vy=-620;world.current.ground=false;}}}>점프</button><button onClick={()=>world.current.attack=.22}>공격</button></div>
  </main>;
}
