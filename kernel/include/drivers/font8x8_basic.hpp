#pragma once

#include "bubble_types.hpp"

namespace BubbleOS::Drivers::Font8x8 {
  // Public domain font8x8 basic (ASCII 0..127). Each glyph is 8 rows, each bit is a pixel.
  extern const uint8_t Basic[128][8];
}  // namespace BubbleOS::Drivers::Font8x8

