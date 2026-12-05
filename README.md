# Production Pro Timer

Production Pro Timer is a lightweight browser-based time study and production estimate tool. It measures a sample run, calculates ideal production time, and applies a configurable real-world allowance model for fatigue, handling, documentation, and production delays.

The app is designed to run as static files. You can open `index.html` directly from a local folder or from a shared network location such as Samba.

## Features

- Stopwatch-style production sample timer.
- Manual time entry using HH:MM:SS fields.
- Job reference normalization with `FRM` prefix.
- Ideal MP and total estimate calculation.
- Real production estimate using configurable factors.
- Calibration page with presets.
- Browser-local activity log for the last 5 saved entries.
- Separate methodology page explaining the allowance model.

## Project Structure

```text
.
|-- index.html              # Main timer app
|-- calibration.html        # Calibration and preset management
|-- logs.html               # Full production log viewer
|-- methodology.html        # Technical model explanation
|-- css/
|   `-- styles.css
`-- js/
    |-- app.js              # Main app wiring and DOM updates
    |-- calculator.js       # Production estimate algorithm
    |-- calibration.js      # Calibration page logic
    |-- format.js           # Time formatting helpers
    |-- logs.js             # Full log viewer
    |-- storage-local.js    # localStorage persistence
    |-- storage-manager.js  # browser storage facade
    `-- timer.js            # Timer state and elapsed time handling
```

## Running

Open `index.html` in a browser.

No build step, package manager, or server is required.

For shared use, place the whole folder on a network share and open:

```text
index.html
```

## Calibration

Open `calibration.html` or use the `Calibration` link from the main app.

The `Production Losses` slider runs from 0 (low losses) through 50 (the preset baseline) to 100 (high losses). It adjusts the base allowance, maximum dynamic allowance, curve shape and batch sensitivity together. The preset's shift length stays fixed. Older presets start at 50 and keep their original estimates.

To fit the slider to a completed job, enter the sample quantity, total quantity, sample time and actual hours under **Test Estimate**, then choose `AUTO-FIT PROFILE`. The slider moves to the setting with the closest estimate within its range. Check **Error vs Actual** before saving the preset.

## Calibration Presets

Calibration presets are stored locally in the browser.

You can:

- load the built-in `Default` preset,
- save a new preset,
- update an existing custom preset,
- delete a custom preset,
- set the active preset used by the main timer.

The active preset name is shown on the main timer page.

## Storage Notes

The app stores production data in browser `localStorage` under these keys:

- activity log: `genericProdLog`
- calibration presets: `prodTimerCalibrationPresets`
- active preset: `prodTimerActiveCalibrationPresetId`

Data remains on the current browser profile and device. Clearing site data or browser storage removes the saved logs and calibration presets.

## License

MIT License 2026.

Created by Damian Michalowski @Damizon.
