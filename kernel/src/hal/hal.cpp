#include "hal/hal.hpp"

namespace BubbleOS {
    namespace HAL {
        void HAL::Init() {
            // Initializing hardware abstraction layer...
            // Detecting architecture, CPU features, etc.
        }

        Architecture HAL::GetArchitecture() {
#if defined(__aarch64__)
            return Architecture::ARM64;
#elif defined(__x86_64__)
            return Architecture::x86_64;
#else
            return Architecture::x86_32;
#endif
        }

        void HAL::EnableInterrupts() {
#if defined(__aarch64__)
            // Clear IRQ mask bit.
            __asm__ __volatile__("msr daifclr, #2" ::: "memory");
#else
            __asm__ __volatile__("sti");
#endif
        }

        void HAL::DisableInterrupts() {
#if defined(__aarch64__)
            // Set IRQ mask bit.
            __asm__ __volatile__("msr daifset, #2" ::: "memory");
#else
            __asm__ __volatile__("cli");
#endif
        }

        void HAL::Reboot() {
            // TODO: Implement platform reboot. In UEFI mode this is normally done via ResetSystem.
            for (;;) {
#if defined(__aarch64__)
                __asm__ __volatile__("wfi");
#else
                __asm__ __volatile__("hlt");
#endif
            }
        }

        void HAL::Shutdown() {
            // ACPI shutdown or similar
        }
    }
}
