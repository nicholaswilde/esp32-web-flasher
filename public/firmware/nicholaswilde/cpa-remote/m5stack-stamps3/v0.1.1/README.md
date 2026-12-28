# :tv: Cardputer Adv Remote :keyboard:

[![Coveralls](https://img.shields.io/badge/dynamic/xml?url=https%3A%2F%2Fcoveralls.io%2Frepos%2Fgithub%2Fnicholaswilde%2Fcpa-remote%2Fbadge.svg%3Fbranch%3Dmain&query=%2F%2F*%5Blocal-name()%3D'text'%5D%5Blast()%5D&label=Coveralls&style=for-the-badge&logo=coveralls)](https://coveralls.io/github/nicholaswilde/cpa-remote?branch=main)
[![task](https://img.shields.io/badge/Task-Enabled-brightgreen?style=for-the-badge&logo=task&logoColor=white)](https://taskfile.dev/#/)
[![ci](https://img.shields.io/github/actions/workflow/status/nicholaswilde/cpa-remote/ci.yaml?label=ci&style=for-the-badge&branch=main&logo=github-actions)](https://github.com/nicholaswilde/cpa-remote/actions/workflows/ci.yaml)

Modular universal **IR + BLE HID keyboard remote** firmware for the [**M5Stack Cardputer-Adv**](https://shop.m5stack.com/products/m5stack-cardputer-adv-version-esp32-s3) (`m5stack-stamps3`, ESP32-S3), themed with **Catppuccin Mocha** and built with PlatformIO + Arduino.

## :sparkles: Features

- Flicker-free `240x135` `M5Canvas` sprite UI with pill status bar and live battery level.
- Horizontal card launcher inspired by `M5Cardputer-UserDemo` (`,` / `/` move, `Enter` open, `` ` `` returns).
- **Hybrid BLE Remote (`BLE + LG IR`)**: Pairs over Bluetooth LE (`NimBLE`) as `cpa-remote` for Apple TV navigation, media controls (with long-press `press()`/`release()`), and full QWERTY typing (`Tab` toggles `NAV` / `TYPE`), while sending LG TV IR (`=`, `-`, `m`, `p`) for volume, mute, and power (falling back to BLE media volume/mute when no hybrid IR command is mapped).
- Multi-protocol IR dispatch (`NEC`, `SAMSUNG`, `SONY`, `LG`, `RC5`, `RC6`, `PANASONIC`/`KASEIKYO`, `JVC`, `DENON`, `SHARP`, `RAW`) on built-in IR LED (**GPIO 44**, 38 kHz), with hold-to-repeat (`=`/`-`, `; . , /`).
- **Multi-Device Macros**: Bind a single key to a non-blocking timed sequence (`steps[]` with `device`, `key`/`label`, `delay_ms`) across IR and BLE devices; press `` ` `` to abort mid-sequence.
- **IR Signal Capture & Learning**: Capture unknown remotes via an optional 38 kHz receiver (e.g., M5Stack IR Unit) on Grove Port.A (`G1`/`G2`) in **Settings → IR Learn**, test-transmit captured buttons, and save directly to `/remotes/<name>.ir` with auto-reload.
- Toggleable speaker click/error tones in **Settings**, display brightness / auto-dim / screen-off timeouts, BLE radio toggle (advertising pauses off BLE cards), Wi-Fi idle auto-off timeout, and automatic resume of the last opened device (or JSON `default_device`) on boot.
- Pre-configured **Apple TV** (IR NEC Pair ID `0xC5`), **BLE Remote** (`BLE + LG IR`), and **LG TV** (IR NEC) profiles as built-in defaults.
- **User-Editable Config**: Loads `/cpa-remote.json` and Flipper-IRDB `/remotes/*.ir` files (with optional `key:` overrides) from **microSD** or **LittleFS** fallback.
- **Custom Wi-Fi Manager**: Battery-friendly auto-connect-if-saved / AP-on-demand setup (`cpa-remote-XXXX`), Catppuccin Mocha captive portal (`http://192.168.4.1`), STA dashboard (`http://cpa-remote.local`), web OTA firmware updates (`/update`), and Improv Wi-Fi serial provisioning.
- Automatic post-build merged ESP32-S3 image (`cpa-remote-merged.bin`) ready for M5Launcher or web flashers.

## :keyboard: BLE Remote (Apple TV BLE + LG TV IR)

### :link: Pairing

1. In the launcher, press `/` to select **BLE Remote**, then press `Enter`.
2. On Apple TV, open **Settings → Remotes and Devices → Bluetooth → Other Devices → `cpa-remote`**.
3. Wait for the status pill to turn green (`BLE Connected`).

> [!TIP]
> **Re-pairing / connection loops:** After reflashing or changing `ble_name`, press `Opt + Del` inside **BLE Remote** to clear bonds on Cardputer-Adv, select `cpa-remote` → **Forget Device** on Apple TV (**Settings → Remotes and Devices → Bluetooth**), then pair again.

### :video_game: `BLE · NAV` Keybindings

| Key | Action | Transport / Code |
| --- | --- | --- |
| `;` | UP | BLE |
| `.` | DOWN | BLE |
| `,` | LEFT | BLE |
| `/` | RIGHT | BLE |
| `Enter` | OK | BLE |
| `Space` | PLAY/PAUSE | BLE |
| `Del` | MENU (`Esc`) | BLE |
| `h` | HOME (double-tap for App Switcher / Recents, hold for Control Center) | BLE |
| `r` | RECENTS (App Switcher double-tap Home) | BLE |
| `x` | STOP | BLE |
| `b` | SCRUB- (rewind / skip back; hold to scrub) | BLE |
| `f` | SCRUB+ (fast-forward / skip forward; hold to scrub) | BLE |
| `[` | PREV TRACK | BLE |
| `]` | NEXT TRACK | BLE |
| `s` | SEARCH | BLE |
| `=` | VOL+ | LG TV IR (`0x20DF40BF`) or BLE fallback |
| `-` | VOL- | LG TV IR (`0x20DFC03F`) or BLE fallback |
| `m` | MUTE | LG TV IR (`0x20DF906F`) or BLE fallback |
| `p` | POWER | LG TV IR (`0x20DF10EF`) |
| `Tab` | Toggle `NAV` / `TYPE` mode | — |
| `Ctrl + Del` | Clear active text field (`Cmd+A` + `Backspace`, `TYPE` mode) | BLE |
| `Opt + Del` | Clear BLE bonds (re-pair) | — |
| `` ` `` | Back to Devices | — |

Holding `Enter`, `h`, `Del`, `Space`, `x`, `b`, `f`, `[`, `]`, `s`, or BLE `m` sends separate HID `press()` / `release()` events (`BLE Hold: <label>` after `500 ms`) so Apple TV long-press actions (Control Center, context menus, timeline scrubbing) work natively. Pressing `r` (or double-tapping `h`, HID Consumer Control `AC Home`) opens the Apple TV App Switcher (Recents), whereas double-pressing `Del` (`MENU` / `Esc`) only sends Back twice. In **`BLE · TYPE`** mode, the Cardputer-Adv keyboard sends full QWERTY text directly into Apple TV search and login fields (`Fn + ; . , /` for arrows, `Fn + Del` for `Esc`, `Ctrl + Del` to clear field). Hybrid IR volume, mute, and power keys apply in `NAV` mode (and work even before BLE connects).

## :tv: Apple TV (IR) Keybindings

| Key | Action | NEC Code |
| --- | --- | --- |
| `;` | UP | `0x77E150C5` |
| `.` | DOWN | `0x77E130C5` |
| `,` | LEFT | `0x77E190C5` |
| `/` | RIGHT | `0x77E160C5` |
| `Enter` | OK | `0x77E13AC5` |
| `Space` | PLAY/PAUSE | `0x77E1FAC5` |
| `Del` | MENU | `0x77E1C0C5` |
| `` ` `` | Back to Devices | — |

> [!NOTE]
> Apple's IR protocol has no TV/Home code. Double-pressing `Del` (`MENU`) only sends Back twice and does not open App Switcher (Recents). Use **BLE Remote** instead (double-tap `h` for Recents, hold `h` for Control Center).

## :satellite: LG TV (IR) Keybindings

| Key | Action | NEC Code |
| --- | --- | --- |
| `p` | POWER | `0x20DF10EF` |
| `=` | VOL+ | `0x20DF40BF` |
| `-` | VOL- | `0x20DFC03F` |
| `m` | MUTE | `0x20DF906F` |
| `i` | INPUT | `0x20DFD02F` |
| `` ` `` | Back to Devices | — |

## :signal_strength: Wi-Fi Manager

Scroll all the way right in the launcher (past **LG TV**) and open **Settings** to toggle Wi-Fi **ON/OFF**, toggle **Wi-Fi Always On** (`ON`/`OFF`, synced with **Wi-Fi Timeout** `Always On`, `3m`, `5m`, `10m`, `15m`), enter credentials via **Manual Wi-Fi**, launch the AP setup portal, view Wi-Fi status, forget saved credentials, toggle **BLE Radio** (`ON (Auto)` / `OFF`; advertising stops when leaving a BLE remote card), adjust **Brightness** (`10%`–`100%`), **Auto-Dim** (`Off`, `15s`, `30s`, `1m`, `2m`), **Screen Off** (`Off`, `30s`, `1m`, `2m`, `5m`), - Toggle **IMU Wake** (BMI270 pickup-to-wake, `ON` by default) and **Flip Mute** (face-down mute gesture, `N/A` if IMU absent), toggle **Sound** feedback **ON/OFF**, launch **IR Learn** (Grove Port.A RX), select **IR RX Pin** (`G1` / `G2`), toggle **Voice STT** (`OFF` by default; shows `ON (JSON)` / `ON (Saved)` / `ON (No URL)` when enabled), or run **Reload Config** (use `;` / `.` to navigate and `,` / `/` or `Enter` to adjust; press `w` directly from the launcher to jump to the Wi-Fi status screen). When no network credentials are saved, the radio stays idle (`WIFI_OFF`) at boot to conserve battery. When display sleep is active, the first keypress wakes the screen cleanly without firing a command; pressing a key while dimmed wakes and passes through.

### Manual Wi-Fi Entry (`Settings → Manual Wi-Fi`)

Modeled after `M5Cardputer-UserDemo`:

- Prompts sequentially for **SSID** then **Password** (pre-filled with saved values if present; leave password blank for open networks).
- Controls: `Enter` next/connect, `Del` backspace, `Fn + Del` clear line, `Tab` toggle password masking, `` ` `` cancel/back.
- Saves credentials to NVS only after connecting successfully; press `Enter` after a failure to retry.

### On-Device Controls

| Key | Action |
| --- | --- |
| `a` | Start AP setup portal (`cpa-remote-XXXX` at `http://192.168.4.1`) |
| `r` | Connect / retry saved Wi-Fi network |
| `o` | Turn Wi-Fi radio off (keeps saved credentials) |
| `x` | Forget saved Wi-Fi credentials and turn radio off |
| `` ` `` | Back to Devices |

### Web Portal & Endpoints

- **AP Setup Mode** (`http://192.168.4.1`): Catppuccin Mocha captive portal with async network scanner (`/scan`), clickable SSID picker with RSSI/lock status, password eye toggle, mDNS hostname field, **Keep Wi-Fi always on** checkbox, and OTA link (`/update`).
- **STA Dashboard** (`http://cpa-remote.local` or device IP): Clean navigation hub linking to dedicated sub-pages: **Apple TV Text** (`/remote`), **Integrations** (`/integrations` — Home Assistant & Voice Search STT), **Wi-Fi & Network** (`/wifi` — connection details, credentials, always-on option, Reboot to AP Setup Mode, Forget Wi-Fi & Reset), **Config Manager** (`/config`), and **Firmware Update** (`/update`).
- **Web Config Manager** (`/config`): Catppuccin Mocha file manager to list, upload, create, edit, and delete `/cpa-remote.json` and `/remotes/*.ir` / `*.json` on SD (or LittleFS fallback). Saving, uploading, or deleting triggers hot-reload automatically (also available manually on-device via **Settings → Reload Config** or `POST /config/reload`).
- **Status JSON** (`/api/status`): Returns current version, Wi-Fi state, SSID, IP, RSSI, hostname, AP SSID, config source, Wi-Fi idle timeout (`idle_timeout_s`), `wifi_always_on`, `last_error`, `stt_enabled`, `stt_configured` / `stt_url`, and `ha_configured` / `ha_url` / `ha_token_set` (raw token is never returned).
- **Home Assistant Integration**: Set shared `ha_url` (and optional `ha_token`) in `/cpa-remote.json`, on-device via **Settings → Home Assistant** (URL + masked token stored in NVS) and **Settings → HA State Poll**, or from the STA dashboard **Home Assistant** box / `POST /api/ha-config` (`{"url":"http://192.168.1.50:8123","token":"<llat>"}` or `"clear_token":true`) so secrets stay out of JSON. Devices with `"mode": "ha"` (and macro steps) accept shorthand `domain`, `service`, `entity_id`, and optional `data`, which `config_loader.cpp` expands into `POST <ha_url>/api/services/<domain>/<service>` with `Authorization: Bearer <ha_token>`. Active remote pages poll `/api/states/<entity_id>` every 15s (and 500 ms after a successful command; disable globally via **Settings → HA State Poll** / `"ha_state_poll": false` or per device via `"state_poll": false`) to highlight `ON` entities in yellow and dim `OFF` entities (`UNAVAILABLE` bordered red). BLE `now_playing_url` polls also attach the HA Bearer token automatically when sharing the same `ha_url` origin.
- **Voice Search (STT) Push-to-Talk**: Disabled (`OFF`) by default in **Settings -> Voice STT** (`v`/`G0` are silently ignored until toggled `ON`). Once enabled, hold `v` (in BLE NAV mode) or `G0` (`BtnA`, in BLE NAV or TYPE mode) to stream 16 kHz mono 16-bit PCM from the ES8311 microphone via chunked HTTP multipart WAV to a LAN Whisper endpoint (e.g. `whisper.cpp` `/inference`), then automatically type the sanitized transcript over BLE HID. Configure `stt_url` via the STA dashboard or `POST /api/stt-config` (`{"url":"http://192.168.1.60:8080/inference"}`), or set `stt_url`, `stt_auth`, `stt_model`, and `stt_submit` in `/cpa-remote.json`.
- **LAN HTTP Webhooks & Now Playing Bridge**: Add `"mode": "webhook"` devices (with `url`, optional `method`, `body`, `content_type`, and `headers`) or macro webhook steps (`url` / `webhook`) to trigger Home Assistant or `pyatv` bridges over plain LAN HTTP (`GET`/`POST`/`PUT`; HTTPS unsupported on-device). Optional `now_playing_url` (top-level or per BLE device) polls Home Assistant `/api/states/media_player.*` or flat bridge JSON every 15s and renders `NP: ...` on the BLE Remote status pill.
- **Remote Control REST API**:
  - `GET /api/devices`: Lists loaded IR/BLE/webhook devices, modes, and available command keys/labels (`transport`: `"ir"`, `"ble"`, `"macro"`, or `"webhook"`). Webhook headers, bodies, and URLs are never exposed.
  - `POST /api/send`: Queues a command onto the main loop for safe IR/BLE/macro/webhook dispatch. Accepts JSON (`{"device":"LG TV","key":"="}` or `{"device":"Apple TV","label":"PLAY/PAUSE"}`) or form/query parameters. Returns `200` when queued, `400` on invalid request/placeholder, `404` when device/command not found, and `503` when BLE is disabled/disconnected (or queue full).
  - `POST /api/type`: Queues printable ASCII text (up to `256` chars) to type over BLE HID into the active Apple TV text/search/login field. Accepts JSON (`{"text":"Severance","clear":true,"submit":true}`) or form parameters. Returns `200` when queued, `400` on invalid text/empty request, and `503` when BLE is disabled/disconnected (or queue full).
  - `POST /api/stt-config`: Saves or clears the NVS-backed LAN STT HTTP endpoint URL (`{"url":"http://192.168.1.60:8080/inference"}`, empty string clears).
  - `POST /api/ha-config`: Saves or clears NVS-backed Home Assistant `url` and optional `token` (`clear_token: true` clears saved token; omitting `token` preserves the existing one) and reloads config immediately.
  ```bash
  curl http://cpa-remote.local/api/devices
  curl -X POST http://cpa-remote.local/api/send \
    -H "Content-Type: application/json" \
    -d '{"device":"LG TV","label":"VOL+"}'
  curl -X POST http://cpa-remote.local/api/type \
    -H "Content-Type: application/json" \
    -d '{"text":"Severance","clear":true,"submit":true}'
  ```
- **Web OTA** (`/update`): Drag-and-drop update page. Upload **`firmware.bin`** (app image), **not** `cpa-remote-merged.bin`.
- **Improv Wi-Fi (Serial)**: Provision Wi-Fi credentials directly over USB serial (`115200` baud) using any Improv-compatible web tool.

## :hammer_and_wrench: Commands

Requires [Task](https://taskfile.dev/) and [PlatformIO Core](https://platformio.org/):

```bash
task build     # Compile firmware and generate merged .bin
task merge     # Build and inspect .pio/build/m5stack-stamps3/cpa-remote-merged.bin
task flash     # Flash over USB (alias for task upload)
task monitor   # Serial monitor (115200 baud)
task uam       # Upload and monitor
task eau       # Erase flash and upload
task clean     # Clean build artifacts
task check     # PlatformIO static analysis
task test      # Run Python + native C++ unit tests
task coverage:report # Generate and show native C++ coverage report
task coverage:upload # Upload coverage report to Coveralls.io
task uploadfs  # Upload LittleFS data/ directory
task release   # Validate, bump version.txt, tag, and push release
task release:summary # Generate categorized GitHub release notes
```

`platformio.ini` sets `upload_flags = --no-stub` at `460800` baud for reliable ESP32-S3 USB-Serial/JTAG flashing (note: `task erase` / `task eau` still require the esptool stub).

## :zap: Flashing Cardputer-Adv

### :radio_button: Download Mode (G0 Button)

1. Hold the **G0** button on the Cardputer-Adv.
2. Connect USB-C (or press **Reset** while holding **G0**).
3. Release **G0**, then run `task flash`.

### :package: Release Files

Each tagged GitHub release attaches the following assets:

| File | Description |
| --- | --- |
| `cpa-remote-<tag>-merged.bin` | Full merged ESP32-S3 binary (`bootloader.bin` + `partitions.bin` + `boot_app0` + `firmware.bin`) for single-file flashing at offset `0x0` via `esptool` / `esp32-web-flasher`, or launching from M5Launcher. |
| `cpa-remote-<tag>-firmware.bin` | App-only binary for web OTA updates (`/update`) or M5Launcher. Do **not** flash standalone at offset `0x0`. |
| `cpa-remote-<tag>-m5stack-stamps3.zip` | Complete archive containing `cpa-remote-merged.bin`, `firmware.bin`, `bootloader.bin` (offset `0x0`), `partitions.bin` (offset `0x8000`), `README.md`, `LICENSE`, and `version.txt` for archival or multi-file flashing. |
| `SHA256SUMS.txt` | SHA-256 checksums for verifying downloaded assets (`sha256sum -c SHA256SUMS.txt`). |

### :rocket: M5Launcher / ESP32 Web Flasher

Build with `task merge` to produce:

```text
.pio/build/m5stack-stamps3/cpa-remote-merged.bin
```

- **M5Launcher:** Copy `cpa-remote-merged.bin` (or `firmware.bin`) to the SD card and launch from the M5Launcher menu.
- **esp32-web-flasher / esptool:** Flash `cpa-remote-merged.bin` at offset **`0x0`** with chip **`esp32s3`**.

## :file_folder: Custom Config (SD Card / LittleFS)

At boot, `cpa-remote` checks **microSD** (`SCK=40, MISO=39, MOSI=14, CS=12`), then **LittleFS** internal flash (`data/` uploaded via `task uploadfs`), and falls back to built-in defaults when neither has config files.

- Launcher footer shows `SD` or `FS` when external config is active.
- On IR remotes with more than 8 commands, press `Tab` to page the keybinding cheatsheet (`Tab:Pg X/Y`).

### JSON Config (`/cpa-remote.json`)

See [examples/cpa-remote.json](examples/cpa-remote.json) for a full example:

- `ble_name`: optional Bluetooth keyboard name (default `"cpa-remote"`).
- `default_device`: optional device name to open automatically on boot when no last-opened device is saved.
- `include_defaults`: merge built-in devices (`true` by default when `devices` is omitted/empty, `false` when `devices` is provided).
- `devices[]`: `name`, `subtitle`, `mode` (`"ir"`, `"ble"`, or `"macro"`), `accent` (Catppuccin Mocha name like `"blue"`, `"teal"`, `"mauve"`, `"peach"`), `ble_slot` (`0`–`3` for multi-host BLE profiles; slots `1`–`3` derive distinct static random MACs so multiple Apple TVs stay paired independently), `ble_name` (optional per-device advertised name, max 18 chars; auto-suffixed `-2`..`-4` if omitted), `hybrid_ir` (target IR device name or inline command array), and `commands[]`.
- **Multi-host BLE example:**
  ```json
  { "name": "Living ATV", "mode": "ble", "ble_slot": 0, "ble_name": "cpa-living", "hybrid_ir": "LG TV" },
  { "name": "Bedroom ATV", "mode": "ble", "ble_slot": 1, "ble_name": "cpa-bedroom" }
  ```
  Pressing `Opt + Del` inside a BLE remote clears only that slot's bond (preserving other hosts).
- `commands[]`: `key` (single char or `"enter"`, `"space"`, `"del"`), `label`, `protocol` (`NEC`, `SAMSUNG`, `SONY`, `LG`, `RC5`, `RC6`, `PANASONIC`/`KASEIKYO`, `JVC`, `DENON`, `SHARP`, `RAW`), `code` (hex string or integer) + `bits`, `freq` + `raw` timing array, or `steps[]` for macros.
- **Macro `steps[]`**: each object accepts `device` (target device name, defaults to current card), `key` or `label`, `hold_ms` (timed BLE key hold-and-release, up to `10000 ms`, e.g., `1200` on `HOME` for tvOS Sleep/Control Center), `text` (printable ASCII string typed over BLE HID, up to `256` chars) with optional `clear` / `submit` booleans, and `delay_ms` (wait after step, up to `30000 ms`; standalone delay steps omit `key`/`label`/`text`). Sequences execute non-blockingly and can be aborted with `` ` ``.

### Flipper `.ir` Files (`/remotes/*.ir`)

Drop Flipper-IRDB `.ir` files into `/remotes/` on the SD card (or `data/remotes/` for LittleFS). Supported protocols: `NEC`, `NECext`, `Samsung32`, `SIRC`, `SIRC15`, `SIRC20`, `LG`, `RC5`, `RC5X`, `RC6`, `Kaseikyo`/`Panasonic`, `JVC`, `Denon`, `Sharp`, and `raw`.

You can also capture signals directly via **Settings → IR Learn** using an external 38 kHz receiver connected to Grove Port.A (`G1` white wire by default, or `G2` yellow wire via **IR RX Pin** / `Tab`). Captured signals decode to Flipper `.ir` parsed entries (with automatic `RAW` fallback), support `Tab` test-transmit before saving, and save to `/remotes/<name>.ir` with automatic config reload.

Add an optional `key:` line to any command to bind a specific Cardputer key (omitted keys auto-assign by command name like `Power` → `p`, `Vol_up` → `=`, `Vol_dn` → `-`, `Mute` → `m`). See [examples/remotes/lg_tv.ir](examples/remotes/lg_tv.ir).

To convert `.ir` files into a `cpa-remote.json` file (with matching protocol encoding and key mappings):

```bash
uv run scripts/ir_to_json.py examples/remotes/lg_tv.ir -o cpa-remote.json
```

#### Custom Apple TV "Learn Remote" Preset

Stock Apple Aluminum IR (`0x77E1__C5`) only has 7 buttons. To add Stop, Rewind, Fast-Forward, Skip Back/Fwd, Subtitles, and Info over IR without BLE pairing:

1. Copy [examples/remotes/apple_tv_learned.ir](examples/remotes/apple_tv_learned.ir) (unused NEC address `0x5A`, 17 buttons) to `/remotes/apple_tv_learned.ir` on your SD card (or upload via `/config`).
2. Reload config (**Settings → Reload Config**) and open **apple_tv_learned**.
3. On Apple TV, open **Settings → Remotes and Devices → Learn Remote** and learn `Up`, `Down`, `Left`, `Right`, `Select`, and `Menu` by pressing `;`, `.`, `,`, `/`, `Enter`, and `Del`.
4. Select **Set Up Playback Buttons** and learn `Play` (`Space`), `Pause` (`p`), `Stop` (`x`), `Rewind` (`b`), `Fast_Fwd` (`f`), `Skip_Back` (`[`), `Skip_Fwd` (`]`), `Prev_Ch` (`1`), `Next_Ch` (`2`), `Subtitles` (`c`), and `Info` (`i`).

## :heavy_plus_sign: Adding a Built-In Device

1. Edit `buildDefaultDevices()` in [src/config_loader.cpp](src/config_loader.cpp) (use `code = 0` for unmapped placeholders).
2. Set a `Theme::*` accent from [include/config.h](include/config.h) and a `DeviceMode` (`DeviceMode::IR` or `DeviceMode::BLE_KEYBOARD`).
3. Run `task merge && task check`, then flash with `task flash`.

## :balance_scale: License

[Apache License 2.0](LICENSE)

## :writing_hand: Author

This project was started in 2026 by [Nicholas Wilde](https://github.com/nicholaswilde/).
