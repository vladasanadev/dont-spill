import { CoastalGame } from './CoastalGame.js';
import './style.css';
try { new CoastalGame(document.querySelector('#world')); }
catch(error){const el=document.querySelector('#error');el.hidden=false;el.textContent='This experience needs a browser with WebGL 2 enabled. Try a recent Chrome, Firefox or Safari. '+error.message;console.error(error);}
