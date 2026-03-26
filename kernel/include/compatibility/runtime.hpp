#pragma once

#include "bubble_types.hpp"

namespace BubbleOS {
    namespace Compatibility {
        enum class BinaryType {
            Win32,
            Win64,
            MachO,
            ELF,
            Android,
            iOS
        };

        class UniversalRuntime {
        public:
            static void Init();
            static bool LoadBinary(const char* path, BinaryType type);
            static void ExecuteTask(uint32_t taskId);
            static void BridgeSyscalls(BinaryType source);
        };
    }
}
