#pragma once

#include "bubble_types.hpp"

namespace BubbleOS::UI {

    class Cursor {
    public:
        static void Init();
        static void Update(); // Parse input and move
        static void Draw();

        static int X();
        static int Y();
        static void SetVisible(bool visible);

        // State indicating a click just happened this frame
        static bool IsClicked();
        static bool IsHardwareFound();
        static int DebugStatus();

    private:
        static int s_x, s_y;
        static int s_vx, s_vy; // Velocity (fixed-point 1/256)
        static int s_fx, s_fy; // Position (fixed-point 1/256)
        static bool s_visible;
        static bool s_clicked;
    };

}
