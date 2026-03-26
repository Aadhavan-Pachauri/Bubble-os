#include "ui/app.hpp"
#include "drivers/framebuffer.hpp"

namespace BubbleOS::UI::Apps {

    class AppAbout : public UIApp {
    public:
        const char* Title() const override { return "About BubbleOS"; }
        int DefaultWidth() override { return 300; }
        int DefaultHeight() override { return 200; }

        void Draw(int x, int y, int w, int h) override {
            Drivers::Framebuffer::FillRect(x, y, w, h, 0x0D1117);

            // Icon
            Drivers::Framebuffer::FillCircle(x + w / 2, y + 50, 20, 0x58A6FF);
            Drivers::Framebuffer::DrawTextScaled(x + w / 2 - 40, y + 80, "BubbleOS", 0xFFFFFF, 2);

            Drivers::Framebuffer::DrawTextScaled(x + 20, y + 120, "Version 0.2", 0x8B949E, 1);
            Drivers::Framebuffer::DrawTextScaled(x + 20, y + 140, "Platform: ARM64 UEFI", 0x8B949E, 1);
            Drivers::Framebuffer::DrawTextScaled(x + 20, y + 160, "A bare-metal hobby OS", 0x8B949E, 1);
        }

        void HandleInput(const InputEvent& event) override {
            (void)event;
        }
    };

}
