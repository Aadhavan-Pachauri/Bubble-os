#pragma once

#include "bootinfo.hpp"

namespace BubbleOS::UI {

    class Desktop {
    public:
        // Main entry point for the graphical OS. Never returns.
        static void Run(const BootInfo* bi);

    private:
        static void DrawWallpaper(uint32_t w, uint32_t h);
        static void Update(const BootInfo* bi, uint32_t frame);
    };

    class Taskbar {
    public:
        static void Draw(uint32_t w, uint32_t frame);
    };

    class Dock {
    public:
        static void Draw(uint32_t w, uint32_t h, int hoverIndex);
        
        // Returns the index of the app clicked, or -1 if none
        static int HitTest(uint32_t w, uint32_t h, int cx, int cy);
    };

}
