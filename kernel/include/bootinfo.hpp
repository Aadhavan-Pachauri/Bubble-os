#pragma once

#include "bubble_types.hpp"

namespace BubbleOS {
  // Must match uefi/bootinfo.h layout.
  struct BootInfo {
    uint32_t version;  // = 1

    uint64_t fb_base;
    uint32_t fb_width;
    uint32_t fb_height;
    uint32_t fb_pixels_per_scanline;
    uint32_t fb_pixel_format;

    uint64_t mmap_ptr;
    uint64_t mmap_size;
    uint64_t mmap_desc_size;
    uint32_t mmap_desc_version;

    uint64_t efi_system_table;
  };
}  // namespace BubbleOS
