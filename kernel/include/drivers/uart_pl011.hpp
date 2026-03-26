#pragma once

#include "bubble_types.hpp"

namespace BubbleOS::Drivers {
  class UartPl011 {
  public:
    static void Init(uintptr_t base);
    static bool Available();

    static void PutChar(char c);
    static char GetChar();
    static bool TryGetChar(char* out);

    static void Print(const char* s);
    static void PrintLine(const char* s);

  private:
    static volatile uint32_t* Reg(uintptr_t off);
  };
}

