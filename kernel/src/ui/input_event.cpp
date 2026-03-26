#include "ui/input_event.hpp"
#include "ui/uefi_input.hpp"
#include "kernel.hpp"
#include "drivers/uart_pl011.hpp"

namespace BubbleOS {
    namespace UI {

        bool InputManager::s_keyStates[256] = {false};
        bool InputManager::s_charStates[256] = {false};
        int InputManager::s_escState = 0;

        bool InputManager::IsKeyPressed(unsigned char sc) { return s_keyStates[sc]; }
        bool InputManager::IsCharPressed(char c) { return s_charStates[(unsigned char)c]; }

        static int s_keyCooldown[256] = {0};
        static int s_charCooldown[256] = {0};

        void InputManager::Update() {
            // Decrement persistence
            for (int i = 0; i < 256; i++) {
                if (s_keyCooldown[i] > 0) {
                    if (--s_keyCooldown[i] == 0) s_keyStates[i] = false;
                }
                if (s_charCooldown[i] > 0) {
                    if (--s_charCooldown[i] == 0) s_charStates[i] = false;
                }
            }

            // Poll multiple times to catch simultaneous presses
            for (int i = 0; i < 8; i++) {
                InputEvent ev = Poll();
                if (ev.type == KeyEvent::None) break;

                if (ev.type == KeyEvent::Up)    { s_keyStates[0x01] = true; s_keyCooldown[0x01] = 2; }
                else if (ev.type == KeyEvent::Down)  { s_keyStates[0x02] = true; s_keyCooldown[0x02] = 2; }
                else if (ev.type == KeyEvent::Left)  { s_keyStates[0x03] = true; s_keyCooldown[0x03] = 2; }
                else if (ev.type == KeyEvent::Right) { s_keyStates[0x04] = true; s_keyCooldown[0x04] = 2; }
                else if (ev.type == KeyEvent::Enter) { s_keyStates[0x0A] = true; s_keyCooldown[0x0A] = 10; }
                else if (ev.type == KeyEvent::Char) {
                    unsigned char c = (unsigned char)ev.character;
                    s_charStates[c] = true;
                    s_charCooldown[c] = 12; // Shortcuts need longer persistence
                }
            }
        }

        InputEvent InputManager::Poll() {
            InputEvent ev = { KeyEvent::None, 0 };
            
            // Ensure UEFI pass-through is active
            if (!gBootInfo || !gBootInfo->efi_system_table) return ev;
            auto* st = (EFI_SYSTEM_TABLE*)gBootInfo->efi_system_table;
            
            EFI_INPUT_KEY key;
            uint64_t status = st->ConIn->ReadKeyStroke(st->ConIn, &key);
            
            // Fallback to UART if no UEFI key is ready (allows both QEMU window and Terminal to type!)
            if (status != 0) {
                char k;
                if (Drivers::UartPl011::TryGetChar(&k)) {
                    if (k == '\r' || k == '\n') ev.type = KeyEvent::Enter;
                    else if (k == 127 || k == '\b') ev.type = KeyEvent::Backspace;
                    else if (k == '\t') ev.type = KeyEvent::Tab;
                    else if (k == 27) ev.type = KeyEvent::Escape; // Simplified UART ESC handling
                    else if (k >= 32 && k <= 126) {
                        ev.type = KeyEvent::Char;
                        ev.character = k;
                    }
                }
                return ev;
            }

            // We got a UEFI key stroke!
        Drivers::UartPl011::Print("[KB] UEFI Key detected\r\n");

        uint16_t sc = key.ScanCode;
        uint16_t uc = key.UnicodeChar;

            if (sc != 0) {
                // UEFI Scan Codes
                switch (sc) {
                    case 0x01: ev.type = KeyEvent::Up; break;
                    case 0x02: ev.type = KeyEvent::Down; break;
                    case 0x03: ev.type = KeyEvent::Right; break;
                    case 0x04: ev.type = KeyEvent::Left; break;
                    case 0x17: ev.type = KeyEvent::Escape; break;
                }
            } else if (uc != 0) {
                if (uc == '\r' || uc == '\n') {
                    ev.type = KeyEvent::Enter;
                } else if (uc == 0x08 || uc == 127) {
                    ev.type = KeyEvent::Backspace;
                } else if (uc == '\t') {
                    ev.type = KeyEvent::Tab;
                } else if (uc >= 32 && uc <= 126) {
                    ev.type = KeyEvent::Char;
                    ev.character = (char)uc;
                }
            }

            return ev;
        }

    }
}
