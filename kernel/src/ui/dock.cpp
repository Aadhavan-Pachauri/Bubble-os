#include "ui/desktop.hpp"
#include "drivers/framebuffer.hpp"

namespace BubbleOS::UI {

    struct AppIcon { const char* name; uint32_t color; const char* sym; };
    static const AppIcon s_dockApps[] = {
        {"Terminal",  0x333333, "T"},
        {"Files",     0x0A84FF, "F"},
        {"Notes",     0xFFD60A, "N"},
        {"Calculator",0xFF9F0A, "C"},
        {"App Store", 0x1C91FF, "A"},
        {"Settings",  0x8E8E93, "S"}
    };
    static const int DOCK_APPS = 6;

    static uint32_t GetDockGeom(uint32_t w, uint32_t h, uint32_t& dx, uint32_t& dy, uint32_t& iconSz, uint32_t& gap) {
        iconSz = 32; // Smaller icons
        gap = 12;
        uint32_t dockW = DOCK_APPS * (iconSz + gap) + gap + 16;
        dx = (w - dockW) / 2;
        dy = h - iconSz - 28;
        return dockW;
    }

    void Dock::Draw(uint32_t w, uint32_t h, int hoverIndex) {
        uint32_t dx, dy, iconSz, gap;
        uint32_t dockW = GetDockGeom(w, h, dx, dy, iconSz, gap);
        uint32_t dockH = iconSz + 16;

        // Background: Glassmorphism (60% alpha dark grey)
        Drivers::Framebuffer::FillRectAlpha(dx, dy, dockW, dockH, 0x1A1E24, 153);
        // Subtle 1px translucent border
        Drivers::Framebuffer::DrawRect(dx, dy, dockW, dockH, 0xFFFFFF, 1);

        for (int i = 0; i < DOCK_APPS; i++) {
            uint32_t ix = dx + 8 + gap + i * (iconSz + gap);
            uint32_t iy = dy + 8;

            uint32_t size = iconSz;
            if (i == hoverIndex) {
                size += 4;
                iy -= 2;
                ix -= 2;
            }

            Drivers::Framebuffer::DrawIcon(ix, iy, size, s_dockApps[i].color, s_dockApps[i].sym);
            
            // Label tooltip
            if (i == hoverIndex) {
                Drivers::Framebuffer::DrawTextScaled(ix, iy - 16, s_dockApps[i].name, 0xFFFFFF, 1);
            }
        }
    }

    int Dock::HitTest(uint32_t w, uint32_t h, int cx, int cy) {
        uint32_t dx, dy, iconSz, gap;
        GetDockGeom(w, h, dx, dy, iconSz, gap);

        for (int i = 0; i < DOCK_APPS; i++) {
            int ix = (int)(dx + 8 + gap + i * (iconSz + gap));
            int iy = (int)(dy + 8);
            if (cx >= ix && cx < ix + (int)iconSz && cy >= iy && cy < iy + (int)iconSz) {
                return i;
            }
        }
        return -1;
    }

}
