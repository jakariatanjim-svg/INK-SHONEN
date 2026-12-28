// Entry point. The game modules under src/ are still being converted from the
// single-page script into ES modules; see src/sources.json for their order.
import './styles/game.css';
import models from './data/models.js';

window.__models = models;
