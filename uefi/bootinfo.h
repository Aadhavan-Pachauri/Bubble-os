// Shared BootInfo passed from UEFI bootloader to the BubbleOS kernel.
#pragma once

#include <stdint.h>

// Keep this struct trivially-copyable and layout-stable.
// Any changes should be versioned.
typedef struct BootInfo {
  uint32_t version;          // = 1

  // Framebuffer (from UEFI GOP)
  uint64_t fb_base;
  uint32_t fb_width;
  uint32_t fb_height;
  uint32_t fb_pixels_per_scanline;
  uint32_t fb_pixel_format;  // UEFI GOP PixelFormat

  // Memory map (optional for now)
  uint64_t mmap_ptr;
  uint64_t mmap_size;
  uint64_t mmap_desc_size;
  uint32_t mmap_desc_version;

  // UEFI System Table pass-through
  uint64_t efi_system_table;
} BootInfo;

