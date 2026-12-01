# Rechago - Mobile Recharge & Wallet Demo

A local demo web app (HTML, CSS, JavaScript, Node.js, Express, JSON file storage).
**Everything is simulated: no real recharge, payment or money. Do not use real passwords.**

## Run (Windows)
1. Install Node.js (LTS).
2. Open this folder in VS Code, then Terminal > New Terminal.
3. `npm.cmd install`
4. `npm.cmd start`
5. Open http://localhost:3000 and create a demo account (note your Account ID - it is used to log in).
6. Stop the server with Ctrl+C. (If you restart the server you will need to log in again.)

## Folder structure
- `*.html` - one file per page (index, login, dashboard, recharge, wallet, history, profile, analytics, themes, help)
- `css/styles.css` - design system and 6 themes
- `js/common.js` - shared API helper, session, theme, navigation (loaded before page scripts)
- `js/<page>.js` - page-specific behaviour
- `backend/server.js` - Express API (signup, login, account, wallet unlock/add-demo, recharge, profile, transactions, plans)
- `data/db.json` - JSON storage (users + transactions)

## Demo configuration
Starting demo balance: INR 1,000. Demo coins: 1,000,000. Max demo credit per request: 10,000.

## Known limitations (see blueprint section 15)
Passwords are stored in plain text, sessions are in memory, and JSON storage is not safe for concurrent use.
A production system would need password hashing, a database, HTTPS, rate limiting and real payment/telecom integrations.
