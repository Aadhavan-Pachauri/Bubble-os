#pragma once

#include "bubble_types.hpp"

namespace BubbleOS {
    namespace Drivers {
        enum class Color : uint8_t {
            Black = 0, Blue = 1, Green = 2, Cyan = 3, Red = 4, Magenta = 5, Brown = 6, LightGray = 7,
            DarkGray = 8, LightBlue = 9, LightGreen = 10, LightCyan = 11, LightRed = 12, LightMagenta = 13, Yellow = 14, White = 15
        };

        class VGA {
        public:
            static void Init();
            static void Clear();
            static void Print(const char* str);
            static void PrintLine(const char* str);
            static void SetColor(Color fg, Color bg);
            static void SetCursor(uint16_t x, uint16_t y);
        };
    }
}
