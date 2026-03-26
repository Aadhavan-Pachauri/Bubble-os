#pragma once
#include "bubble_types.hpp"

namespace BubbleOS {
    namespace UI {

        enum class KeyEvent {
            None,
            Up,
            Down,
            Left,
            Right,
            Enter,
            Escape,
            Tab,
            Backspace,
            Char
        };

        struct InputEvent {
            KeyEvent type;
            char character; // Only valid if type == Char
        };

        class InputManager {
        public:
            // Original polling for single events
            static InputEvent Poll();

            // New state-based tracking for shortcuts
            static bool IsKeyPressed(unsigned char scancode);
            static bool IsCharPressed(char c);
            
            static void Update(); // Internal polling for global state
            
        private:
            static bool s_keyStates[256];
            static bool s_charStates[256];
            static int s_escState; // 0=none, 1=ESC seen, 2='[' seen
        };

    }
}
