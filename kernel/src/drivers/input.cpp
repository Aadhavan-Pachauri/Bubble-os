#include "drivers/input.hpp"
#include "drivers/framebuffer.hpp"
#include "drivers/uart_pl011.hpp"

namespace BubbleOS {
namespace Drivers {

MouseState Input::s_mouse = {0, 0, false, false, false, false};
KeyboardState Input::s_keyboard = {0, 0, false, false};
int Input::s_mouseX = 0;
int Input::s_mouseY = 0;
bool Input::s_leftBtn = false;
bool Input::s_rightBtn = false;

// Simple ring buffer for keyboard input
static constexpr size_t KEYBOARD_BUFFER_SIZE = 16;
static char s_keyBuffer[KEYBOARD_BUFFER_SIZE];
static size_t s_keyBufferHead = 0;
static size_t s_keyBufferTail = 0;

// PS2-style scancode to ASCII mapping (simplified)
static const char scancodeToAscii[128] = {
    0, 0, '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', 0, 0,
    'q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', 0, 0, 'a', 's',
    'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', '\'', '`', 0, '\\', 'z', 'x', 'c', 'v',
    'b', 'n', 'm', ',', '.', '/', 0, '*', 0, ' ', 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, '7', '8', '9', '-', '4', '5', '6', '+', '1',
    '2', '3', '0', '.', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
};

void Input::Init() {
    s_mouse.x = s_mouseX = (int)Framebuffer::Width() / 2;
    s_mouse.y = s_mouseY = (int)Framebuffer::Height() / 2;
    s_mouse.leftButton = s_leftBtn = false;
    s_mouse.rightButton = s_rightBtn = false;
    s_mouse.middleButton = false;
    s_mouse.changed = false;
    
    s_keyboard.scancode = 0;
    s_keyboard.ascii = 0;
    s_keyboard.pressed = false;
    s_keyboard.changed = false;
}

void Input::Poll() {
    // For QEMU virt machine, we'll use a simple approach:
    // Check UART for input commands that can simulate mouse/keyboard
    // In a real implementation, this would read from USB HID or PS2 controller
    
    // For now, we'll read from UART if available for testing
    // This allows control via terminal in headless mode
    
    s_mouse.changed = false;
    s_keyboard.changed = false;
}

const MouseState& Input::GetMouse() {
    return s_mouse;
}

bool Input::GetKeyboardEvent(KeyboardState& out) {
    if (s_keyboard.changed) {
        out = s_keyboard;
        s_keyboard.changed = false;
        return true;
    }
    return false;
}

void Input::SetMousePosition(int x, int y) {
    int maxX = (int)Framebuffer::Width();
    int maxY = (int)Framebuffer::Height();
    
    if (x < 0) x = 0;
    if (y < 0) y = 0;
    if (x >= maxX) x = maxX - 1;
    if (y >= maxY) y = maxY - 1;
    
    if (s_mouseX != x || s_mouseY != y) {
        s_mouseX = x;
        s_mouseY = y;
        s_mouse.x = x;
        s_mouse.y = y;
        s_mouse.changed = true;
    }
}

bool Input::IsMouseButtonPressed(int button) {
    if (button == 0) return s_mouse.leftButton;
    if (button == 1) return s_mouse.rightButton;
    if (button == 2) return s_mouse.middleButton;
    return false;
}

bool Input::KeyAvailable() {
    return s_keyBufferHead != s_keyBufferTail;
}

char Input::GetKey() {
    if (s_keyBufferHead == s_keyBufferTail) {
        return 0;
    }
    char key = s_keyBuffer[s_keyBufferTail];
    s_keyBufferTail = (s_keyBufferTail + 1) % KEYBOARD_BUFFER_SIZE;
    return key;
}

} // namespace Drivers
} // namespace BubbleOS
