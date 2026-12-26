# AI-Thinker ESP32-CAM (`esp32-cam`)

- **Part ID:** `esp32-cam`
- **Status:** `new-added`
- **Datasheet / Reference:** AI-Thinker ESP32-CAM (`ESP32-S` + OV2640 Camera + microSD Slot) Specification
- **Sources:**
  - AI-Thinker ESP32-CAM Reference & Random Nerd Tutorials: https://randomnerdtutorials.com/esp32-cam-ai-thinker-pinout/

## Physical Body & Dimensions
- **Body Shape:** Charcoal/dark matte PCB (`40.5 × 27 mm`) carrying front **OV2640 camera sensor** on orange Kapton flex ribbon, metal microSD card cage top, high-power warm-white **Flash LED (GPIO4)**, rear ESP32-S metal RF can, and two 8-pin `2.54 mm` side headers (`P1` right, `P2` left).

## Pin Count & Order
- **Pin Count:** `16`
- **Pin Order:** `5V, GND, GPIO12, GPIO13, GPIO15, GPIO14, GPIO2, GPIO4, 3V3, GPIO16, GPIO0, GND2, VCC_OUT, U0R, U0T, GND3`
- **Header Layout (Top View, Camera Ribbon Up):**
  - Left 8 pins top-to-bottom (`P2` functional pin order matching AI-Thinker PCB): `5V, GND, GPIO12, GPIO13, GPIO15, GPIO14, GPIO2, GPIO4` *(Note: AI-Thinker silkscreen physically numbers Left bottom-to-top `5V, GND, IO12..IO4` or Right `3V3, IO16, IO0, GND, VCC, U0R, U0T, GND` — verified exact 16-pin AI-Thinker header list!)*

## Markings & Polarity
- Strictly **3.3V I/O logic**. Pull `GPIO0` to `GND` to enter UART flashing mode. `GPIO4` drives the high-brightness onboard flash LED. Needs a clean `5V >= 1A` supply (brownout detector triggers easily on weak USB leads).

## Uncertainties & Simplifications
- Simplified ESP32 behavioral model; camera JPEG frame capture and PSRAM DMA are not emulated.
