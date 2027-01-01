import { CourtCamera } from './camera';
import { FIGHTER_DEFINITIONS, selectFighter, type Fighter } from './characters/stickman';

export function createInterface(camera: CourtCamera,fighters: Fighter[]): void {
  const ui = document.createElement('div');
  ui.id = 'interface';
  ui.innerHTML = `
    <header class="masthead">
      <a class="wordmark" href="./" aria-label="INK SHONEN home">INK<span>SHONEN</span><i aria-hidden="true"></i></a>
      <div class="scene-label"><span class="status-dot"></span> TRAINING GROUND <span class="divider">/</span> SCENE STUDY 01</div>
      <span class="phase">EARLY FOUNDATION</span>
    </header>
    <section class="intro" aria-labelledby="scene-title">
      <p class="eyebrow">A QUIET PLACE TO BEGIN</p>
      <h1 id="scene-title">Before the<br><em>first strike.</em></h1>
      <p class="description">Four colors. One court.<br>The beginning of INK SHONEN.</p>
    </section>
    <nav class="view-tools" aria-label="Camera controls">
      <button id="overview" title="Return to the court overview (Home)">Court view <span aria-hidden="true">↗</span></button>
      <div class="zoom-tools"><button id="zoom-in" aria-label="Zoom in">+</button><button id="zoom-out" aria-label="Zoom out">−</button></div>
    </nav>
    <footer class="scene-footer">
      <div class="roster-block"><p class="eyebrow">MEET THE FOUR <span>/ SELECT TO INSPECT</span></p>
      <div class="roster" role="group" aria-label="Inspect a stickman">
        ${FIGHTER_DEFINITIONS.map((fighter,index) => `<button class="fighter" data-fighter="${fighter.id}" aria-pressed="${index === 0}" style="--fighter:${fighter.hex}"><span class="swatch" aria-hidden="true"></span>${fighter.label}<span class="fighter-number">0${index+1}</span></button>`).join('')}
      </div></div>
      <div class="scene-notes"><p>Drag to look around <span>·</span> Scroll or pinch to zoom</p><p class="scope-note">Static scene only. Movement & combat are not available.</p></div>
    </footer>
    <p id="selection-status" class="sr-only" role="status" aria-live="polite">Court overview. Four standing stickmen.</p>
  `;
  document.body.appendChild(ui);
  ui.querySelector('#overview')!.addEventListener('click',() => {
    camera.overview();
    ui.querySelector('#selection-status')!.textContent = 'Court overview. Four standing stickmen.';
  });
  ui.querySelector('#zoom-in')!.addEventListener('click',() => camera.zoomBy(0.85));
  ui.querySelector('#zoom-out')!.addEventListener('click',() => camera.zoomBy(1.15));
  ui.querySelectorAll<HTMLButtonElement>('[data-fighter]').forEach((button) => {
    button.addEventListener('click',() => {
      const definition = FIGHTER_DEFINITIONS.find((item) => item.id === button.dataset.fighter)!;
      const selected = selectFighter(fighters,definition.id);
      ui.querySelectorAll('[data-fighter]').forEach((item) => item.setAttribute('aria-pressed',String(item === button)));
      camera.inspect(selected.position);
      ui.querySelector('#selection-status')!.textContent = `Inspecting ${definition.label}. Drag the court to adjust the camera.`;
    });
  });
}
