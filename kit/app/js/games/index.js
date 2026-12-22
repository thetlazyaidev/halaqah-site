// The homework mini-games. Each one has the same shape (see the shared contract):
//   id, name, blurb, blank(), form(data, changed), pasteHelp, parse(text), check(data),
//   fromLesson(lesson), size(data), start(data), view(state, done)
// Styles: css/games.css.

import quiz from './quiz.js';
import match from './match.js';
import order from './order.js';
import gaps from './gaps.js';
import baskets from './baskets.js';
import unscramble from './unscramble.js';

export const GAMES = [quiz, match, order, gaps, baskets, unscramble];

export const gameById = id => GAMES.find(g => g.id === id) || null;
