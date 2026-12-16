import { CoastalGame } from './CoastalGame.js';
import './style.css';

function showError(error) {
  const message = document.querySelector('#error');
  message.hidden = false;
  message.textContent = 'The coast could not open. Try a browser with WebGL 2 enabled.';
  console.error(error);
}

requestAnimationFrame(() => setTimeout(() => {
  try {
    const game = new CoastalGame(document.querySelector('#world'));
    game.ready.catch(showError);
  } catch (error) { showError(error); }
}, 0));
