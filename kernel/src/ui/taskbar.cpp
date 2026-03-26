#include "ui/desktop.hpp"
#include "drivers/framebuffer.hpp"

namespace BubbleOS::UI {

    void Taskbar::Draw(uint32_t w, uint32_t frame) {
        // Background: Glassmorphism (60% alpha)
        Drivers::Framebuffer::FillRectAlpha(0, 0, w, 24, 0x1A1E24, 153);
        Drivers::Framebuffer::DrawRect(0, 0, w, 24, 0xFFFFFF, 1); 
        
        // Bubble Menu Icon (Pink/Purple gradient-like rounding)
        Drivers::Framebuffer::FillRoundedRect(4, 4, 16, 16, 4, 0xFCC5E4); 
        Drivers::Framebuffer::DrawTextScaled(26, 8, "BubbleOS v9", 0xFFFFFF, 1);
        
        // Menus
        Drivers::Framebuffer::DrawTextScaled(100, 8, "File", 0x8B949E, 1);
        Drivers::Framebuffer::DrawTextScaled(145, 8, "Edit", 0x8B949E, 1);
        Drivers::Framebuffer::DrawTextScaled(190, 8, "View", 0x8B949E, 1);
        Drivers::Framebuffer::DrawTextScaled(235, 8, "Help", 0x8B949E, 1);
        
        // Persistent helper text in the center/right
        Drivers::Framebuffer::DrawTextScaled(320, 8, "[!] USE TERMINAL WINDOW FOR KEYBOARD/MOUSE", 0x3FB950, 1);
        
        // Status Icons (moved further left to accommodate clock)
        Drivers::Framebuffer::FillCircle(w - 90, 12, 3, 0x3FB950);
        Drivers::Framebuffer::FillCircle(w - 75, 12, 3, 0x58A6FF);
        
        // Clock
        uint32_t cur_sec = (frame / 30) % 60;
        uint32_t cur_min = (frame / 1800) % 60;
        char clk[9] = "12:00:00";
        clk[3] = '0' + (cur_min/10); clk[4] = '0' + (cur_min%10);
        clk[6] = '0' + (cur_sec/10); clk[7] = '0' + (cur_sec%10);
        
        Drivers::Framebuffer::DrawTextScaled(w - 65, 8, clk, 0xFFFFFF, 1);
    }

}
