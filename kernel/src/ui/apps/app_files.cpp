#include "ui/app.hpp"
#include "drivers/framebuffer.hpp"

namespace BubbleOS::UI::Apps {

    class AppFiles : public UIApp {
    public:
        const char* Title() const override { return "File Browser"; }
        int DefaultWidth() override { return 400; }
        int DefaultHeight() override { return 300; }

        AppFiles() : selection(0) {}

        void Draw(int x, int y, int w, int h) override {
            Drivers::Framebuffer::FillRect(x, y, w, h, 0x0D1117);

            // Left sidebar
            Drivers::Framebuffer::FillRect(x, y, 100, h, 0x161B22);
            Drivers::Framebuffer::DrawTextScaled(x + 10, y + 10, "Places", 0x8B949E, 1);
            Drivers::Framebuffer::DrawTextScaled(x + 10, y + 30, "> Home", 0x58A6FF, 1);
            Drivers::Framebuffer::DrawTextScaled(x + 10, y + 50, "  Desktop", 0xFFFFFF, 1);
            Drivers::Framebuffer::DrawTextScaled(x + 10, y + 70, "  System", 0xFFFFFF, 1);

            // Main view
            int cx = x + 120;
            int cy = y + 20;

            const char* files[] = {"Documents", "Downloads", "Music", "Pictures", "Videos", "kernel.elf", "config.ini"};
            int numFiles = 7;

            for (int i = 0; i < numFiles; i++) {
                uint32_t bg = (i == selection) ? 0x21262D : 0x0D1117;
                uint32_t fg = (i == selection) ? 0x58A6FF : 0xFFFFFF;

                Drivers::Framebuffer::FillRoundedRect(cx - 5, cy - 2, w - 130, 20, 4, bg);
                
                // Icon (folder vs file)
                if (i < 5) {
                    Drivers::Framebuffer::FillRect(cx, cy, 12, 10, 0xD29922); // Folder icon
                } else {
                    Drivers::Framebuffer::DrawRect(cx, cy, 10, 12, 0x8B949E, 1); // File icon
                }

                Drivers::Framebuffer::DrawTextScaled(cx + 20, cy + 2, files[i], fg, 1);
                cy += 25;
            }
        }

        void HandleInput(const InputEvent& event) override {
            if (event.type == KeyEvent::Up) {
                if (selection > 0) selection--;
            } else if (event.type == KeyEvent::Down) {
                if (selection < 6) selection++;
            }
        }

    private:
        int selection;
    };

}
