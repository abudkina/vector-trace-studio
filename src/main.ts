import './main.css';
import { App } from './app/App';
import { NodeEditor } from './app/NodeEditor';
import { logger } from './utils/logger';

type Page = 'studio' | 'editor';

let current: { page: Page; instance: App | NodeEditor } | null = null;

function parseRoute(): Page {
  const hash = location.hash.replace(/^#/, '');
  if (hash === '/editor' || hash === 'editor') {
    return 'editor';
  }
  return 'studio';
}

function render(): void {
  const root = document.querySelector<HTMLElement>('#app');
  if (!root) {
    logger.error('Корневой элемент #app не найден');
    return;
  }

  current?.instance.destroy();

  const page = parseRoute();
  if (page === 'editor') {
    const editor = new NodeEditor(root);
    editor.start();
    current = { page, instance: editor };
  } else {
    const app = new App(root);
    app.start();
    current = { page, instance: app };
  }
}

window.addEventListener('hashchange', () => {
  render();
});

render();
