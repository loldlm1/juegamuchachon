import { mountPractice } from './rebulu/runtime';

const host = document.querySelector<HTMLElement>('#practice')!;
const assetBase = new URL('assets/', new URL(import.meta.env.BASE_URL, document.baseURI)).href;
let current: ReturnType<typeof mountPractice>;
function enter() {
    host.replaceChildren();
    current = mountPractice(host, {
        assetBase,
        onExit: () => {
            const message = document.createElement('p');
            message.textContent = 'Has salido de Rebulú.';
            const again = document.createElement('button');
            again.textContent = 'Volver a Rebulú';
            again.addEventListener('click', enter, { once: true });
            host.append(message, again);
            again.focus();
        },
    });
}
enter();
window.addEventListener('pagehide', () => current.dispose());
