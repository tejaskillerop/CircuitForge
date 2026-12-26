# MicroSD Card SPI Module (`microsd-module`)

- **Part ID:** `microsd-module`
- **Status:** `new-added`
- **Datasheet / Reference:** Standard 6-Pin MicroSD / MicroSDHC SPI Adapter Module (`AMS1117-3.3` + `74LVC125A` Level Shifter)
- **Sources:**
  - Components101 MicroSD Adapter Module: https://components101.com/modules/micro-sd-card-module-arduino-pinout-datasheet

## Physical Body & Dimensions
- **Body Shape:** Deep-cobalt blue PCB (`42 × 24 mm`) with 4 corner M2 mounting holes, bright brushed-steel spring-loaded push-push **MicroSD socket** sticking out top edge, black **AMS1117-3.3** LDO regulator, **74LVC125A** quad buffer/level-shifter SOIC-14, and 6-pin bottom `2.54 mm` header.

## Pin Count & Order
- **Pin Count:** `6`
- **Pin Order:** `cs, sck, mosi, miso, vcc, gnd`
- **Standard Module Order:** `CS, SCK, MOSI, MISO, VCC, GND` (most Catalex/HW-125 breakouts place `CS, SCK, MOSI, MISO, VCC, GND` or `GND, VCC, MISO, MOSI, SCK, CS`). Picked standard 6-pin left-to-right `CS, SCK, MOSI, MISO, VCC, GND` with full pin labels.

## Markings & Polarity
- `VCC`: `4.5V–5.5V` (fed to onboard 3.3V LDO). `74LVC125A` makes SPI logic 5V-safe; SPI FAT32 storage is simplified/behavioral.
