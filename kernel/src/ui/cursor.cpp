#include "ui/cursor.hpp"
#include "ui/uefi_input.hpp"
#include "drivers/framebuffer.hpp"
#include "drivers/uart_pl011.hpp"
#include "ui/input_event.hpp"
#include "kernel.hpp"

namespace BubbleOS::UI {

    int Cursor::s_vx = 0;
    int Cursor::s_vy = 0;
    int Cursor::s_fx = 0;
    int Cursor::s_fy = 0;
    int Cursor::s_x = 400;
    int Cursor::s_y = 300;
    bool Cursor::s_clicked = false;

    static EFI_ABSOLUTE_POINTER_PROTOCOL* s_absPointer = nullptr;
    static EFI_SIMPLE_POINTER_PROTOCOL* s_relPointer = nullptr;
    static bool s_pointerInited = false;
    
    static EFI_GUID EFI_ABSOLUTE_POINTER_PROTOCOL_GUID = { 
        0x8EFB6C46, 0x0C8A, 0x4743, { 0x95, 0x47, 0xCC, 0x81, 0x2F, 0x73, 0x07, 0xE2 } 
    };
    static EFI_GUID EFI_SIMPLE_POINTER_PROTOCOL_GUID = { 
        0x31878C87, 0x0B75, 0x11D5, { 0x9A, 0x4F, 0x00, 0x90, 0x27, 0x3F, 0xC1, 0x4D } 
    };

    void Cursor::Init() {
        s_x = Drivers::Framebuffer::Width() / 2;
        s_y = Drivers::Framebuffer::Height() / 2;
        s_fx = s_x << 8;
        s_fy = s_y << 8;
        s_vx = 0;
        s_vy = 0;
        s_clicked = false;
    }

    static int s_debugStatus = 0; 

    void Cursor::Update() {
        if (!gBootInfo || !gBootInfo->efi_system_table) return;
        auto* st = (EFI_SYSTEM_TABLE*)gBootInfo->efi_system_table;
        
        if (!s_pointerInited) {
            st->BootServices->LocateProtocol(&EFI_ABSOLUTE_POINTER_PROTOCOL_GUID, nullptr, (void**)&s_absPointer);
            st->BootServices->LocateProtocol(&EFI_SIMPLE_POINTER_PROTOCOL_GUID, nullptr, (void**)&s_relPointer);
            s_pointerInited = true;
        }
        
        uint32_t sw = Drivers::Framebuffer::Width();
        uint32_t sh = Drivers::Framebuffer::Height();

        // 1) Handle Hardware Mouse (Absolute)
        if (s_absPointer) {
            EFI_ABSOLUTE_POINTER_STATE state;
            uint64_t status = s_absPointer->GetState(s_absPointer, &state);
            if (status == 0) {
                s_debugStatus = 1; 
                if (s_absPointer->Mode && s_absPointer->Mode->AbsoluteMaxX > 0) {
                    s_x = (int)((state.CurrentX * sw) / s_absPointer->Mode->AbsoluteMaxX);
                    s_y = (int)((state.CurrentY * sh) / s_absPointer->Mode->AbsoluteMaxY);
                    s_fx = s_x << 8; s_fy = s_y << 8;
                    s_vx = 0; s_vy = 0; // stop glide if physical mouse moves
                }
                s_clicked = (state.ActiveButtons & 1) != 0;
            }
        } 
        // 2) Handle Hardware Mouse (Relative)
        else if (s_relPointer) {
            EFI_SIMPLE_POINTER_STATE state;
            if (s_relPointer->GetState(s_relPointer, &state) == 0) {
                s_debugStatus = 5;
                s_vx += (int)state.RelativeMovementX << 6; // relative mouse to velocity
                s_vy += (int)state.RelativeMovementY << 6;
                s_clicked = state.LeftButton;
            }
        }

        // 3) Handle Keyboard Fallback (Velocity-based)
        const int ACCEL = 1 << 8; // 1.0 pixel per frame acceleration pulse
        if (InputManager::IsKeyPressed(0x01)) s_vy -= ACCEL; // Up
        if (InputManager::IsKeyPressed(0x02)) s_vy += ACCEL; // Down
        if (InputManager::IsKeyPressed(0x03)) s_vx -= ACCEL; // Left
        if (InputManager::IsKeyPressed(0x04)) s_vx += ACCEL; // Right
        
        if (InputManager::IsKeyPressed(0x0A)) {
            if (!s_clicked) Drivers::UartPl011::Print("[MSE] CLICK Triggered (Enter)\r\n");
            s_clicked = true;
        }

        // Apply Stronger Friction (roughly 0.75 - stops faster)
        s_vx = (s_vx * 192) / 256;
        s_vy = (s_vy * 192) / 256;

        // Apply Velocity to fixed-point position
        s_fx += s_vx;
        s_fy += s_vy;

        // Extract pixel coordinates
        s_x = s_fx >> 8;
        s_y = s_fy >> 8;

        // Bounds check
        if (s_x < 0) { s_x = 0; s_fx = 0; s_vx = 0; }
        if (s_y < 0) { s_y = 0; s_fy = 0; s_vy = 0; }
        if (s_x >= (int)sw) { s_x = sw - 1; s_fx = s_x << 8; s_vx = 0; }
        if (s_y >= (int)sh) { s_y = sh - 1; s_fy = s_y << 8; s_vy = 0; }
    }

    void Cursor::Draw() {
        // Draw 12x19 Arrow
        // Triangle shape
        for (int dy = 0; dy < 19; dy++) {
            int width = (dy < 12) ? dy + 1 : 12 - (dy - 12);
            if (width < 1) width = 1;
            
            // Draw row with outline
            Drivers::Framebuffer::FillRect(s_x, s_y + dy, width, 1, 0xFFFFFF);
            Drivers::Framebuffer::FillRect(s_x + width, s_y + dy, 1, 1, 0x000000); // right outline
            Drivers::Framebuffer::FillRect(s_x - 1, s_y + dy, 1, 1, 0x000000);     // left outline
        }
        // Bottom outline
        Drivers::Framebuffer::FillRect(s_x - 1, s_y + 19, 14, 1, 0x000000);
    }

    int Cursor::X() { return s_x; }
    int Cursor::Y() { return s_y; }
    void Cursor::SetVisible(bool visible) { /* ignoring visible flag for now */ }
    bool Cursor::IsClicked() { return s_clicked; }
    bool Cursor::IsHardwareFound() { return s_absPointer != nullptr || s_relPointer != nullptr; }
    int Cursor::DebugStatus() { return s_debugStatus; }
}
