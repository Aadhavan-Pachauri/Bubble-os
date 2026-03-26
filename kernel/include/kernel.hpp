#pragma once

#include "bubble_types.hpp"
#include "bootinfo.hpp"

namespace BubbleOS {
    extern const BootInfo* gBootInfo;

    class Kernel {
    public:
        static void Init(const BootInfo* bi);
        static void Run();
        static void Panic(const char* message);
    };
}
