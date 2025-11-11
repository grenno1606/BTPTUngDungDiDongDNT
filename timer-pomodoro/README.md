# Pomodoro Timer (Expo Router)

A simple Pomodoro timer app with Work/Break sessions, local notifications, and session history. Built with Expo + Expo Router.

## Features

- Work (25’) and Break (5’) modes
- Accurate timer across background/foreground using end-time math
- Local notification when a session finishes (Android/iOS)
- Keep screen awake while running
- Haptics feedback
- Session history persisted via AsyncStorage and automatic session restore

## Project structure

- `app/(tabs)/pomodoro.tsx` – Pomodoro screen (timer + history)
- `app/(tabs)/_layout.tsx` – Tab configuration (Home, Explore, Pomodoro)
- `components/ui/icon-symbol.tsx` – Cross-platform icon mapping

## Setup

```bash
npm install
npx expo start
```

If port 8081 is busy, start on another port:

```bash
npm run start -- --port 8082
```

## Usage

1. Open the app and switch to the Pomodoro tab (or tap "Go to Pomodoro" on Home).
2. Tap "Start Work (25’)" or "Start Break (5’)".
3. Allow notification permission when prompted to receive completion alerts.
4. Sessions are recorded in History; current session is restored after app reload.

## Notes

- On Android, a notification channel named `pomodoro` is used.
- In Expo Go, local notifications are supported; on a real device they will trigger in background.
- For quick testing: temporarily change `WORK_MIN`/`BREAK_MIN` in `pomodoro.tsx` to smaller values (e.g. `0.1`).

## License

This project is for educational purposes.
# porodomo-timer-
# porodomo-timer
# porodomo-timer
# porodomo-timer
