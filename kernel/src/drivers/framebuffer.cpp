#include "drivers/framebuffer.hpp"
#include "drivers/font8x8_basic.hpp"

namespace BubbleOS::Drivers {
  namespace {
    const BootInfo* g_bi = nullptr;

    static inline uint32_t pack_rgb(uint32_t rgb) {
      if (!g_bi) return rgb;
      // PixelFormat: 0=RGBx, 1=BGRx
      // When format is BGR, swap R and B so our RGB values display correctly
      if (g_bi->fb_pixel_format == 1) {
        uint32_t r = (rgb >> 16) & 0xFF;
        uint32_t g = (rgb >> 8) & 0xFF;
        uint32_t b = (rgb >> 0) & 0xFF;
        return (b << 16) | (g << 8) | (r << 0);
      }
      return rgb;
    }

    static inline void put_px(uint32_t x, uint32_t y, uint32_t rgb) {
      if (!g_bi || g_bi->fb_base == 0) return;
      if (x >= g_bi->fb_width || y >= g_bi->fb_height) return;
      
      uint32_t packed = pack_rgb(rgb);
      
      // Write to back buffer if enabled
      if (Framebuffer::s_useBackBuf && x < Framebuffer::s_bbW && y < Framebuffer::s_bbH) {
        Framebuffer::s_backBuf[y * Framebuffer::s_bbW + x] = packed;
        return;
      }
      
      auto* fb = reinterpret_cast<uint32_t*>((uintptr_t)g_bi->fb_base);
      fb[y * g_bi->fb_pixels_per_scanline + x] = packed;
    }
    
    static inline uint32_t read_px(uint32_t x, uint32_t y) {
      if (!g_bi || x >= g_bi->fb_width || y >= g_bi->fb_height) return 0;
      if (Framebuffer::s_useBackBuf && x < Framebuffer::s_bbW && y < Framebuffer::s_bbH) {
        return Framebuffer::s_backBuf[y * Framebuffer::s_bbW + x];
      }
      auto* fb = reinterpret_cast<uint32_t*>((uintptr_t)g_bi->fb_base);
      return fb[y * g_bi->fb_pixels_per_scanline + x];
    }
    
    // Bresenham circle algorithm
    static void draw_circle_bresenham(uint32_t cx, uint32_t cy, uint32_t r, uint32_t rgb, bool fill) {
      int x = 0;
      int y = (int)r;
      int d = 3 - 2 * (int)r;
      
      auto draw_symmetric = [&](int dx, int dy) {
        put_px((uint32_t)((int)cx + dx), (uint32_t)((int)cy + dy), rgb);
        put_px((uint32_t)((int)cx - dx), (uint32_t)((int)cy + dy), rgb);
        put_px((uint32_t)((int)cx + dx), (uint32_t)((int)cy - dy), rgb);
        put_px((uint32_t)((int)cx - dx), (uint32_t)((int)cy - dy), rgb);
        put_px((uint32_t)((int)cx + dy), (uint32_t)((int)cy + dx), rgb);
        put_px((uint32_t)((int)cx - dy), (uint32_t)((int)cy + dx), rgb);
        put_px((uint32_t)((int)cx + dy), (uint32_t)((int)cy - dx), rgb);
        put_px((uint32_t)((int)cx - dy), (uint32_t)((int)cy - dx), rgb);
      };
      
      if (fill) {
        auto fill_symmetric = [&](int dx, int dy) {
          for (int i = -dx; i <= dx; i++) {
            put_px((uint32_t)((int)cx + i), (uint32_t)((int)cy + dy), rgb);
            put_px((uint32_t)((int)cx + i), (uint32_t)((int)cy - dy), rgb);
          }
          for (int i = -dy; i <= dy; i++) {
            put_px((uint32_t)((int)cx + i), (uint32_t)((int)cy + dx), rgb);
            put_px((uint32_t)((int)cx + i), (uint32_t)((int)cy - dx), rgb);
          }
        };
        while (y >= x) {
          fill_symmetric(x, y);
          x++;
          if (d > 0) { y--; d = d + 4 * (x - y) + 10; }
          else { d = d + 4 * x + 6; }
        }
      } else {
        while (y >= x) {
          draw_symmetric(x, y);
          x++;
          if (d > 0) { y--; d = d + 4 * (x - y) + 10; }
          else { d = d + 4 * x + 6; }
        }
      }
    }
  }  // namespace

  // Static member definitions
  uint32_t Framebuffer::s_scale = 2;
  uint32_t Framebuffer::s_cursorBackground[16 * 16];
  int Framebuffer::s_cursorX = -1;
  int Framebuffer::s_cursorY = -1;
  uint32_t Framebuffer::s_backBuf[BACK_BUF_MAX_W * BACK_BUF_MAX_H];
  bool Framebuffer::s_useBackBuf = false;
  uint32_t Framebuffer::s_bbW = 0;
  uint32_t Framebuffer::s_bbH = 0;

  void Framebuffer::Init(const BootInfo* bi) { g_bi = bi; }
  bool Framebuffer::Available() { return g_bi && g_bi->fb_base != 0; }
  uint32_t Framebuffer::Width() { return g_bi ? g_bi->fb_width : 0; }
  uint32_t Framebuffer::Height() { return g_bi ? g_bi->fb_height : 0; }
  uint32_t Framebuffer::PixelsPerScanline() { return g_bi ? g_bi->fb_pixels_per_scanline : 0; }

  void Framebuffer::SetScale(uint32_t scale) { s_scale = scale < 1 ? 1 : scale; }
  uint32_t Framebuffer::GetScale() { return s_scale; }

  void Framebuffer::EnableBackBuffer() {
    if (!Available()) return;
    uint32_t w = g_bi->fb_width;
    uint32_t h = g_bi->fb_height;
    if (w <= BACK_BUF_MAX_W && h <= BACK_BUF_MAX_H) {
      s_bbW = w;
      s_bbH = h;
      s_useBackBuf = true;
      // Clear the back buffer
      for (uint32_t i = 0; i < w * h; i++) s_backBuf[i] = 0;
    }
  }

  void Framebuffer::Flush() {
    if (!s_useBackBuf || !Available()) return;
    auto* fb = reinterpret_cast<uint32_t*>((uintptr_t)g_bi->fb_base);
    uint32_t stride = g_bi->fb_pixels_per_scanline;
    for (uint32_t y = 0; y < s_bbH; y++) {
      uint32_t* dst = fb + y * stride;
      uint32_t* src = s_backBuf + y * s_bbW;
      for (uint32_t x = 0; x < s_bbW; x++) {
        dst[x] = src[x];
      }
    }
  }

  void Framebuffer::Clear(uint32_t rgb) {
    if (!Available()) return;
    for (uint32_t y = 0; y < g_bi->fb_height; y++) {
      for (uint32_t x = 0; x < g_bi->fb_width; x++) put_px(x, y, rgb);
    }
  }

  void Framebuffer::FillRect(uint32_t x, uint32_t y, uint32_t w, uint32_t h, uint32_t rgb) {
    if (!Available()) return;
    uint32_t x2 = x + w;
    uint32_t y2 = y + h;
    if (x2 > g_bi->fb_width) x2 = g_bi->fb_width;
    if (y2 > g_bi->fb_height) y2 = g_bi->fb_height;
    for (uint32_t yy = y; yy < y2; yy++) {
      for (uint32_t xx = x; xx < x2; xx++) put_px(xx, yy, rgb);
    }
  }

  void Framebuffer::DrawText8x8(uint32_t x, uint32_t y, const char* s, uint32_t rgb) {
    DrawTextScaled(x, y, s, rgb, 1);
  }

  void Framebuffer::DrawTextScaled(uint32_t x, uint32_t y, const char* s, uint32_t rgb, uint32_t scale) {
    if (!Available() || !s || scale == 0) return;
    uint32_t cx = x;
    for (size_t i = 0; s[i] != 0; i++) {
      char c = s[i];
      if (c == '\n') { cx = x; y += 8 * scale + 4; continue; }
      unsigned char ch = (unsigned char)c;
      const uint8_t* glyph = Font8x8::Basic[ch & 0x7F];
      for (uint32_t row = 0; row < 8; row++) {
        uint8_t bits = glyph[row];
        for (uint32_t col = 0; col < 8; col++) {
          if ((bits >> col) & 0x1) {
            for (uint32_t sy = 0; sy < scale; sy++)
              for (uint32_t sx = 0; sx < scale; sx++)
                put_px(cx + col * scale + sx, y + row * scale + sy, rgb);
          }
        }
      }
      cx += 8 * scale;
    }
  }

  void Framebuffer::BlendPixel(uint32_t x, uint32_t y, uint32_t src, uint8_t alpha) {
    if (!Available() || alpha == 0) return;
    if (alpha == 255) { put_px(x, y, src); return; }
    uint32_t dst = GetPixel(x, y);
    uint32_t sr = (src >> 16) & 0xFF, sg = (src >> 8) & 0xFF, sb = src & 0xFF;
    uint32_t dr = (dst >> 16) & 0xFF, dg = (dst >> 8) & 0xFF, db = dst & 0xFF;
    uint32_t r = (sr * alpha + dr * (255 - alpha)) / 255;
    uint32_t g = (sg * alpha + dg * (255 - alpha)) / 255;
    uint32_t b = (sb * alpha + db * (255 - alpha)) / 255;
    put_px(x, y, (r << 16) | (g << 8) | b);
  }

  uint32_t Framebuffer::GetPixel(uint32_t x, uint32_t y) {
    return read_px(x, y);
  }

  void Framebuffer::FillRectAlpha(uint32_t x, uint32_t y, uint32_t w, uint32_t h, uint32_t rgb, uint8_t alpha) {
    if (!Available()) return;
    uint32_t x2 = x + w, y2 = y + h;
    if (x2 > g_bi->fb_width) x2 = g_bi->fb_width;
    if (y2 > g_bi->fb_height) y2 = g_bi->fb_height;
    for (uint32_t yy = y; yy < y2; yy++)
      for (uint32_t xx = x; xx < x2; xx++)
        BlendPixel(xx, yy, rgb, alpha);
  }

  void Framebuffer::DrawGradientY(uint32_t x, uint32_t y, uint32_t w, uint32_t h, uint32_t c1, uint32_t c2) {
    if (!Available()) return;
    for (uint32_t yy = 0; yy < h; yy++) {
      uint8_t r1 = (c1 >> 16) & 0xFF, g1 = (c1 >> 8) & 0xFF, b1 = c1 & 0xFF;
      uint8_t r2 = (c2 >> 16) & 0xFF, g2 = (c2 >> 8) & 0xFF, b2 = c2 & 0xFF;
      uint8_t r = (uint8_t)(r1 + (int)(r2 - r1) * (int)yy / (int)h);
      uint8_t g = (uint8_t)(g1 + (int)(g2 - g1) * (int)yy / (int)h);
      uint8_t b = (uint8_t)(b1 + (int)(b2 - b1) * (int)yy / (int)h);
      FillRect(x, y + yy, w, 1, (r << 16) | (g << 8) | b);
    }
  }

  void Framebuffer::DrawIcon(uint32_t x, uint32_t y, uint32_t size, uint32_t color, const char* symbol) {
    if (!Available()) return;
    uint32_t r = size / 4;
    FillRoundedRect(x, y, size, size, r, color);
    // Draw a subtle border
    DrawRoundedRect(x, y, size, size, r, 0xFFFFFF); 
    // Draw symbol (centered)
    if (symbol) {
        DrawTextScaled(x + size/2 - 4, y + size/2 - 4, symbol, 0xFFFFFF, 1);
    }
  }

  void Framebuffer::DrawRect(uint32_t x, uint32_t y, uint32_t w, uint32_t h, uint32_t rgb, uint32_t thickness) {
    if (!Available()) return;
    FillRect(x, y, w, thickness, rgb);
    FillRect(x, y + h - thickness, w, thickness, rgb);
    FillRect(x, y, thickness, h, rgb);
    FillRect(x + w - thickness, y, thickness, h, rgb);
  }

  void Framebuffer::DrawLine(uint32_t x1, uint32_t y1, uint32_t x2, uint32_t y2, uint32_t rgb) {
    if (!Available()) return;
    int dx = (int)x2 - (int)x1, dy = (int)y2 - (int)y1;
    int steps = dx > dy ? (dx > 0 ? dx : -dx) : (dy > 0 ? dy : -dy);
    if (steps == 0) { put_px(x1, y1, rgb); return; }
    for (int i = 0; i <= steps; i++) {
      put_px(x1 + (dx * i) / steps, y1 + (dy * i) / steps, rgb);
    }
  }

  void Framebuffer::DrawCircle(uint32_t cx, uint32_t cy, uint32_t r, uint32_t rgb) {
    draw_circle_bresenham(cx, cy, r, rgb, false);
  }

  void Framebuffer::FillCircle(uint32_t cx, uint32_t cy, uint32_t r, uint32_t rgb) {
    draw_circle_bresenham(cx, cy, r, rgb, true);
  }

  void Framebuffer::FillRoundedRect(uint32_t x, uint32_t y, uint32_t w, uint32_t h, uint32_t r, uint32_t rgb) {
    if (!Available() || r == 0) { FillRect(x, y, w, h, rgb); return; }
    if (r > w/2) r = w/2;
    if (r > h/2) r = h/2;
    FillRect(x + r, y, w - 2 * r, h, rgb);
    FillRect(x, y + r, w, h - 2 * r, rgb);
    FillCircle(x + r, y + r, r, rgb);
    FillCircle(x + w - r - 1, y + r, r, rgb);
    FillCircle(x + r, y + h - r - 1, r, rgb);
    FillCircle(x + w - r - 1, y + h - r - 1, r, rgb);
  }

  void Framebuffer::DrawRoundedRect(uint32_t x, uint32_t y, uint32_t w, uint32_t h, uint32_t r, uint32_t rgb) {
    if (!Available()) return;
    if (r > w/2) r = w/2;
    if (r > h/2) r = h/2;
    DrawLine(x + r, y, x + w - r, y, rgb);
    DrawLine(x + r, y + h - 1, x + w - r, y + h - 1, rgb);
    DrawLine(x, y + r, x, y + h - r, rgb);
    DrawLine(x + w - 1, y + r, x + w - 1, y + h - r, rgb);
    DrawCircle(x + r, y + r, r, rgb);
    DrawCircle(x + w - r - 1, y + r, r, rgb);
    DrawCircle(x + r, y + h - r - 1, r, rgb);
    DrawCircle(x + w - r - 1, y + h - r - 1, r, rgb);
  }

  // Arrow cursor bitmap (16x16)
  static const uint16_t s_cursorBitmap[16] = {
    0b1000000000000000, 0b1100000000000000,
    0b1110000000000000, 0b1111000000000000,
    0b1111100000000000, 0b1111110000000000,
    0b1111111000000000, 0b1111111100000000,
    0b1111111110000000, 0b1111111111000000,
    0b1111111111100000, 0b1111110000000000,
    0b1111100000000000, 0b1111000000000000,
    0b1100000000000000, 0b1000000000000000
  };

  void Framebuffer::SaveCursorBackground(int x, int y) {
    if (!Available()) return;
    for (int row = 0; row < 16; row++)
      for (int col = 0; col < 16; col++) {
        int px = x + col, py = y + row;
        if (px >= 0 && py >= 0 && (uint32_t)px < g_bi->fb_width && (uint32_t)py < g_bi->fb_height)
          s_cursorBackground[row * 16 + col] = GetPixel((uint32_t)px, (uint32_t)py);
      }
    s_cursorX = x; s_cursorY = y;
  }

  void Framebuffer::RestoreCursorBackground(int x, int y) {
    if (!Available()) return;
    for (int row = 0; row < 16; row++)
      for (int col = 0; col < 16; col++) {
        int px = x + col, py = y + row;
        if (px >= 0 && py >= 0 && (uint32_t)px < g_bi->fb_width && (uint32_t)py < g_bi->fb_height)
          put_px((uint32_t)px, (uint32_t)py, s_cursorBackground[row * 16 + col]);
      }
  }

  void Framebuffer::DrawMouseCursor(int x, int y, uint32_t color) {
    if (!Available()) return;
    for (int row = 0; row < 16; row++) {
      uint16_t mask = s_cursorBitmap[row];
      for (int col = 0; col < 16; col++) {
        if ((mask >> (15 - col)) & 1) {
          int px = x + col, py = y + row;
          if (px >= 0 && py >= 0 && (uint32_t)px < g_bi->fb_width && (uint32_t)py < g_bi->fb_height)
            put_px((uint32_t)px, (uint32_t)py, color);
        }
      }
    }
  }
}  // namespace BubbleOS::Drivers
