#include "ui/app.hpp"
#include "drivers/framebuffer.hpp"

namespace BubbleOS::UI::Apps {

    class AppNotes : public UIApp {
    public:
        const char* Title() const override { return "Notes (Press Tab to Clear)"; }
        int DefaultWidth() override { return 300; }
        int DefaultHeight() override { return 250; }

        AppNotes() {
            buffer[0] = 0;
            len = 0;
        }

        void Draw(int x, int y, int w, int h) override {
            Drivers::Framebuffer::FillRect(x, y, w, h, 0xF0F6FC); // Light theme

            int cx = x + 10;
            int cy = y + 10;
            Drivers::Framebuffer::DrawTextScaled(cx, cy, buffer, 0x0D1117, 2); // Dark text
            
            // Calc cursor pos
            for (int i = 0; buffer[i]; i++) {
                if (buffer[i] == '\n') {
                    cx = x + 10; cy += 16;
                } else {
                    cx += 16;
                }
            }

            s_frame++;
            if ((s_frame / 30) % 2 == 0) {
                Drivers::Framebuffer::FillRect(cx, cy, 10, 16, 0x0D1117);
            }
        }

        void HandleInput(const InputEvent& event) override {
            if (event.type == KeyEvent::Char) {
                if (len < MAX_CHARS - 1) {
                    buffer[len++] = event.character;
                    buffer[len] = 0;
                }
            } else if (event.type == KeyEvent::Backspace) {
                if (len > 0) {
                    buffer[--len] = 0;
                }
            } else if (event.type == KeyEvent::Enter) {
                if (len < MAX_CHARS - 1) {
                    buffer[len++] = '\n';
                    buffer[len] = 0;
                }
            } else if (event.type == KeyEvent::Tab) { // Clear shortcut
                len = 0; buffer[0] = 0;
            }
        }

    private:
        static const int MAX_CHARS = 512;
        char buffer[MAX_CHARS];
        int len;
        uint32_t s_frame = 0;
    };

}
