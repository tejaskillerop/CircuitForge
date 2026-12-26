# Raspberry Pi 5 (`raspberry-pi-5`)

- **Part ID:** `raspberry-pi-5`
- **Status:** `new-added`
- **Datasheet / Reference:** Raspberry Pi 5 Model B Hardware & Official 40-Pin J8 GPIO Header (`BCM2712` + `RP1` Southbridge)
- **Sources:**
  - Raspberry Pi Hardware Documentation: https://www.raspberrypi.com/documentation/computers/raspberry-pi-5.html
  - Official 40-pin GPIO Reference: https://www.raspberrypi.com/documentation/computers/raspberry-pi.html

## Physical Body & Dimensions
- **Body Shape:** Iconic green Raspberry Pi `85 × 56 mm` SBC PCB featuring the updated Pi 5 layout: **2×20 J8 GPIO header** top edge, bottom UART/Fan/PCIe-FPC & RTC battery header accents, right-edge **reversed USB/Ethernet stack** (2× blue USB 3.0 middle, 2× black USB 2.0, Gigabit Ethernet shield bottom-right — swapped vs Pi 4!), `BCM2712` + `RP1` black ICs, USB-C 5V/5A PD power jack, and physical power button.

## Pin Count & Order
- **Pin Count:** `40`
- **Pin Order:** `P1_3V3, P3_GPIO2, P5_GPIO3, P7_GPIO4, P9_GND, P11_GPIO17, P13_GPIO27, P15_GPIO22, P17_3V3, P19_GPIO10, P21_GPIO9, P23_GPIO11, P25_GND, P27_GPIO0, P29_GPIO5, P31_GPIO6, P33_GPIO13, P35_GPIO19, P37_GPIO26, P39_GND, P2_5V, P4_5V, P6_GND, P8_GPIO14, P10_GPIO15, P12_GPIO18, P14_GND, P16_GPIO23, P18_GPIO24, P20_GND, P22_GPIO25, P24_GPIO8, P26_GPIO7, P28_GPIO1, P30_GND, P32_GPIO12, P34_GND, P36_GPIO16, P38_GPIO20, P40_GPIO21`

## Markings & Polarity
- Strictly **3.3V** GPIO driven by the Pi 5 `RP1` I/O controller (`~16 mA` max/pin, NO internal ADC). Simplified Linux SBC model.
