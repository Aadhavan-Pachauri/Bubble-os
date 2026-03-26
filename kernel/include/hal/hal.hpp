#pragma once

#include "bubble_types.hpp"

namespace BubbleOS {
    namespace HAL {
        enum class Architecture {
            x86_32,
            x86_64,
            ARM64,
            RISCV
        };

        class HAL {
        public:
            static void Init();
            static Architecture GetArchitecture();
            static void EnableInterrupts();
            static void DisableInterrupts();
            static void Reboot();
            static void Shutdown();
        };
    }
}
