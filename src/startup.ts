let currentStage = 'Creating graphics device';

export function startupStage(stage: string): void {
  currentStage=stage;
  const loading=document.querySelector('#loading');
  if (loading) loading.textContent=stage+'…';
}

export function showStartupError(error: unknown): void {
  document.querySelector('#interface')?.remove();
  console.error(`[INK SHONEN startup: ${currentStage}]`,error);
  const loading=document.querySelector<HTMLElement>('#loading');
  if (!loading) return;
  const message=error instanceof Error?error.message:String(error ?? 'Unknown startup error');
  loading.replaceChildren();
  loading.style.cssText='position:fixed;inset:0;display:grid;place-content:center;gap:12px;padding:24px;font:14px/1.6 system-ui;color:#203d32;background:#c6d6c9;overflow:auto';
  const title=document.createElement('strong');
  title.textContent='The training ground could not finish opening.';
  const detail=document.createElement('pre');
  detail.style.cssText='margin:0;white-space:pre-wrap;overflow-wrap:anywhere;max-width:760px;font:13px/1.6 monospace';
  detail.textContent=`Stage: ${currentStage}\nError: ${message.slice(0,1600)}`;
  const retry=document.createElement('button');
  retry.textContent='Reload preview';
  retry.style.cssText='justify-self:start;padding:10px 16px;border:1px solid #203d32;border-radius:4px;background:#eef0df;color:#203d32;cursor:pointer';
  retry.addEventListener('click',()=>window.location.reload());
  loading.append(title,detail,retry);
}
