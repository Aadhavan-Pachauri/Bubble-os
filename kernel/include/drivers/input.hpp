#pragma once

#include "bubble_types.hpp"

namespace BubbleOS {
namespace Drivers {

struct MouseState {
    int x, y;
    bool leftButton;
    bool rightButton;
    bool middleButton;
    bool changed;
};

struct KeyboardState {
    uint8_t scancode;
    char ascii;
    bool pressed;
    bool changed;
};

class Input {
public:
    static void Init();
    static void Poll();
    
    static const MouseState& GetMouse();
    static bool GetKeyboardEvent(KeyboardState& out);
    
    static void SetMousePosition(int x, int y);
    static bool IsMouseButtonPressed(int button);
    
    static bool KeyAvailable();
    static char GetKey();
    
private:
    static MouseState s_mouse;
    static KeyboardState s_keyboard;
    static int s_mouseX, s_mouseY;
    static bool s_leftBtn, s_rightBtn;
};

} // namespace Drivers
} // namespace BubbleOS
