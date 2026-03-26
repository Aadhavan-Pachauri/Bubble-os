#include "kernel.hpp"
#include "bootinfo.hpp"
#include "drivers/console.hpp"
#include "drivers/uart_pl011.hpp"
#include "ui/desktop.hpp"
#include "ui_bundle/ui_bundle.hpp"
#include "memory/manager.hpp"
#include "scheduler/scheduler.hpp"
#include "hal/hal.hpp"
#include "ui/compositor.hpp"
#include "compatibility/runtime.hpp"

namespace BubbleOS {
    const BootInfo* gBootInfo = nullptr;

    static void PrintDec(uint64_t v) {
        char buf[32];
        int n = 0;
        if (v == 0) {
            buf[n++] = '0';
        } else {
            char tmp[32];
            int t = 0;
            while (v > 0 && t < (int)sizeof(tmp)) {
                tmp[t++] = (char)('0' + (v % 10));
                v /= 10;
            }
            while (t > 0) buf[n++] = tmp[--t];
        }
        buf[n] = 0;
        Drivers::Console::Print(buf);
    }

    static void UartPrintDec(uint64_t v) {
        char buf[32];
        int n = 0;
        if (v == 0) {
            buf[n++] = '0';
        } else {
            char tmp[32];
            int t = 0;
            while (v > 0 && t < (int)sizeof(tmp)) {
                tmp[t++] = (char)('0' + (v % 10));
                v /= 10;
            }
            while (t > 0) buf[n++] = tmp[--t];
        }
        buf[n] = 0;
        Drivers::UartPl011::Print(buf);
    }

    void Kernel::Init(const BootInfo* bi) {
        gBootInfo = bi;
        Drivers::Console::Init(bi);
        Drivers::Console::Clear(0x05060A);
        Drivers::Console::PrintLine("=== BubbleOS (ARM64 UEFI) ===");
        Drivers::Console::PrintLine("Initializing High-Performance Kernel...");
        
        HAL::HAL::Init();
        Drivers::Console::PrintLine("HAL initialized.");

        Memory::Manager::Init();
        Drivers::Console::PrintLine("Memory Manager initialized.");
        
        Scheduler::Scheduler::Init();
        Drivers::Console::PrintLine("Scheduler initialized.");

        UI::Compositor::Init();
        Drivers::Console::PrintLine("Compositor initialized.");

        Compatibility::UniversalRuntime::Init();
        Drivers::Console::PrintLine("Compatibility layer initialized.");
        
        Drivers::Console::Print("UI bundle assets embedded: ");
        PrintDec((uint64_t)BubbleOS_UIBundle::AssetCount());
        Drivers::Console::PrintLine("");

        const BubbleOS_UIBundle::Asset* a0 = BubbleOS_UIBundle::Assets();
        if (a0 && BubbleOS_UIBundle::AssetCount() > 0) {
            Drivers::Console::Print("First asset: ");
            Drivers::Console::PrintLine(a0[0].path);
        }

        Drivers::Console::PrintLine("");
        Drivers::Console::Print("Display: ");
        PrintDec(bi ? bi->fb_width : 0);
        Drivers::Console::Print("x");
        PrintDec(bi ? bi->fb_height : 0);
        Drivers::Console::PrintLine(" (GOP active)");

        Drivers::Console::Print("UART Base: 0x09000000 (Help: 'L'=Launcher, 'D'=Next App)");
        Drivers::Console::PrintLine("");

        Drivers::Console::PrintLine("Launching BubbleOS Desktop UI...");

        // QEMU headless mode often has no GOP framebuffer. In that case, use PL011 UART on the virt machine
        // so we still have a "view" + interactive control via the terminal.
        if (!bi || bi->fb_base == 0) {
            Drivers::UartPl011::Init(0x09000000); // QEMU virt PL011 base
            Drivers::UartPl011::PrintLine("BubbleOS serial console (PL011) active.");
            Drivers::UartPl011::Print("UI assets embedded: ");
            UartPrintDec((uint64_t)BubbleOS_UIBundle::AssetCount());
            Drivers::UartPl011::PrintLine("");
            Drivers::UartPl011::PrintLine("Type 'help' for commands.");

            char line[128];
            size_t n = 0;
            Drivers::UartPl011::Print("> ");
            for (;;) {
                char c = Drivers::UartPl011::GetChar();
                if (c == '\r') continue;
                if (c == '\n') {
                    line[n] = 0;
                    Drivers::UartPl011::Print("\n");

                    // Basic commands (no heap, no stdlib).
                    auto streq = [](const char* a, const char* b) -> bool {
                        if (!a || !b) return false;
                        while (*a && *b) { if (*a != *b) return false; a++; b++; }
                        return *a == *b;
                    };

                    if (streq(line, "help")) {
                        Drivers::UartPl011::PrintLine("Commands: help, fb, assets, draw, reboot");
                    } else if (streq(line, "fb")) {
                        Drivers::UartPl011::Print("fb_base=");
                        Drivers::UartPl011::PrintLine(bi && bi->fb_base ? "set" : "0");
                        Drivers::UartPl011::Print("fb_w=");
                        UartPrintDec((uint64_t)(bi ? bi->fb_width : 0));
                        Drivers::UartPl011::Print(" fb_h=");
                        UartPrintDec((uint64_t)(bi ? bi->fb_height : 0));
                        Drivers::UartPl011::PrintLine("");
                    } else if (streq(line, "assets")) {
                        Drivers::UartPl011::Print("assets=");
                        UartPrintDec((uint64_t)BubbleOS_UIBundle::AssetCount());
                        Drivers::UartPl011::PrintLine("");
                        const BubbleOS_UIBundle::Asset* a = BubbleOS_UIBundle::Assets();
                        if (a && BubbleOS_UIBundle::AssetCount() > 0) {
                            Drivers::UartPl011::Print("first=");
                            Drivers::UartPl011::PrintLine(a[0].path);
                        }
                    } else if (streq(line, "draw")) {
                        Drivers::UartPl011::PrintLine("No framebuffer in this mode.");
                    } else if (streq(line, "reboot")) {
                        Drivers::UartPl011::PrintLine("Halting (reboot not implemented here).");
                        for (;;) { __asm__ __volatile__("wfi"); }
                    } else if (n == 0) {
                        // ignore
                    } else {
                        Drivers::UartPl011::PrintLine("Unknown command. Type 'help'.");
                    }

                    Drivers::UartPl011::Print("> ");
                    n = 0;
                    continue;
                }

                if (n + 1 < sizeof(line)) {
                    line[n++] = c;
                    Drivers::UartPl011::PutChar(c);
                }
            }
        } else {
            UI::Desktop::Run(bi);
        }
    }

    void Kernel::Run() {
        while (true) {
            Scheduler::Scheduler::Schedule();
        }
    }

    void Kernel::Panic(const char* message) {
        Drivers::Console::Clear(0x330000);
        Drivers::Console::PrintLine("KERNEL PANIC!");
        Drivers::Console::PrintLine(message ? message : "(null)");
        while (true) {
            __asm__ __volatile__("wfi");
        }
    }
}

extern "C" void kernel_entry(BubbleOS::BootInfo* bi) {
    BubbleOS::Kernel::Init(bi);
    BubbleOS::Kernel::Run();
}
