#pragma once

#include "ui/app.hpp"
#include "bubble_types.hpp"

namespace BubbleOS::UI {

    class Window {
    public:
        int x, y;
        int width, height;
        UIApp* app;
        bool active;

        Window() : x(0), y(0), width(0), height(0), app(nullptr), active(false) {}

        void Draw(bool focused);
        bool Contains(int px, int py) const;
        bool CloseButtonContains(int px, int py) const;
    };

    class WindowManager {
    public:
        static void Init();
        
        // Open an app in a new window. Returns true if successful.
        static bool OpenApp(UIApp* app);
        
        // Process a mouse click at screen coordinates (px, py). Returns true if it hit a window.
        static bool ProcessClick(int px, int py);
        
        // Pass keyboard input to the currently focused window
        static void ProcessInput(const InputEvent& event);
        
        // Draw all active windows back-to-front
        static void DrawAll();

    private:
        static const int MAX_WINDOWS = 8;
        static Window s_windows[MAX_WINDOWS];
        static int s_focusedIndex; // -1 if no window focused

        // Helper to close a specific window slot
        static void CloseWindow(int index);
    };

}
