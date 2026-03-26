#pragma once

#include "bubble_types.hpp"

namespace BubbleOS_UIBundle {
  struct Asset {
    const char* path;
    const uint8_t* data;
    size_t size;
    const char* sha256;
  };

  const Asset* Assets();
  size_t AssetCount();
  const Asset* Find(const char* path);
}  // namespace BubbleOS_UIBundle
