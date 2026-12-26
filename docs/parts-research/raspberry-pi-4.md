# Raspberry Pi 4 Model B (`raspberry-pi-4`)

- **Part ID:** `raspberry-pi-4`
- **Status:** `existing-improved`
- **Datasheet / Reference:** Raspberry Pi 4 Model B Datasheet & Official J8 40-Pin GPIO Header
- **Sources:**
  - Raspberry Pi 4 Datasheet: https://datasheets.raspberrypi.com/rpi4/raspberry-pi-4-datasheet.pdf
  - Raspberry Pi GPIO Docs: https://www.raspberrypi.com/documentation/computers/raspberry-pi.html

## Physical Body & Dimensions
- **Body Shape:** Classic green `85 × 56 mm` SBC layout represented with the 40-pin `2×20` J8 GPIO header (`2.54 mm` pitch), silver Gigabit Ethernet shield, stacked dual USB 3.0 (blue) & USB 2.0 (black) metal cages, USB-C power port, dual micro-HDMI ports, BCM2711 metal IHS shield, DSI/CSI ribbon latches, and 4 mounting standoffs.

## Pin Count & Order
- **Pin Count:** `40`
- **Pin Order:** `P1_3V3, P3_GPIO2, P5_GPIO3, P7_GPIO4, P9_GND, P11_GPIO17, P13_GPIO27, P15_GPIO22, P17_3V3, P19_GPIO10, P21_GPIO9, P23_GPIO11, P25_GND, P27_GPIO0, P29_GPIO5, P31_GPIO6, P33_GPIO13, P35_GPIO19, P37_GPIO26, P39_GND, P2_5V, P4_5V, P6_GND, P8_GPIO14, P10_GPIO15, P12_GPIO18, P14_GND, P16_GPIO23, P18_GPIO24, P20_GND, P22_GPIO25, P24_GPIO8, P26_GPIO7, P28_GPIO1, P30_GND, P32_GPIO12, P34_GND, P36_GPIO16, P38_GPIO20, P40_GPIO21`

## Markings & Polarity
- Strictly **3.3V** GPIO logic (~16 mA max/pin, NO internal ADC). Simplified Linux SBC model simulates 5V/3V3 rails and toggleable `GPIO18`.
