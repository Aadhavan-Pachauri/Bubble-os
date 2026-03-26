#include "drivers/uart_pl011.hpp"

namespace BubbleOS::Drivers {
  namespace {
    uintptr_t g_base = 0;
  }

  volatile uint32_t* UartPl011::Reg(uintptr_t off) {
    return reinterpret_cast<volatile uint32_t*>(g_base + off);
  }

  void UartPl011::Init(uintptr_t base) {
    g_base = base;
  }

  bool UartPl011::Available() {
    return g_base != 0;
  }

  void UartPl011::PutChar(char c) {
    if (!Available()) return;
    // FR (Flag Register) bit 5 TXFF (Transmit FIFO full)
    while ((*Reg(0x18) & (1u << 5)) != 0) {
      // spin
    }
    *Reg(0x00) = static_cast<uint32_t>(static_cast<unsigned char>(c));
  }

  bool UartPl011::TryGetChar(char* out) {
    if (!Available() || !out) return false;
    // FR bit 4 RXFE (Receive FIFO empty)
    if ((*Reg(0x18) & (1u << 4)) != 0) return false;
    *out = static_cast<char>(*Reg(0x00) & 0xFF);
    return true;
  }

  char UartPl011::GetChar() {
    char c = 0;
    while (!TryGetChar(&c)) {
      // spin
    }
    return c;
  }

  void UartPl011::Print(const char* s) {
    if (!s) return;
    for (size_t i = 0; s[i] != 0; i++) {
      char c = s[i];
      if (c == '\n') PutChar('\r');
      PutChar(c);
    }
  }

  void UartPl011::PrintLine(const char* s) {
    Print(s);
    Print("\n");
  }
}  // namespace BubbleOS::Drivers

