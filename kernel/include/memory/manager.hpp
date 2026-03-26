#pragma once

#include "bubble_types.hpp"

namespace BubbleOS {
    namespace Memory {
        class Manager {
        public:
            static void Init();
            static void* Allocate(size_t size);
            static void Free(void* ptr);
            static void ZeroCopyTransfer(void* src, void* dest, size_t size);
        };
    }
}
