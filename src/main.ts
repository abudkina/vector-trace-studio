import './main.css';
import { App } from './app/App';
import { logger } from './utils/logger';

const root = document.querySelector<HTMLElement>('#app');

if (!root) {
  logger.error('Корневой элемент #app не найден');
} else {
  const app = new App(root);
  app.start();

  window.addEventListener('beforeunload', () => {
    app.destroy();
  });
}
