#include "ui/window_manager.hpp"
#include "drivers/framebuffer.hpp"

namespace BubbleOS::UI {

    Window WindowManager::s_windows[MAX_WINDOWS];
    int WindowManager::s_focusedIndex = -1;

    // Palette
    static constexpr uint32_t BG_PANEL = 0x21262D;
    static constexpr uint32_t BORDER   = 0x30363D;
    static constexpr uint32_t TITLE_BG_FOCUSED = 0x161B22;
    static constexpr uint32_t TITLE_BG_IDLE    = 0x0D1117;
    static constexpr uint32_t WHITE    = 0xF0F6FC;
    static constexpr uint32_t DIM      = 0x8B949E;
    static constexpr uint32_t RED      = 0xF85149;
    static constexpr uint32_t ORANGE   = 0xD29922;
    static constexpr uint32_t GREEN    = 0x3FB950;

    void Window::Draw(bool focused) {
        if (!active || !app) return;

        // Shadow drops
        Drivers::Framebuffer::FillRoundedRect(x + 4, y + 4, width, height, 12, 0x000000);
        
        // Window Background
        Drivers::Framebuffer::FillRoundedRect(x, y, width, height, 12, BG_PANEL);
        Drivers::Framebuffer::DrawRoundedRect(x, y, width, height, 12, BORDER);

        // Title Bar
        uint32_t tbg = focused ? TITLE_BG_FOCUSED : TITLE_BG_IDLE;
        Drivers::Framebuffer::FillRoundedRect(x + 1, y + 1, width - 2, 22, 11, tbg);
        // Clean up bottom corners of title bar so it merges with the flat client area
        Drivers::Framebuffer::FillRect(x + 1, y + 12, width - 2, 11, tbg);
        Drivers::Framebuffer::FillRect(x + 1, y + 23, width - 2, 1, BORDER);

        // Traffic Light Buttons
        Drivers::Framebuffer::FillCircle(x + 16, y + 11, 5, RED);
        if (focused) {
            Drivers::Framebuffer::FillCircle(x + 32, y + 11, 5, ORANGE);
            Drivers::Framebuffer::FillCircle(x + 48, y + 11, 5, GREEN);
        } else {
            Drivers::Framebuffer::FillCircle(x + 32, y + 11, 5, DIM);
            Drivers::Framebuffer::FillCircle(x + 48, y + 11, 5, DIM);
        }

        // Title text
        uint32_t text_color = focused ? WHITE : DIM;
        // Center text in the title bar
        Drivers::Framebuffer::DrawTextScaled(x + 65, y + 7, app->Title(), text_color, 1);

        // Client Area
        app->Draw(x + 2, y + 25, width - 4, height - 27);
    }

    bool Window::Contains(int px, int py) const {
        return active && (px >= x && px < x + width) && (py >= y && py < y + height);
    }

    bool Window::CloseButtonContains(int px, int py) const {
        if (!active) return false;
        // Button is centered at (x+16, y+11) with radius 5.
        int dx = px - (x + 16);
        int dy = py - (y + 11);
        return (dx * dx + dy * dy) <= 36; // 6^2 for a little slop
    }

    void WindowManager::Init() {
        for (int i = 0; i < MAX_WINDOWS; i++) {
            s_windows[i].active = false;
        }
        s_focusedIndex = -1;
    }

    bool WindowManager::OpenApp(UIApp* app) {
        if (!app) return false;
        
        // Find empty slot
        int slot = -1;
        for (int i = 0; i < MAX_WINDOWS; i++) {
            if (!s_windows[i].active) {
                slot = i;
                break;
            }
        }
        if (slot == -1) return false; // Too many windows
        
        uint32_t sw = Drivers::Framebuffer::Width();
        uint32_t sh = Drivers::Framebuffer::Height();

        Window& w = s_windows[slot];
        w.active = true;
        w.app = app;
        app->window = &w;
        w.width = app->DefaultWidth();
        w.height = app->DefaultHeight();
        
        // Center it (stagger slightly based on slot)
        w.x = (sw - w.width) / 2 + (slot * 20);
        w.y = (sh - w.height) / 2 + (slot * 20);
        
        // Bring to front by making it the focused window (swap to highest active index)
        s_focusedIndex = slot;
        return true;
    }

    void WindowManager::CloseWindow(int index) {
        if (!s_windows[index].active) return;
        s_windows[index].active = false;
        if (s_focusedIndex == index) {
            // Find a new window to focus
            s_focusedIndex = -1;
            for (int i = MAX_WINDOWS - 1; i >= 0; i--) {
                if (s_windows[i].active) {
                    s_focusedIndex = i;
                    break;
                }
            }
        }
    }

    bool WindowManager::ProcessClick(int px, int py) {
        // Evaluate front-to-back (reverse array order, assuming array order = z-order for now)
        // Focus implies bringing to front. To truly bring to front, we should reorder the array.
        // For simplicity: if a window is clicked, we swap it to s_focusedIndex slot, pushing others down.
        
        // If the currently focused window was clicked, handle it first
        if (s_focusedIndex != -1 && s_windows[s_focusedIndex].Contains(px, py)) {
            if (s_windows[s_focusedIndex].CloseButtonContains(px, py)) {
                CloseWindow(s_focusedIndex);
                return true;
            }
            return true; // Clicked inside focused window
        }
        
        // Check other windows
        for (int i = MAX_WINDOWS - 1; i >= 0; i--) {
            if (i == s_focusedIndex) continue;
            if (s_windows[i].active && s_windows[i].Contains(px, py)) {
                if (s_windows[i].CloseButtonContains(px, py)) {
                    CloseWindow(i);
                    return true;
                }
                
                // Focus it
                s_focusedIndex = i;
                // Ideally we'd swap z-orders, but this is a barebones WM.
                return true;
            }
        }
        
        return false;
    }

    void WindowManager::ProcessInput(const InputEvent& event) {
        // Global shortcut: Escape closes the focused window
        if (event.type == KeyEvent::Escape && s_focusedIndex != -1) {
            CloseWindow(s_focusedIndex);
            return;
        }

        if (s_focusedIndex != -1 && s_windows[s_focusedIndex].active && s_windows[s_focusedIndex].app) {
            s_windows[s_focusedIndex].app->HandleInput(event);
        }
    }

    void WindowManager::DrawAll() {
        // Draw unfocused first
        for (int i = 0; i < MAX_WINDOWS; i++) {
            if (s_windows[i].active && i != s_focusedIndex) {
                s_windows[i].Draw(false);
            }
        }
        // Draw focused on top
        if (s_focusedIndex != -1 && s_windows[s_focusedIndex].active) {
            s_windows[s_focusedIndex].Draw(true);
        }
    }

}
