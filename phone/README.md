# Phone app: the first screens

A working mock-up for the phone app that comes later. Nothing links here and the web app does not use it.
Start the local site and open http://localhost:1300/phone/ (add `#start`, `#signup`, … to open one screen).

welcome → six questions (one is a position to play) → setting up the training → where it starts → what is inside → sign-up →
check your email → the knight's tour takes over. Also log-in and forgotten password.

- `plan.js`: the questions and what the training starts with, without any drawing.
- `belt.js`: the conveyor belt on the welcome screen, with boards that play by themselves.
- `phone.js`, `phone.css`: the screens. They use the app's board, knight, icons and font, and its animations and sounds (`js/fx.js`).

Still to do when it goes into the app: the real sign-up (`js/auth.js`), saving the answers to the account (the rating with `setGoal` in `js/goal.js`, which Settings uses too), a Home that follows
them, and starting `js/tour/` where `#ready` is now. Nothing typed here is sent.
