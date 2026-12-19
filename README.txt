JOVANICS MONEY MANAGER — PWA

This is an installable offline-capable web app, not an APK.

HOSTING / INSTALLATION
1. Extract this ZIP.
2. Upload the CONTENTS of this folder to a static host such as Netlify (not the ZIP itself).
3. Open the HTTPS site in Chrome on Android.
4. Choose Install app, or Chrome menu > Install app / Add to Home screen.
5. Open it once online so the service worker can cache the app. Then it can open offline.

FEATURES
- Expense entry, edit and delete
- Balance, daily spend and days remaining calculations
- Configurable plan amount, duration, reserve and start date
- PIN lock, CSV export, JSON backup and restore
- Offline caching after first successful online load

IMPORTANT
- Data is saved in this browser on this device; it does not sync to other devices.
- Keep backups. Clearing browser/app storage can erase records.
- The PIN is a convenience privacy lock, not high-security encryption.
- For best PWA installation and offline support, serve over HTTPS (Netlify does this).
- Scheduled notifications while the app is closed are not included.
