#include "ui/app.hpp"
#include "drivers/framebuffer.hpp"
#include "ui_bundle/ui_bundle.hpp"

namespace BubbleOS::UI::Apps {

    class AppSysInfo : public UIApp {
    public:
        const char* Title() const override { return "System Info"; }
        int DefaultWidth() override { return 360; }
        int DefaultHeight() override { return 260; }

        void Draw(int x, int y, int w, int h) override {
            Drivers::Framebuffer::FillRect(x, y, w, h, 0x21262D);

            Drivers::Framebuffer::FillCircle(x + w / 2, y + 40, 25, 0x58A6FF);
            Drivers::Framebuffer::DrawTextScaled(x + w / 2 - 35, y + 80, "BubbleOS", 0xFFFFFF, 2);

            int ry = y + 120;
            auto row = [&](const char* lbl, const char* v) {
                Drivers::Framebuffer::DrawTextScaled(x + 20, ry, lbl, 0x8B949E, 2);
                Drivers::Framebuffer::DrawTextScaled(x + 180, ry, v, 0xFFFFFF, 2);
                ry += 25;
            };

            row("Kernel", "v0.2 AARCH64");
            row("Memory", "2048 MB");
            row("Storage", "8192 MB PCIe NVMe");

            char abuf[16];
            int an = BubbleOS_UIBundle::AssetCount();
            int n = 0;
            char tmp[16]; int t = 0;
            if (an == 0) { abuf[n++] = '0'; }
            else {
                while (an > 0) { tmp[t++] = '0' + (an % 10); an /= 10; }
                while (t > 0) abuf[n++] = tmp[--t];
            }
            abuf[n] = 0;
            row("UI Assets", abuf);

            row("Uptime", "OK");
        }

        void HandleInput(const InputEvent& event) override {
            (void)event;
            // Static display
        }
    };

}
