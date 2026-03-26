#include "drivers/vga.hpp"

namespace BubbleOS {
    namespace Drivers {
        static uint16_t* const VGA_BUFFER = (uint16_t*)0xB8000;
        static const size_t VGA_WIDTH = 80;
        static const size_t VGA_HEIGHT = 25;
        static uint8_t current_color = (uint8_t)Color::LightGray | (uint8_t)Color::Black << 4;
        static size_t cursor_x = 0;
        static size_t cursor_y = 0;

        void VGA::Init() {
            Clear();
        }

        void VGA::Clear() {
            for (size_t y = 0; y < VGA_HEIGHT; y++) {
                for (size_t x = 0; x < VGA_WIDTH; x++) {
                    const size_t index = y * VGA_WIDTH + x;
                    VGA_BUFFER[index] = (uint16_t)current_color << 8 | ' ';
                }
            }
            cursor_x = 0;
            cursor_y = 0;
        }

        void VGA::Print(const char* str) {
            for (size_t i = 0; str[i] != '\0'; i++) {
                if (str[i] == '\n') {
                    cursor_x = 0;
                    cursor_y++;
                } else {
                    const size_t index = cursor_y * VGA_WIDTH + cursor_x;
                    VGA_BUFFER[index] = (uint16_t)current_color << 8 | str[i];
                    cursor_x++;
                }

                if (cursor_x >= VGA_WIDTH) {
                    cursor_x = 0;
                    cursor_y++;
                }

                if (cursor_y >= VGA_HEIGHT) {
                    // Simple scroll
                    for (size_t y = 1; y < VGA_HEIGHT; y++) {
                        for (size_t x = 0; x < VGA_WIDTH; x++) {
                            VGA_BUFFER[(y - 1) * VGA_WIDTH + x] = VGA_BUFFER[y * VGA_WIDTH + x];
                        }
                    }
                    for (size_t x = 0; x < VGA_WIDTH; x++) {
                        VGA_BUFFER[(VGA_HEIGHT - 1) * VGA_WIDTH + x] = (uint16_t)current_color << 8 | ' ';
                    }
                    cursor_y = VGA_HEIGHT - 1;
                }
            }
        }

        void VGA::PrintLine(const char* str) {
            Print(str);
            Print("\n");
        }

        void VGA::SetColor(Color fg, Color bg) {
            current_color = (uint8_t)fg | (uint8_t)bg << 4;
        }

        void VGA::SetCursor(uint16_t x, uint16_t y) {
            cursor_x = x;
            cursor_y = y;
        }
    }
}
