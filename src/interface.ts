import { CourtCamera } from './camera';
import { FIGHTER_DEFINITIONS } from './characters/stickman';
import { FighterController } from './characters/controller';

export function createInterface(camera: CourtCamera,controller: FighterController): void {
  const roster=FIGHTER_DEFINITIONS.filter((definition)=>
    controller.fighters.some((fighter)=>fighter.id===definition.id));
  const selectedDefinition=roster.find((definition)=>definition.id===controller.selected.id)!;
  const ui = document.createElement('div');
  ui.id = 'interface';
  ui.innerHTML = `
    <header class="masthead">
      <a class="wordmark" href="./" aria-label="INK SHONEN home">INK<span>SHONEN</span><i aria-hidden="true"></i></a>
      <div class="scene-label"><span class="status-dot"></span> TRAINING GROUND <span class="divider">/</span> CHARACTER STUDY</div>
      <span class="phase">MOVEMENT FOUNDATION</span>
    </header>
    <section class="intro" aria-labelledby="scene-title">
      <p class="eyebrow">A QUIET PLACE TO BEGIN</p>
      <h1 id="scene-title">Before the<br><em>first strike.</em></h1>
      <p class="description">Two fighters. One court.<br>The beginning of INK SHONEN.</p>
    </section>
    <div class="controls-row">
      <nav class="movement-pad" aria-label="Selected fighter movement">
        <span class="control-label" id="controlled-name">${selectedDefinition.label.toUpperCase()}</span>
        <div class="movement-buttons">
          <button data-action="left" aria-label="Move selected fighter left" title="Move left (A or left arrow)">←</button>
          <button data-action="right" aria-label="Move selected fighter right" title="Move right (D or right arrow)">→</button>
          <button data-action="run" aria-label="Hold while moving to run" title="Hold to run (Shift)">Run</button>
          <button data-action="jump" aria-label="Jump; press again in air to air-dash" title="Jump (Space or W); again in air to air-dash">Jump</button>
        </div>
      </nav>
      <nav class="view-tools" aria-label="Scene controls">
        <button id="outfit-toggle" aria-pressed="false" title="Toggle the selected fighter's upper-body clothing; trousers stay on">Top: off</button>
        <button id="idle-toggle" aria-pressed="${controller.idleEnabled}" title="Toggle optional resting animation">Idle: ${controller.idleEnabled ? 'on' : 'off'}</button>
        <button id="overview" title="Return to the court overview (Home)">Court view <span aria-hidden="true">↗</span></button>
        <div class="zoom-tools"><button id="zoom-in" aria-label="Zoom in">+</button><button id="zoom-out" aria-label="Zoom out">−</button></div>
      </nav>
    </div>
    <footer class="scene-footer">
      <div class="roster-block"><p class="eyebrow">TRAINING PAIR <span>/ SELECT TO CONTROL</span></p>
      <div class="roster" role="group" aria-label="Select a fighter">
        ${roster.map((fighter,index) => `<button class="fighter" data-fighter="${fighter.id}" aria-pressed="${index === 0}" style="--fighter:${fighter.hex}"><span class="swatch" aria-hidden="true"></span>${fighter.label}<span class="fighter-number">0${index+1}</span></button>`).join('')}
      </div></div>
      <div class="scene-notes"><p>A / D or ← / → to move <span>·</span> Shift to run <span>·</span> Space/W jump, again in air to air-dash <span>·</span> Double-tap ←/→ to dash</p><p>Drag to look <span>·</span> Scroll or pinch to zoom</p><p class="scope-note">Movement study. No attacks, weapons or abilities yet.</p></div>
    </footer>
    <p id="selection-status" class="sr-only" role="status" aria-live="polite">Court overview. ${selectedDefinition.label} selected. ${roster.length} animated fighters.</p>
  `;
  document.body.appendChild(ui);
  const announce = (text: string) => { ui.querySelector('#selection-status')!.textContent = text; };
  ui.querySelector('#overview')!.addEventListener('click',() => {
    camera.overview();
    ui.classList.remove('inspecting');
    announce('Court overview. Use the movement buttons or A and D to move the selected fighter.');
  });
  ui.querySelector('#zoom-in')!.addEventListener('click',() => camera.zoomBy(0.85));
  ui.querySelector('#zoom-out')!.addEventListener('click',() => camera.zoomBy(1.15));
  const outfitButton = ui.querySelector<HTMLButtonElement>('#outfit-toggle')!;
  const syncOutfit = () => {
    const visible=controller.selected.model.topVisible;
    outfitButton.setAttribute('aria-pressed',String(visible));
    outfitButton.textContent=`Top: ${visible ? 'on' : 'off'}`;
  };
  outfitButton.addEventListener('click',() => {
    const model=controller.selected.model;
    model.setUpperBodyVisible(!model.topVisible);
    syncOutfit();
    announce(model.topVisible ? 'Training top shown. Trousers remain on.' : 'Upper-body clothing removed. Trousers remain on.');
  });
  controller.addEventListener('selectionchange',syncOutfit);
  const idleButton = ui.querySelector<HTMLButtonElement>('#idle-toggle')!;
  idleButton.addEventListener('click',() => controller.toggleIdle());
  controller.addEventListener('idlechange',() => {
    idleButton.setAttribute('aria-pressed',String(controller.idleEnabled));
    idleButton.textContent = `Idle: ${controller.idleEnabled ? 'on' : 'off'}`;
  });
  ui.querySelectorAll<HTMLButtonElement>('[data-fighter]').forEach((button) => {
    button.addEventListener('click',() => {
      const definition = FIGHTER_DEFINITIONS.find((item) => item.id === button.dataset.fighter)!;
      const selected = controller.select(definition.id);
      ui.querySelectorAll('[data-fighter]').forEach((item) => item.setAttribute('aria-pressed',String(item === button)));
      ui.querySelector('#controlled-name')!.textContent = definition.label.toUpperCase();
      ui.classList.add('inspecting');
      camera.inspect(selected.position);
      announce(`${definition.label} selected. Move with A and D, left and right arrows, or the movement buttons. Hold Shift or Run to run. Space or W jumps; press again in air to air-dash. Double-tap a direction to dash.`);
    });
  });
  ui.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((button) => {
    const action = button.dataset.action as 'left' | 'right' | 'run' | 'jump';
    const held = new Set<number>();
    const release = (event: PointerEvent) => {
      held.delete(event.pointerId);
      if (!held.size) {
        controller.setTouch(action,false);
        button.classList.remove('held');
      }
    };
    button.addEventListener('pointerdown',(event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      held.add(event.pointerId);
      controller.setTouch(action,true);
      button.classList.add('held');
    });
    button.addEventListener('pointerup',release);
    button.addEventListener('pointercancel',release);
    button.addEventListener('lostpointercapture',release);
    button.addEventListener('keydown',(event) => {
      if (event.code !== 'Space' && event.code !== 'Enter') return;
      event.preventDefault();
      controller.setTouch(action,true);
      button.classList.add('held');
    });
    const clear = () => {
      held.clear();
      controller.setTouch(action,false);
      button.classList.remove('held');
    };
    button.addEventListener('keyup',(event) => {
      if (event.code === 'Space' || event.code === 'Enter') clear();
    });
    button.addEventListener('blur',clear);
    window.addEventListener('blur',clear);
    controller.addEventListener('selectionchange',clear);
    document.addEventListener('visibilitychange',() => { if (document.hidden) clear(); });
  });
}
