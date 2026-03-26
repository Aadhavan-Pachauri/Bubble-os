#pragma once

#include "ui/input_event.hpp"

namespace BubbleOS::UI {

    class Window;

    class UIApp {
    public:
        virtual ~UIApp() = default;

        // Called initially to get requested dimensions
        virtual int DefaultWidth() { return 400; }
        virtual int DefaultHeight() { return 300; }
        
        // Window title
        virtual const char* Title() const = 0;

        // Called every frame to draw inside the window's content area (x, y are top-left screen coords, w, h are dimensions)
        virtual void Draw(int x, int y, int w, int h) = 0;

        // Receives input events when the window is focused
        virtual void HandleInput(const InputEvent& event) = 0;
        
        // Link back to the containing window
        Window* window = nullptr;
    };

}
