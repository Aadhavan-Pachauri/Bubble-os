#pragma once

#include "bootinfo.hpp"

namespace BubbleOS::Drivers {
  class Console {
  public:
    static void Init(const BootInfo* bi);
    static void Clear(uint32_t rgb = 0x000000);
    static void Print(const char* s);
    static void PrintLine(const char* s);

  private:
    static void PutChar(char c);
  };
}
