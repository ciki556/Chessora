# Phone app: the first screens

A working mock-up for the phone app that comes later. Nothing links here and the web app does not use it.
Start the local site and open http://localhost:1300/phone/ (add `#week`, `#signup`, … to open one screen).

welcome → seven questions (one is a position to play) → making the plan → your week → what is inside → sign-up →
check your email → the knight's tour takes over. Also log-in and forgotten password.

- `plan.js`: the questions and the plan they make, without any drawing.
- `phone.js`, `phone.css`: the screens. They use the app's board, knight, icons and font.

Still to do when it goes into the app: the real sign-up (`js/auth.js`), saving the answers to the account, a Home that follows
the plan, and starting `js/tour/` where `#ready` is now. Nothing typed here is sent.

`knight.webp` is rendered with `tools/knight.py` from the knight of "A Beautiful Game" (ASWF, Khronos glTF Sample Assets),
under CC BY 4.0: it may be used commercially, but the app has to credit it (in its credits or sources page).
