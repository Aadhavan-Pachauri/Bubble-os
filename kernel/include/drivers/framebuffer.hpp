#pragma once

#include "bootinfo.hpp"
#include "bubble_types.hpp"

namespace BubbleOS::Drivers {
  class Framebuffer {
  public:
    static void Init(const BootInfo* bi);
    static bool Available();

    static uint32_t Width();
    static uint32_t Height();
    static uint32_t PixelsPerScanline();

    static void Clear(uint32_t rgb);
    static void FillRect(uint32_t x, uint32_t y, uint32_t w, uint32_t h, uint32_t rgb);
    static void DrawText8x8(uint32_t x, uint32_t y, const char* s, uint32_t rgb);
    
    // Scaled text rendering
    static void DrawTextScaled(uint32_t x, uint32_t y, const char* s, uint32_t rgb, uint32_t scale);
    static void SetScale(uint32_t scale);
    static uint32_t GetScale();
    
    // Mouse cursor
    static void DrawMouseCursor(int x, int y, uint32_t color);
    static void SaveCursorBackground(int x, int y);
    static void RestoreCursorBackground(int x, int y);
    
    // Enhanced drawing
    static void DrawRect(uint32_t x, uint32_t y, uint32_t w, uint32_t h, uint32_t rgb, uint32_t thickness);
    static void DrawRoundedRect(uint32_t x, uint32_t y, uint32_t w, uint32_t h, uint32_t r, uint32_t rgb);
    static void FillRoundedRect(uint32_t x, uint32_t y, uint32_t w, uint32_t h, uint32_t r, uint32_t rgb);
    static void DrawLine(uint32_t x1, uint32_t y1, uint32_t x2, uint32_t y2, uint32_t rgb);
    static void DrawCircle(uint32_t cx, uint32_t cy, uint32_t r, uint32_t rgb);
    static void FillCircle(uint32_t cx, uint32_t cy, uint32_t r, uint32_t rgb);
    
    // Alpha blending
    static void FillRectAlpha(uint32_t x, uint32_t y, uint32_t w, uint32_t h, uint32_t rgb, uint8_t alpha);
    
    // Utility
    static void BlendPixel(uint32_t x, uint32_t y, uint32_t src, uint8_t alpha);
    static uint32_t GetPixel(uint32_t x, uint32_t y);
    
    // High-Fidelity v9 Helpers
    static void DrawGradientY(uint32_t x, uint32_t y, uint32_t w, uint32_t h, uint32_t c1, uint32_t c2);
    static void DrawIcon(uint32_t x, uint32_t y, uint32_t size, uint32_t color, const char* symbol);

    // Double buffering
    static void EnableBackBuffer();
    static void Flush();
    
    // Back buffer (public for internal helper access)
    static constexpr uint32_t BACK_BUF_MAX_W = 1024;
    static constexpr uint32_t BACK_BUF_MAX_H = 768;
    static uint32_t s_backBuf[BACK_BUF_MAX_W * BACK_BUF_MAX_H];
    static bool s_useBackBuf;
    static uint32_t s_bbW, s_bbH;
    
  private:
    static uint32_t s_scale;
    static uint32_t s_cursorBackground[16 * 16];
    static int s_cursorX;
    static int s_cursorY;
  };
}
