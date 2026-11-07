import type {Page} from '@playwright/test';

// The running game keeps its fallback direction buttons in the native menu.
// Older fixture layouts still expose the same controls directly.
export async function steerButton(page: Page, selector: string, touch = false) {
  const menu = page.locator('#snake-game-menu');
  const open = await menu.count() > 0 && !(await menu.evaluate((element: HTMLDetailsElement) => element.open));
  if (open) await menu.locator('summary').click();
  if (touch) await page.locator(selector).tap(); else await page.locator(selector).click();
  if (open) await menu.locator('summary').click();
}

// A normal authenticated opponent command keeps this controls scenario clear of
// the initial head-on clash while game HTML loads. Native UI verifies all controls.
export async function steerOpponentNorth(page: Page, href: string) {
  await page.evaluate(async href => {
    const response = await fetch(href);
    if (!response.ok) throw new Error('Expected the owned public game page');
    const html = new DOMParser().parseFromString(await response.text(), 'text/html');
    const root = html.querySelector<HTMLElement>('#authoritative-game');
    if (!root?.dataset.userId || !root.dataset.matchId) throw new Error('Expected the authenticated actor');
    const own = root.dataset.userId, topic = `game:${root.dataset.matchId}`;
    const url = new URL('/game/websocket', location.href); url.protocol = 'ws:';
    url.searchParams.set('vsn', '2.0.0');
    url.searchParams.set('_csrf_token', document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')!.content);
    await new Promise<void>((resolve, reject) => {
      const socket = new WebSocket(url);
      const timer = setTimeout(() => {socket.close(); reject(new Error('Opponent setup timed out'));}, 7000);
      socket.onerror = () => {clearTimeout(timer); socket.close(); reject(new Error('Opponent setup denied'));};
      socket.onopen = () => socket.send(JSON.stringify(['1', '1', topic, 'phx_join', {}]));
      socket.onmessage = event => {
        const frame = JSON.parse(event.data);
        if (frame[3] !== 'phx_reply') return;
        if (frame[4].status !== 'ok') {clearTimeout(timer); socket.close(); reject(new Error('Opponent command rejected')); return;}
        if (frame[1] === '1') {
          const seq = frame[4].response.sequences[own];
          if (!Number.isInteger(seq)) {clearTimeout(timer); socket.close(); reject(new Error('Opponent sequence unavailable')); return;}
          socket.send(JSON.stringify(['1', '2', topic, 'input', {seq: seq + 1, angle: -Math.PI / 2, boost: false}]));
        } else if (frame[1] === '2') {
          clearTimeout(timer); resolve();
          // Navigation to the actual game UI closes this setup subscriber normally.
        }
      };
    });
  }, href);
}
