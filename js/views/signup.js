// #/signup — the sign-up form lives in login.js.
import { render as loginRender } from './login.js';
export const render = (main, args) => loginRender(main, args, { mode: 'signup' });
