#pragma once

#include "bubble_types.hpp"

namespace BubbleOS {
    namespace Scheduler {
        struct Task {
            uint32_t id;
            void (*entryPoint)();
            uint32_t priority;
            bool isRunning;
        };

        class Scheduler {
        public:
            static void Init();
            static void AddTask(Task* task);
            static void Yield();
            static void Schedule();
            static Task* GetCurrentTask();
        };
    }
}
