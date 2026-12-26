# Raspberry Pi Pico 2 (`pi-pico-2`)

- **Part ID:** `pi-pico-2`
- **Status:** `new-added`
- **Datasheet / Reference:** Raspberry Pi Pico 2 Official Datasheet (`RP2350`, Dual Cortex-M33 / Hazard3)
- **Sources:**
  - Raspberry Pi Pico 2 Datasheet: https://datasheets.raspberrypi.com/pico/pico-2-datasheet.pdf

## Physical Body & Dimensions
- **Body Shape:** Raspberry Pi emerald-green `51 × 21 mm` PCB with scalloped castellated dual 20-pin edge headers (`2.54 mm` pitch, `17.78 mm` span), silver micro-USB receptacle top edge, centered square **RP2350** black QFN-60 die marked with Raspberry logo, white BOOTSEL tactile pushbutton, onboard green LED (`GP25`), and 3 bottom SWD debug pads.

## Pin Count & Order
- **Pin Count:** `40`
- **Pin Order:** `GP0, GP1, GND, GP2, GP3, GP4, GP5, GND2, GP6, GP7, GP8, GP9, GND3, GP10, GP11, GP12, GP13, GND4, GP14, GP15, VBUS, VSYS, GND5, 3V3_EN, 3V3, ADC_VREF, GP28, AGND, GP27, GP26, RUN, GP22, GND6, GP21, GP20, GP19, GP18, GND7, GP17, GP16`
- **Pinout Mapping:** Exact 1–40 RP2350 Pico 2 footprint matching official datasheet Figure 2 (Left `1..20` top-to-bottom `GP0..GP15`, Right `40..21` top-to-bottom `VBUS..GP16`).

## Markings & Polarity
- Logic level **3.3V** (`GP26/27/28` are strictly `0–3.3V` 12-bit ADC inputs; `VSYS` takes `1.8V–5.5V`).

## Uncertainties & Simplifications
- Simplified RP2350 behavioral model maps `GP2/3/5/6/9/10/11/13` & `GP26–28` to the CircuitForge sketch runtime at 3.3V logic.
