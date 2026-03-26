#include "ui/desktop.hpp"
#include "ui/window_manager.hpp"
#include "ui/input_event.hpp"
#include "ui/cursor.hpp"
#include "ui/compositor.hpp"
#include "ui/app.hpp"
#include "drivers/framebuffer.hpp"
#include "drivers/uart_pl011.hpp"
#include "kernel.hpp"

namespace BubbleOS::UI {

    extern UIApp* CreateAppTerminal();
    extern UIApp* CreateAppFiles();
    extern UIApp* CreateAppNotes();
    extern UIApp* CreateAppCalculator();
    extern UIApp* CreateAppSysInfo();
    extern UIApp* CreateAppAbout();

    void Desktop::DrawWallpaper(uint32_t w, uint32_t h) {
        // Sunrise Gradient Tokens from Node index.css
        uint32_t stops[] = { 0x020F75, 0x0C1DB8, 0x7046AA, 0xC8699E, 0xFF7882, 0xFDA34B, 0xFCC5E4 };
        uint32_t count = 7;
        uint32_t step = h / (count - 1);
        
        for (uint32_t i = 0; i < count - 1; i++) {
            Drivers::Framebuffer::DrawGradientY(0, i * step, w, step, stops[i], stops[i+1]);
        }
    }

    void Desktop::Update(const BootInfo* bi, uint32_t frame) {
        if (!bi) return;
        uint32_t w = bi->fb_width, h = bi->fb_height;

        // 1. Draw Background
        DrawWallpaper(w, h);

        // 2. Draw Desktop Icons (High-Fidelity Grid)
        struct DIcon { const char* name; uint32_t color; const char* sym; };
        DIcon icons[] = {
            {"Settings",   0x8E8E93, "S"}, {"Calculator", 0xFF9F0A, "C"}, {"Calendar",   0xFF3B30, "d"},
            {"Photos",     0x30D158, "P"}, {"Clock",      0x000000, "L"}, {"App Store",  0x1C91FF, "A"},
            {"Camera",     0x333333, "K"}, {"Notes",      0xFFD60A, "N"}, {"Installer",  0x5856D6, "I"},
            {"Browser",    0x0A84FF, "B"}, {"Files",      0x0A84FF, "F"}
        };
        
        uint32_t startX = 40, startY = 60;
        uint32_t iconSize = 48, gap = 40;
        for (int i = 0; i < 11; i++) {
            uint32_t ix = startX + (i % 3) * (iconSize + gap);
            uint32_t iy = startY + (i / 3) * (iconSize + gap + 20);
            Drivers::Framebuffer::DrawIcon(ix, iy, iconSize, icons[i].color, icons[i].sym);
            Drivers::Framebuffer::DrawTextScaled(ix, iy + iconSize + 8, icons[i].name, 0xFFFFFF, 1);
        }

        // 3. Draw UI Shell
        Taskbar::Draw(w, frame);
        int hoverApp = Dock::HitTest(w, h, Cursor::X(), Cursor::Y());
        Dock::Draw(w, h, hoverApp);
        
        // 4. Update and Draw Windows
        WindowManager::DrawAll();

        // 5. Hardware Status Indicator
        uint32_t statusColor = 0xFF00FF;
        if (!Cursor::IsHardwareFound()) statusColor = 0xFF0000;
        else {
            int ds = Cursor::DebugStatus();
            if (ds == 1) statusColor = 0x00FF00;
            else if (ds == 4) statusColor = 0xFFFF00;
            else if (ds == 5) statusColor = 0xFF8800;
        }
        Drivers::Framebuffer::FillRect(2, 2, 16, 16, 0x000000);
        Drivers::Framebuffer::FillRect(4, 4, 12, 12, statusColor);

        // 6. Final Compositing
        Cursor::Draw();
        Drivers::Framebuffer::Flush();
    }

    void Desktop::Run(const BootInfo* bi) {
        Drivers::Framebuffer::Init(bi);
        if (!Drivers::Framebuffer::Available()) return;

        Drivers::Framebuffer::EnableBackBuffer();
        WindowManager::Init();
        Cursor::Init();

        uint32_t frame = 0;
        while (true) {
            Cursor::Update();
            InputManager::Update();

            // Shortcut: T + R = Terminal
            if (InputManager::IsCharPressed('t') && InputManager::IsCharPressed('r')) {
                static bool s_shortcutTriggered = false;
                if (!s_shortcutTriggered) {
                    UIApp* term = CreateAppTerminal();
                    if (term) WindowManager::OpenApp(term);
                    s_shortcutTriggered = true;
                }
            }

            // Click processing
            if (Cursor::IsClicked()) {
                int w = Drivers::Framebuffer::Width();
                int h = Drivers::Framebuffer::Height();
                int hit = Dock::HitTest(w, h, Cursor::X(), Cursor::Y());
                if (hit != -1) {
                    UIApp* newApp = nullptr;
                    if (hit == 0) newApp = CreateAppTerminal();
                    else if (hit == 1) newApp = CreateAppFiles();
                    if (newApp) WindowManager::OpenApp(newApp);
                } else {
                    WindowManager::ProcessClick(Cursor::X(), Cursor::Y());
                }
            }

            Update(bi, frame);
            frame++;

            // ~30fps pacing
            for (volatile int d = 0; d < 500000; d++);
        }
    }
}
